import { MODULE_ID } from "../data/presets.mjs";
import {
  normalizeCustomRing,
  removeRingFromTokenList,
} from "./rules/custom-rings.mjs";

const SOCKET_CHANNEL = `module.${MODULE_ID}`;

function buildActiveEffectData(ring) {
  return {
    name: ring.label,
    img: ring.texture || "icons/svg/aura.svg",
    disabled: false,
    flags: {
      [MODULE_ID]: {
        customRing: true,
        ringId: ring.id,
        label: ring.label,
        color: ring.color,
        texture: ring.texture,
        anim: ring.anim,
        createdBy: ring.createdBy,
        forceShow: true,
      },
    },
  };
}

async function applyEffectOnTokenDoc(tokenDoc, ring) {
  const actor = tokenDoc?.actor;
  if (!actor) return;

  // Replace existing custom ring ActiveEffect with same ringId or same uppercase label
  const existing = actor.effects.find((e) => {
    const f = e.flags?.[MODULE_ID];
    if (!f?.customRing) return false;
    return f.ringId === ring.id || String(f.label ?? e.name).toUpperCase() === ring.label;
  });

  const data = buildActiveEffectData(ring);
  if (existing) {
    await existing.update(data);
  } else {
    await actor.createEmbeddedDocuments("ActiveEffect", [data]);
  }
}

async function removeEffectFromTokenDoc(tokenDoc, { effectId, ringId, clearAll } = {}) {
  if (!tokenDoc) return;
  const actor = tokenDoc.actor;

  // 1. Delete matching ActiveEffect(s) on actor
  if (actor) {
    let toDelete = [];
    if (clearAll) {
      toDelete = actor.effects
        .filter((e) => Boolean(e.flags?.[MODULE_ID]?.customRing))
        .map((e) => e.id);
    } else if (effectId && actor.effects.has(effectId)) {
      toDelete = [effectId];
    } else if (ringId) {
      toDelete = actor.effects
        .filter((e) => e.flags?.[MODULE_ID]?.ringId === ringId)
        .map((e) => e.id);
    }
    if (toDelete.length) {
      await actor.deleteEmbeddedDocuments("ActiveEffect", toDelete);
    }
  }

  // 2. Also clean up any legacy v0.2.x token flag rings if present
  const legacy = tokenDoc.getFlag(MODULE_ID, "appliedRings");
  if (Array.isArray(legacy) && legacy.length) {
    if (clearAll) {
      await tokenDoc.unsetFlag(MODULE_ID, "appliedRings");
    } else if (ringId) {
      const next = removeRingFromTokenList(legacy, ringId);
      if (next.length) {
        await tokenDoc.setFlag(MODULE_ID, "appliedRings", next);
      } else {
        await tokenDoc.unsetFlag(MODULE_ID, "appliedRings");
      }
    }
  }
}

/**
 * Register GM socket listener so players can create/remove custom ring ActiveEffects
 * on unowned/enemy tokens when `allowPlayerCustomRings` is enabled.
 */
export function registerSocketHandlers() {
  game.socket.on(SOCKET_CHANNEL, async (payload) => {
    if (!payload || typeof payload !== "object") return;
    const activeGM = game.users.activeGM ?? game.users.find((u) => u.isGM && u.active);
    if (!game.user.isGM || activeGM?.id !== game.user.id) return;
    if (!game.settings.get(MODULE_ID, "allowPlayerCustomRings")) return;

    const scene = game.scenes.get(payload.sceneId);
    const tokenDoc = scene?.tokens?.get(payload.tokenId);
    if (!tokenDoc) return;

    if (payload.action === "applyRing" && payload.ring) {
      const normalized = normalizeCustomRing(payload.ring, payload.userId);
      await applyEffectOnTokenDoc(tokenDoc, normalized);
    } else if (payload.action === "removeRing") {
      await removeEffectFromTokenDoc(tokenDoc, {
        effectId: payload.effectId,
        ringId: payload.ringId,
        clearAll: Boolean(payload.clearAll),
      });
    }
  });
}

/**
 * Apply a custom ring as a real ActiveEffect on the token's Actor
 * (works for both owned ally tokens AND unowned enemy tokens via GM socket).
 */
export async function applyCustomRingToToken(token, ring) {
  if (!token?.document) return false;
  if (!token.actor) {
    ui.notifications?.warn(`Token "${token.name}" has no linked Actor.`);
    return false;
  }
  const normalized = normalizeCustomRing(ring, game.user.id);

  if (game.user.isGM || token.actor.isOwner) {
    await applyEffectOnTokenDoc(token.document, normalized);
    return true;
  }

  if (!game.settings.get(MODULE_ID, "allowPlayerCustomRings")) {
    ui.notifications?.warn("The GM has disabled player custom status rings.");
    return false;
  }

  const activeGM = game.users.activeGM ?? game.users.find((u) => u.isGM && u.active);
  if (!activeGM) {
    ui.notifications?.warn("An active GM must be online to apply custom rings to unowned enemy tokens.");
    return false;
  }

  game.socket.emit(SOCKET_CHANNEL, {
    action: "applyRing",
    sceneId: token.scene?.id ?? canvas.scene?.id,
    tokenId: token.id,
    ring: normalized,
    userId: game.user.id,
  });
  return true;
}

/**
 * Remove a custom ring ActiveEffect (or legacy token-flag ring) from a token
 * (works for both owned ally tokens AND unowned enemy tokens via GM socket).
 */
export async function removeCustomRingFromToken(token, opts = {}) {
  if (!token?.document) return false;
  const params = typeof opts === "string" ? { ringId: opts } : opts;

  if (game.user.isGM || token.actor?.isOwner || token.isOwner) {
    await removeEffectFromTokenDoc(token.document, params);
    return true;
  }

  if (!game.settings.get(MODULE_ID, "allowPlayerCustomRings")) {
    ui.notifications?.warn("The GM has disabled player custom status rings.");
    return false;
  }

  const activeGM = game.users.activeGM ?? game.users.find((u) => u.isGM && u.active);
  if (!activeGM) {
    ui.notifications?.warn("An active GM must be online to remove custom rings from unowned enemy tokens.");
    return false;
  }

  game.socket.emit(SOCKET_CHANNEL, {
    action: "removeRing",
    sceneId: token.scene?.id ?? canvas.scene?.id,
    tokenId: token.id,
    effectId: params.effectId ?? null,
    ringId: params.ringId ?? null,
    clearAll: Boolean(params.clearAll),
    userId: game.user.id,
  });
  return true;
}
