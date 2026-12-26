import { MODULE_ID } from "../data/presets.mjs";
import { registerSettings } from "./settings.mjs";
import { StatusRingManager } from "./render/ring-manager.mjs";

const manager = new StatusRingManager();

Hooks.once("init", () => {
  registerSettings(() => manager.refreshAll(true));
});

Hooks.once("ready", () => {
  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      manager,
      refreshAll: (clearCache = false) => manager.refreshAll(clearCache),
      refreshToken: (token) => manager.refreshToken(token),
    };
  }
});

Hooks.on("canvasReady", () => {
  manager.stopTicker();
  manager.destroyAll();
  manager.startTicker();
  manager.refreshAll(false);
});

Hooks.on("canvasTearDown", () => {
  manager.stopTicker();
  manager.destroyAll();
});

Hooks.on("drawToken", (token) => {
  manager.refreshToken(token);
});

Hooks.on("refreshToken", (token) => {
  manager.refreshToken(token);
});

Hooks.on("destroyToken", (token) => {
  manager.destroyToken(token);
});

Hooks.on("controlToken", (token) => {
  manager.refreshToken(token);
});

Hooks.on("hoverToken", (token) => {
  manager.refreshToken(token);
});

function refreshFromEffect(effect) {
  const parent = effect?.parent;
  if (!parent) return;
  if (parent.documentName === "Actor") {
    manager.refreshActor(parent);
  } else if (parent.documentName === "Item" && parent.parent?.documentName === "Actor") {
    manager.refreshActor(parent.parent);
  }
}

Hooks.on("createActiveEffect", refreshFromEffect);
Hooks.on("updateActiveEffect", refreshFromEffect);
Hooks.on("deleteActiveEffect", refreshFromEffect);

/**
 * Inject per-effect Status Effects Ring controls (color, custom texture path, label, hidden)
 * into Foundry's ActiveEffectConfig sheet.
 */
Hooks.on("renderActiveEffectConfig", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root || root.querySelector(".ser-effect-config")) return;

  const effect = app.document ?? app.object;
  if (!effect) return;
  const flags = effect.flags?.[MODULE_ID] ?? {};

  const section = document.createElement("fieldset");
  section.className = "ser-effect-config";
  section.innerHTML = `
    <legend>${game.i18n.localize("SER.EffectConfig.section")}</legend>
    <div class="form-group">
      <label>${game.i18n.localize("SER.EffectConfig.label")}</label>
      <div class="form-fields">
        <input type="text" name="flags.${MODULE_ID}.label" value="${foundry.utils.escapeHTML(flags.label ?? "")}" placeholder="Auto (Effect Name)" />
      </div>
    </div>
    <div class="form-group">
      <label>${game.i18n.localize("SER.EffectConfig.color")}</label>
      <div class="form-fields">
        <input type="text" name="flags.${MODULE_ID}.color" value="${foundry.utils.escapeHTML(flags.color ?? "")}" placeholder="#2e8b3c" />
      </div>
    </div>
    <div class="form-group">
      <label>${game.i18n.localize("SER.EffectConfig.texture")}</label>
      <div class="form-fields">
        <input type="text" name="flags.${MODULE_ID}.texture" value="${foundry.utils.escapeHTML(flags.texture ?? "")}" placeholder="modules/${MODULE_ID}/assets/textures/..." />
      </div>
    </div>
    <div class="form-group">
      <label>${game.i18n.localize("SER.EffectConfig.hidden")}</label>
      <div class="form-fields">
        <input type="checkbox" name="flags.${MODULE_ID}.hidden" ${flags.hidden ? "checked" : ""} />
      </div>
    </div>
  `;

  const detailsTab = root.querySelector('section[data-tab="details"], .tab[data-tab="details"], form');
  if (detailsTab) detailsTab.appendChild(section);
});
