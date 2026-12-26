import { MODULE_ID } from "../../data/presets.mjs";
import { collectRingEntries, packRingPages } from "../rules/effect-filter.mjs";
import { customRingToEntry } from "../rules/custom-rings.mjs";
import { getRingPageTexture, clearRingTextureCache } from "./ring-texture.mjs";
import { getModuleConfig } from "../settings.mjs";

const CROSSFADE_SECONDS = 0.35;

/**
 * Resolve an ActiveEffect's origin item type synchronously when available on the actor.
 */
function resolveOriginItemType(effect, actor) {
  if (!effect) return null;
  if (effect.parent?.documentName === "Item" && effect.parent.type) {
    return effect.parent.type;
  }
  const origin = effect.origin;
  if (typeof origin === "string" && actor?.items) {
    const match = origin.match(/\.Item\.([^.]+)$/);
    if (match) {
      const item = actor.items.get(match[1]);
      if (item?.type) return item.type;
    }
  }
  return null;
}

/**
 * Compute the PrimaryCanvasGroup sortLayer strictly underneath token art (TOKENS = 700)
 * and above map background / floor tiles (TILES = 500, DRAWINGS = 600).
 */
function getUnderTokenSortLayer() {
  const tokenLayer = globalThis.PrimaryCanvasGroup?.SORT_LAYERS?.TOKENS ?? 700;
  return tokenLayer - 50;
}

/**
 * Manages ground-plane Status Effects Rings across all tokens on the Foundry canvas.
 * Rings mount on canvas.primary strictly underneath token art so upright/isometric
 * token sprites stand cleanly on top of their condition rings.
 */
export class StatusRingManager {
  constructor() {
    /** @type {Map<string, object>} tokenId -> ring state */
    this.rings = new Map();
    this._tickerFn = null;
  }

  startTicker() {
    if (this._tickerFn || !canvas?.app?.ticker) return;
    this._tickerFn = (deltaOrTicker) => {
      const dtMs = typeof deltaOrTicker === "number"
        ? canvas.app.ticker.deltaMS
        : (deltaOrTicker?.deltaMS ?? 16.67);
      this._tick(Math.min(0.1, dtMs / 1000));
    };
    canvas.app.ticker.add(this._tickerFn);
  }

  stopTicker() {
    if (this._tickerFn && canvas?.app?.ticker) {
      canvas.app.ticker.remove(this._tickerFn);
    }
    this._tickerFn = null;
  }

  refreshAll(clearCache = false) {
    if (clearCache) clearRingTextureCache();
    if (!canvas?.tokens?.placeables) return;
    for (const token of canvas.tokens.placeables) {
      this.refreshToken(token);
    }
  }

  refreshActor(actor) {
    if (!actor || !canvas?.tokens?.placeables) return;
    const tokens = typeof actor.getActiveTokens === "function"
      ? actor.getActiveTokens()
      : canvas.tokens.placeables.filter((t) => t.actor?.id === actor.id);
    for (const token of tokens) {
      this.refreshToken(token);
    }
  }

  async refreshToken(token) {
    // Never create or overwrite rings for drag-preview ghost tokens!
    if (!token || token.destroyed || token.isPreview) return;
    const cfg = getModuleConfig();

    this._syncCornerIcons(token, cfg.enabled && cfg.hideCornerIcons);

    if (!cfg.enabled) {
      this.destroyToken(token);
      return;
    }

    const actor = token.actor;
    const effects = actor
      ? Array.from(actor.allApplicableEffects ? actor.allApplicableEffects() : (actor.effects ?? []))
      : [];
    const disposition = token.document?.disposition ?? 0;
    const isHostileOrNeutral = disposition <= 0;

    const entries = collectRingEntries(effects, {
      isGM: Boolean(game.user?.isGM),
      showEnemyEffects: cfg.showEnemyEffects,
      isHostileOrNeutral,
      customOverrides: cfg.customOverrides,
      resolveOriginItemType: (eff) => resolveOriginItemType(eff, actor),
    });

    // Also render any legacy v0.2.2 token-flag rings until cleared
    const appliedCustom = token.document?.getFlag?.(MODULE_ID, "appliedRings") ?? [];
    if (Array.isArray(appliedCustom) && appliedCustom.length > 0) {
      for (const ring of appliedCustom) {
        entries.push(customRingToEntry(ring));
      }
    }

    if (entries.length === 0) {
      this.destroyToken(token);
      return;
    }

    const pages = packRingPages(entries, {
      maxArcs: cfg.maxArcs,
      deadFullRing: cfg.deadFullRing,
    });

    const signature = JSON.stringify(pages.map((p) => p.map((e) => [e.label, e.color, e.texture])));
    let state = this.rings.get(token.id);

    if (!state || state.container?.destroyed || state.token !== token) {
      // ALWAYS destroy any previous container for this tokenId before creating a new one so nothing is ever orphaned!
      if (state) this._removeStateContainer(state);
      state = this._createTokenRingState(token);
      this.rings.set(token.id, state);
    }

    this._positionContainer(token, state, cfg);

    if (state.signature === signature) return;
    state.signature = signature;
    state.pages = pages;
    state.pageIndex = 0;
    state.cycleElapsed = 0;
    state.fadeElapsed = 0;
    state.fading = false;

    const buildId = ++state.buildId;
    const textures = await Promise.all(pages.map((page) => getRingPageTexture(page, 768)));
    if (buildId !== state.buildId || state.container?.destroyed || this.rings.get(token.id) !== state) return;

    state.textures = textures;
    state.activeSprite.texture = textures[0];
    state.activeSprite.alpha = 1;
    state.nextSprite.visible = false;
    state.nextSprite.alpha = 0;
  }

  _syncCornerIcons(token, hide) {
    if (!token?.effects) return;
    token.effects.visible = !hide;
  }

  _removeStateContainer(state) {
    try {
      state.container?.parent?.removeChild(state.container);
      state.container?.destroy({ children: true });
    } catch { /* ignore */ }
  }

  _createTokenRingState(token) {
    const container = new PIXI.Container();
    container.name = `status-effects-rings:${token.id}`;
    container.eventMode = "none";
    container.interactiveChildren = false;

    const activeSprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
    activeSprite.anchor.set(0.5, 0.5);

    const nextSprite = new PIXI.Sprite(PIXI.Texture.EMPTY);
    nextSprite.anchor.set(0.5, 0.5);
    nextSprite.visible = false;
    nextSprite.alpha = 0;

    container.addChild(activeSprite);
    container.addChild(nextSprite);

    const onPrimary = Boolean(canvas?.primary);
    if (onPrimary) {
      container.elevation = token.document?.elevation ?? 0;
      container.sortLayer = getUnderTokenSortLayer();
      container.sort = (token.mesh?.sort ?? 0) - 1;
      canvas.primary.addChild(container);
      canvas.primary.sortDirty = true;
    } else {
      container.zIndex = -10;
      token.addChildAt(container, 0);
    }

    return {
      token,
      container,
      onPrimary,
      activeSprite,
      nextSprite,
      pages: [],
      textures: [],
      signature: "",
      pageIndex: 0,
      cycleElapsed: 0,
      fadeElapsed: 0,
      fading: false,
      rotVelocity: 0,
      pulsePhase: Math.random() * Math.PI * 2,
      buildId: 0,
    };
  }

  _syncPosition(token, state) {
    const w = token.w || (token.document?.width ?? 1) * (canvas.grid?.size ?? 100);
    const h = token.h || (token.document?.height ?? 1) * (canvas.grid?.size ?? 100);
    if (state.onPrimary) {
      // Track the token's live ground-plane center smoothly during movement/drag animations
      const cx = token.x + w / 2;
      const cy = token.y + h / 2;
      state.container.position.set(cx, cy);
      const elev = token.document?.elevation ?? 0;
      if (state.container.elevation !== elev) {
        state.container.elevation = elev;
        if (canvas?.primary) canvas.primary.sortDirty = true;
      }
    } else {
      state.container.position.set(w / 2, h / 2);
    }
  }

  _positionContainer(token, state, cfg) {
    const w = token.w || (token.document?.width ?? 1) * (canvas.grid?.size ?? 100);
    const h = token.h || (token.document?.height ?? 1) * (canvas.grid?.size ?? 100);
    const isOutside = cfg.ringPlacement !== "inside";
    const baseMultiplier = isOutside ? 1.56 : 1.18;
    const diameter = Math.max(w, h) * baseMultiplier * (cfg.ringScale || 1.0);

    this._syncPosition(token, state);
    state.activeSprite.width = diameter;
    state.activeSprite.height = diameter;
    state.nextSprite.width = diameter;
    state.nextSprite.height = diameter;
  }

  destroyToken(token) {
    if (!token || token.isPreview) return;
    const state = this.rings.get(token.id);
    if (state) {
      this._removeStateContainer(state);
      this.rings.delete(token.id);
    }
    // Safety sweep: remove any container on canvas.primary matching this token id
    if (canvas?.primary?.children) {
      const tag = `status-effects-rings:${token.id}`;
      for (const child of [...canvas.primary.children]) {
        if (child?.name === tag) {
          try {
            canvas.primary.removeChild(child);
            child.destroy({ children: true });
          } catch { /* ignore */ }
        }
      }
    }
  }

  destroyAll() {
    for (const state of this.rings.values()) {
      this._removeStateContainer(state);
    }
    this.rings.clear();
    if (canvas?.primary?.children) {
      for (const child of [...canvas.primary.children]) {
        if (child?.name?.startsWith("status-effects-rings:")) {
          try {
            canvas.primary.removeChild(child);
            child.destroy({ children: true });
          } catch { /* ignore */ }
        }
      }
    }
  }

  _shouldRotate(token, mode) {
    if (mode === "always") return true;
    if (mode === "off") return false;
    if (mode === "selectedHover") return Boolean(token.controlled || token.hover);
    return Boolean(token.controlled);
  }

  _tick(dt) {
    if (this.rings.size === 0) return;
    const cfg = getModuleConfig();

    for (const [tokenId, state] of this.rings.entries()) {
      const token = state.token;
      if (!token || token.destroyed || state.container?.destroyed) {
        this._removeStateContainer(state);
        this.rings.delete(tokenId);
        continue;
      }

      state.container.visible = Boolean(token.visible);
      if (!state.container.visible) continue;

      this._syncPosition(token, state);

      const targetSpeed = this._shouldRotate(token, cfg.rotationMode) ? cfg.rotationSpeed : 0;
      const accel = 6.0;
      state.rotVelocity += (targetSpeed - state.rotVelocity) * Math.min(1, accel * dt);
      if (Math.abs(state.rotVelocity) > 0.0005) {
        state.container.rotation = (state.container.rotation + state.rotVelocity * dt) % (Math.PI * 2);
      }

      state.pulsePhase = (state.pulsePhase + dt * 1.8) % (Math.PI * 2);
      const breath = 1 + Math.sin(state.pulsePhase) * 0.012;
      state.container.scale.set(breath, breath);

      if (state.textures.length > 1) {
        if (!state.fading) {
          state.cycleElapsed += dt;
          if (state.cycleElapsed >= cfg.cycleSeconds) {
            state.cycleElapsed = 0;
            state.fading = true;
            state.fadeElapsed = 0;
            const nextIdx = (state.pageIndex + 1) % state.textures.length;
            state.nextSprite.texture = state.textures[nextIdx];
            state.nextSprite.alpha = 0;
            state.nextSprite.visible = true;
          }
        } else {
          state.fadeElapsed += dt;
          const t = Math.min(1, state.fadeElapsed / CROSSFADE_SECONDS);
          state.activeSprite.alpha = 1 - t;
          state.nextSprite.alpha = t;
          if (t >= 1) {
            state.pageIndex = (state.pageIndex + 1) % state.textures.length;
            state.activeSprite.texture = state.textures[state.pageIndex];
            state.activeSprite.alpha = 1;
            state.nextSprite.visible = false;
            state.nextSprite.alpha = 0;
            state.fading = false;
          }
        }
      }
    }
  }
}
