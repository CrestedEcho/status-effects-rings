import { MODULE_ID, TEXTURE_BASE } from "../../data/presets.mjs";
import { PREMADE_GROUPS, PREMADE_RINGS } from "../../data/premade-library.mjs";
import {
  normalizeCustomRing,
  upsertSavedRing,
  removeSavedRing,
} from "../rules/custom-rings.mjs";
import { renderRingPageCanvas } from "../render/ring-texture.mjs";
import {
  applyCustomRingToToken,
  removeCustomRingFromToken,
} from "../socket.mjs";

const BaseApp = foundry?.applications?.api?.ApplicationV2 ?? Application;

const GROUP_LABELS = {
  All: "All (71)",
  Core: "Core SW2.5",
  Category: "Categories",
  Combat: "Combat",
  Gemstone: "Gemstones",
  Material: "Metals & Craft",
  Emotion: "Emotions",
  Solid: "Solid Colors",
};

function getActiveTargetTokens() {
  const map = new Map();
  for (const t of canvas?.tokens?.controlled ?? []) {
    map.set(t.id, t);
  }
  for (const t of game.user?.targets ?? []) {
    map.set(t.id, t);
  }
  return Array.from(map.values());
}

/**
 * Collect all removable custom rings on a token (real Actor ActiveEffects + any legacy token-flag rings).
 */
function getRemovableRingsForToken(token) {
  const list = [];
  const actor = token.actor;
  if (actor?.effects) {
    for (const eff of actor.effects) {
      const f = eff.flags?.[MODULE_ID];
      if (!f?.customRing) continue;
      list.push({
        kind: "effect",
        effectId: eff.id,
        ringId: f.ringId ?? eff.id,
        label: String(f.label ?? eff.name ?? "RING").toUpperCase(),
        color: f.color ?? "#2a7f9e",
        texture: f.texture ?? "",
      });
    }
  }
  const legacy = token.document?.getFlag?.(MODULE_ID, "appliedRings") ?? [];
  if (Array.isArray(legacy)) {
    for (const r of legacy) {
      list.push({
        kind: "legacy",
        effectId: "",
        ringId: r.id ?? r.label,
        label: String(r.label ?? "RING").toUpperCase(),
        color: r.color ?? "#2a7f9e",
        texture: r.texture ?? "",
      });
    }
  }
  return list;
}

export class StatusRingManagerApp extends BaseApp {
  static DEFAULT_OPTIONS = {
    id: "status-effects-rings-manager",
    classes: ["ser-manager-app"],
    window: {
      title: "Status Effects Ring Manager",
      icon: "fa-solid fa-ring",
      resizable: true,
    },
    position: {
      width: 590,
      height: "auto",
    },
  };

  constructor(options = {}) {
    super(options);
    this.draft = {
      id: null,
      label: "MORALE",
      color: "#2a7f9e",
      texture: `${TEXTURE_BASE}/spellsong.webp`,
      anim: "flow",
    };
    this.activeTab = "mine";
    this.premadeGroup = "All";
    this._previewTimer = null;
    this._previewSeq = 0;
  }

  async _renderHTML() {
    const premades = this.premadeGroup === "All"
      ? PREMADE_RINGS
      : PREMADE_RINGS.filter((p) => p.group === this.premadeGroup);

    const myRings = game.user.getFlag(MODULE_ID, "savedRings") ?? [];
    const targetTokens = getActiveTargetTokens();
    const isGM = Boolean(game.user.isGM);

    const targetNames = targetTokens.length
      ? targetTokens.map((t) => foundry.utils.escapeHTML(t.name)).join(", ")
      : "None — select an ally token or target (T) any ally/enemy token on the map";

    const activeRows = [];
    for (const t of targetTokens) {
      const rings = getRemovableRingsForToken(t);
      for (const r of rings) {
        activeRows.push(`
          <div class="ser-item">
            <div class="ser-item-info">
              <span class="ser-swatch" style="background-color:${foundry.utils.escapeHTML(r.color)};${r.texture ? `background-image:url('${foundry.utils.escapeHTML(r.texture)}')` : ""}"></span>
              <div>
                <div class="ser-item-label">${foundry.utils.escapeHTML(r.label)}</div>
                <div class="ser-item-meta">On ${foundry.utils.escapeHTML(t.name)}${r.kind === "legacy" ? " (legacy)" : ""}</div>
              </div>
            </div>
            <div class="ser-item-actions">
              <button type="button" class="ser-btn danger" data-action="remove-applied" data-token-id="${t.id}" data-effect-id="${foundry.utils.escapeHTML(r.effectId)}" data-ring-id="${foundry.utils.escapeHTML(r.ringId)}">Remove</button>
            </div>
          </div>`);
      }
    }
    const activeRingsHtml = activeRows.join("");

    let savedHtml = "";
    if (this.activeTab === "all" && isGM) {
      const blocks = [];
      for (const user of game.users) {
        const rings = user.getFlag(MODULE_ID, "savedRings") ?? [];
        if (!rings.length) continue;
        const rows = rings
          .map(
            (r) => `
            <div class="ser-item">
              <div class="ser-item-info">
                <span class="ser-swatch" style="background-color:${foundry.utils.escapeHTML(r.color)};${r.texture ? `background-image:url('${foundry.utils.escapeHTML(r.texture)}')` : ""}"></span>
                <div>
                  <div class="ser-item-label">${foundry.utils.escapeHTML(r.label)}</div>
                  <div class="ser-item-meta">Saved by ${foundry.utils.escapeHTML(user.name)}</div>
                </div>
              </div>
              <div class="ser-item-actions">
                <button type="button" class="ser-btn primary" data-action="apply-saved" data-user-id="${user.id}" data-ring-id="${foundry.utils.escapeHTML(r.id)}">Apply</button>
                <button type="button" class="ser-btn" data-action="load-saved" data-user-id="${user.id}" data-ring-id="${foundry.utils.escapeHTML(r.id)}">Load</button>
              </div>
            </div>`
          )
          .join("");
        blocks.push(rows);
      }
      savedHtml = blocks.length
        ? blocks.join("")
        : `<div class="ser-empty">No players have saved custom rings yet.</div>`;
    } else {
      savedHtml = myRings.length
        ? myRings
            .map(
              (r) => `
              <div class="ser-item">
                <div class="ser-item-info">
                  <span class="ser-swatch" style="background-color:${foundry.utils.escapeHTML(r.color)};${r.texture ? `background-image:url('${foundry.utils.escapeHTML(r.texture)}')` : ""}"></span>
                  <div class="ser-item-label">${foundry.utils.escapeHTML(r.label)}</div>
                </div>
                <div class="ser-item-actions">
                  <button type="button" class="ser-btn primary" data-action="apply-saved" data-user-id="${game.user.id}" data-ring-id="${foundry.utils.escapeHTML(r.id)}">Apply</button>
                  <button type="button" class="ser-btn" data-action="load-saved" data-user-id="${game.user.id}" data-ring-id="${foundry.utils.escapeHTML(r.id)}">Edit</button>
                  <button type="button" class="ser-btn danger" data-action="delete-saved" data-ring-id="${foundry.utils.escapeHTML(r.id)}">Delete</button>
                </div>
              </div>`
            )
            .join("")
        : `<div class="ser-empty">No saved rings yet. Pick a premade material or upload a texture above, then click Save to My Rings.</div>`;
    }

    const groupTabsHtml = ["All", ...PREMADE_GROUPS]
      .map(
        (g) => `<button type="button" class="ser-tab ${this.premadeGroup === g ? "active" : ""}" data-action="premade-group" data-group="${foundry.utils.escapeHTML(g)}">${foundry.utils.escapeHTML(GROUP_LABELS[g] ?? g)}</button>`
      )
      .join("");

    const premadeHtml = premades
      .map(
        (p) => `
        <button type="button" class="ser-premade-chip" data-action="pick-premade"
          data-label="${foundry.utils.escapeHTML(p.label)}"
          data-color="${foundry.utils.escapeHTML(p.color)}"
          data-texture="${foundry.utils.escapeHTML(p.texture)}">
          <span class="ser-swatch" style="background-color:${foundry.utils.escapeHTML(p.color)};background-image:url('${foundry.utils.escapeHTML(p.texture)}')"></span>
          <span>${foundry.utils.escapeHTML(p.label)}</span>
        </button>`
      )
      .join("");

    const wrapper = document.createElement("div");
    wrapper.className = "ser-manager-root";
    wrapper.innerHTML = `
      <div class="ser-target-bar">
        <strong>Target Token(s):</strong> ${targetNames}
      </div>

      <div class="ser-composer">
        <div class="ser-preview-box">
          <canvas id="ser-preview-canvas" width="256" height="256"></canvas>
          <span class="ser-item-meta">Live Ring Preview</span>
        </div>
        <div class="ser-fields">
          <div class="ser-row">
            <label>Ring Text</label>
            <input type="text" name="label" value="${foundry.utils.escapeHTML(this.draft.label)}" placeholder="e.g. MORALE, HEXED, BLESS" />
          </div>
          <div class="ser-row">
            <label>Color</label>
            <input type="color" name="colorPicker" value="${foundry.utils.escapeHTML(this.draft.color)}" />
            <input type="text" name="colorHex" value="${foundry.utils.escapeHTML(this.draft.color)}" />
          </div>
          <div class="ser-row">
            <label>Texture</label>
            <input type="text" name="texture" value="${foundry.utils.escapeHTML(this.draft.texture ?? "")}" placeholder="Upload or pick a texture..." />
            <button type="button" class="ser-btn" data-action="browse-texture" title="Browse or upload image">Upload</button>
          </div>
          <div class="ser-btn-row">
            <button type="button" class="ser-btn primary" data-action="apply-draft">Apply to Token(s)</button>
            <button type="button" class="ser-btn" data-action="save-draft">${this.draft.id ? "Update Saved Ring" : "Save to My Rings"}</button>
            ${this.draft.id ? `<button type="button" class="ser-btn" data-action="new-draft">New</button>` : ""}
          </div>
        </div>
      </div>

      <div class="ser-section">
        <div class="ser-section-header">Premade Ring Materials (${PREMADE_RINGS.length} Built-In)</div>
        <div class="ser-tabs" style="flex-wrap:wrap">${groupTabsHtml}</div>
        <div class="ser-premade-grid" style="max-height:118px">${premadeHtml}</div>
      </div>

      <div class="ser-section">
        <div class="ser-section-header">
          <span>Saved Rings</span>
          ${isGM ? `
            <div class="ser-tabs">
              <button type="button" class="ser-tab ${this.activeTab === "mine" ? "active" : ""}" data-action="tab" data-tab="mine">My Rings</button>
              <button type="button" class="ser-tab ${this.activeTab === "all" ? "active" : ""}" data-action="tab" data-tab="all">All Users (GM)</button>
            </div>
          ` : ""}
        </div>
        <div class="ser-list">${savedHtml}</div>
      </div>

      ${activeRingsHtml ? `
        <div class="ser-section">
          <div class="ser-section-header">
            <span>Active Custom Rings on Target Token(s)</span>
            <button type="button" class="ser-btn danger" data-action="clear-all-applied">Clear All</button>
          </div>
          <div class="ser-list">${activeRingsHtml}</div>
        </div>
      ` : ""}
    `;
    return wrapper;
  }

  _replaceHTML(result, content) {
    content.replaceChildren(result);
    // IMPORTANT: Bind events to `result` (fresh inner wrapper), NEVER `content`, so listeners never stack!
    this._bindEvents(result);
    this._updatePreviewImmediate(result);
  }

  _schedulePreview(root) {
    if (this._previewTimer) clearTimeout(this._previewTimer);
    this._previewTimer = setTimeout(() => {
      this._previewTimer = null;
      this._updatePreviewImmediate(root);
    }, 80);
  }

  async _updatePreviewImmediate(root) {
    const target = root.querySelector("#ser-preview-canvas");
    if (!target) return;
    const seq = ++this._previewSeq;
    const entry = {
      label: (this.draft.label || "RING").toUpperCase(),
      color: this.draft.color || "#2a7f9e",
      texture: this.draft.texture || null,
    };
    const rendered = await renderRingPageCanvas([entry], 256);
    if (seq !== this._previewSeq || !target.isConnected) return;
    const ctx = target.getContext("2d");
    ctx.clearRect(0, 0, target.width, target.height);
    ctx.drawImage(rendered, 0, 0);
  }

  _bindEvents(root) {
    const labelInput = root.querySelector('input[name="label"]');
    const colorPicker = root.querySelector('input[name="colorPicker"]');
    const colorHex = root.querySelector('input[name="colorHex"]');
    const textureInput = root.querySelector('input[name="texture"]');

    labelInput?.addEventListener("input", (e) => {
      this.draft.label = e.target.value;
      this._schedulePreview(root);
    });

    colorPicker?.addEventListener("input", (e) => {
      this.draft.color = e.target.value;
      if (colorHex) colorHex.value = e.target.value;
      this._schedulePreview(root);
    });

    colorHex?.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        this.draft.color = val;
        if (colorPicker) colorPicker.value = val;
        this._schedulePreview(root);
      }
    });

    textureInput?.addEventListener("change", (e) => {
      this.draft.texture = e.target.value.trim() || null;
      this._schedulePreview(root);
    });

    root.addEventListener("click", async (ev) => {
      const btn = ev.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === "premade-group") {
        this.premadeGroup = btn.dataset.group || "All";
        this.render({ force: true });
        return;
      }

      if (action === "browse-texture") {
        const FP = foundry?.applications?.apps?.FilePicker?.implementation ?? FilePicker;
        const fp = new FP({
          type: "image",
          current: this.draft.texture || TEXTURE_BASE,
          callback: (path) => {
            this.draft.texture = path;
            if (textureInput) textureInput.value = path;
            this._updatePreviewImmediate(root);
          },
        });
        fp.browse();
        return;
      }

      if (action === "pick-premade") {
        this.draft.color = btn.dataset.color;
        this.draft.texture = btn.dataset.texture;
        if (!this.draft.label.trim()) {
          this.draft.label = btn.dataset.label;
        }
        this.render({ force: true });
        return;
      }

      if (action === "new-draft") {
        this.draft.id = null;
        this.render({ force: true });
        return;
      }

      if (action === "save-draft") {
        const ring = normalizeCustomRing(this.draft, game.user.id);
        const current = game.user.getFlag(MODULE_ID, "savedRings") ?? [];
        const next = upsertSavedRing(current, ring);
        await game.user.setFlag(MODULE_ID, "savedRings", next);
        this.draft.id = ring.id;
        ui.notifications?.info(`Saved custom ring "${ring.label}".`);
        this.render({ force: true });
        return;
      }

      if (action === "apply-draft") {
        const targets = getActiveTargetTokens();
        if (!targets.length) {
          ui.notifications?.warn("Select an ally token or target (T) any ally/enemy token on the map first.");
          return;
        }
        const ring = normalizeCustomRing({ ...this.draft, id: this.draft.id ?? undefined }, game.user.id);
        for (const t of targets) {
          await applyCustomRingToToken(t, ring);
        }
        return;
      }

      if (action === "apply-saved") {
        const targets = getActiveTargetTokens();
        if (!targets.length) {
          ui.notifications?.warn("Select an ally token or target (T) any ally/enemy token on the map first.");
          return;
        }
        const owner = game.users.get(btn.dataset.userId);
        const rings = owner?.getFlag(MODULE_ID, "savedRings") ?? [];
        const found = rings.find((r) => r.id === btn.dataset.ringId);
        if (!found) return;
        for (const t of targets) {
          await applyCustomRingToToken(t, found);
        }
        return;
      }

      if (action === "load-saved") {
        const owner = game.users.get(btn.dataset.userId);
        const rings = owner?.getFlag(MODULE_ID, "savedRings") ?? [];
        const found = rings.find((r) => r.id === btn.dataset.ringId);
        if (!found) return;
        this.draft = {
          id: owner.id === game.user.id ? found.id : null,
          label: found.label,
          color: found.color,
          texture: found.texture,
          anim: found.anim ?? "static",
        };
        this.render({ force: true });
        return;
      }

      if (action === "delete-saved") {
        const current = game.user.getFlag(MODULE_ID, "savedRings") ?? [];
        const next = removeSavedRing(current, btn.dataset.ringId);
        await game.user.setFlag(MODULE_ID, "savedRings", next);
        if (this.draft.id === btn.dataset.ringId) this.draft.id = null;
        this.render({ force: true });
        return;
      }

      if (action === "remove-applied") {
        const token = canvas?.tokens?.get(btn.dataset.tokenId);
        if (!token) return;
        await removeCustomRingFromToken(token, {
          effectId: btn.dataset.effectId || null,
          ringId: btn.dataset.ringId || null,
        });
        return;
      }

      if (action === "clear-all-applied") {
        const targets = getActiveTargetTokens();
        for (const t of targets) {
          await removeCustomRingFromToken(t, { clearAll: true });
        }
        return;
      }

      if (action === "tab") {
        this.activeTab = btn.dataset.tab || "mine";
        this.render({ force: true });
      }
    });
  }
}
