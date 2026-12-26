import { MODULE_ID } from "../data/presets.mjs";
import { registerSettings, getModuleConfig } from "./settings.mjs";
import { registerSocketHandlers } from "./socket.mjs";
import { StatusRingManager } from "./render/ring-manager.mjs";
import { StatusRingManagerApp } from "./apps/ring-manager-app.mjs";

const manager = new StatusRingManager();
let ringManagerApp = null;
let uiRefreshTimer = null;

function scheduleManagerUiRefresh() {
  if (!ringManagerApp?.rendered) return;
  if (uiRefreshTimer) clearTimeout(uiRefreshTimer);
  uiRefreshTimer = setTimeout(() => {
    uiRefreshTimer = null;
    if (ringManagerApp?.rendered) ringManagerApp.render({ force: true });
  }, 60);
}

function openRingManager() {
  const allowed = game.user?.isGM || game.settings.get(MODULE_ID, "allowPlayerCustomRings");
  if (!allowed) {
    ui.notifications?.warn("The GM has disabled the Effect Ring Manager for players.");
    return;
  }
  if (!ringManagerApp) {
    ringManagerApp = new StatusRingManagerApp();
  }
  ringManagerApp.render({ force: true });
}

Hooks.once("init", () => {
  registerSettings(() => manager.refreshAll(true));
});

Hooks.once("ready", () => {
  registerSocketHandlers();
  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      manager,
      openManager: openRingManager,
      refreshAll: (clearCache = false) => manager.refreshAll(clearCache),
      refreshToken: (token) => manager.refreshToken(token),
    };
  }
});

Hooks.on("getSceneControlButtons", (controls) => {
  const allowed = game.user?.isGM || game.settings.get(MODULE_ID, "allowPlayerCustomRings");
  if (!allowed) return;

  const toolDef = {
    name: "status-effects-rings-manager",
    title: "SER.Controls.openManager",
    icon: "fa-solid fa-ring",
    button: true,
    visible: true,
    onChange: () => openRingManager(),
    onClick: () => openRingManager(),
  };

  if (Array.isArray(controls)) {
    const tokenControls = controls.find((c) => c.name === "token" || c.name === "tokens");
    if (tokenControls && Array.isArray(tokenControls.tools)) {
      tokenControls.tools.push(toolDef);
    }
  } else if (controls && typeof controls === "object") {
    const tokenControls = controls.tokens ?? controls.token;
    if (tokenControls?.tools && typeof tokenControls.tools === "object") {
      tokenControls.tools["status-effects-rings-manager"] = toolDef;
    }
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

// Keep refreshToken ultra-cheap: only sync corner icon visibility, never rebuild rings per frame!
Hooks.on("refreshToken", (token) => {
  if (!token?.effects) return;
  const cfg = getModuleConfig();
  const shouldHide = cfg.enabled && cfg.hideCornerIcons;
  if (token.effects.visible === shouldHide) {
    token.effects.visible = !shouldHide;
  }
});

Hooks.on("updateToken", (tokenDoc, changes) => {
  const relevant =
    changes?.flags?.[MODULE_ID] !== undefined ||
    changes?.hidden !== undefined ||
    changes?.width !== undefined ||
    changes?.height !== undefined;
  if (!relevant) return;
  const token = tokenDoc.object ?? canvas?.tokens?.get(tokenDoc.id);
  if (token) manager.refreshToken(token);
  scheduleManagerUiRefresh();
});

Hooks.on("destroyToken", (token) => {
  manager.destroyToken(token);
});

Hooks.on("controlToken", () => {
  scheduleManagerUiRefresh();
});

Hooks.on("targetToken", () => {
  scheduleManagerUiRefresh();
});

function refreshFromEffect(effect) {
  const parent = effect?.parent;
  if (!parent) return;
  if (parent.documentName === "Actor") {
    manager.refreshActor(parent);
  } else if (parent.documentName === "Item" && parent.parent?.documentName === "Actor") {
    manager.refreshActor(parent.parent);
  }
  scheduleManagerUiRefresh();
}

Hooks.on("createActiveEffect", refreshFromEffect);
Hooks.on("updateActiveEffect", refreshFromEffect);
Hooks.on("deleteActiveEffect", refreshFromEffect);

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
