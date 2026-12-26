import { MODULE_ID } from "../data/presets.mjs";

export function registerSettings(onChange) {
  const trigger = () => {
    if (typeof onChange === "function") onChange();
  };

  game.settings.register(MODULE_ID, "enabled", {
    name: "SER.Settings.enabled.name",
    hint: "SER.Settings.enabled.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "allowPlayerCustomRings", {
    name: "SER.Settings.allowPlayerCustomRings.name",
    hint: "SER.Settings.allowPlayerCustomRings.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => {
      ui.controls?.render({ reset: false });
      trigger();
    },
  });

  game.settings.register(MODULE_ID, "ringPlacement", {
    name: "SER.Settings.ringPlacement.name",
    hint: "SER.Settings.ringPlacement.hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      outside: "SER.Settings.ringPlacement.outside",
      inside: "SER.Settings.ringPlacement.inside",
    },
    default: "outside",
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "ringScale", {
    name: "SER.Settings.ringScale.name",
    hint: "SER.Settings.ringScale.hint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 0.75, max: 1.6, step: 0.02 },
    default: 1.0,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "hideCornerIcons", {
    name: "SER.Settings.hideCornerIcons.name",
    hint: "SER.Settings.hideCornerIcons.hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "rotationMode", {
    name: "SER.Settings.rotationMode.name",
    hint: "SER.Settings.rotationMode.hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      selected: "SER.Settings.rotationMode.selected",
      selectedHover: "SER.Settings.rotationMode.selectedHover",
      always: "SER.Settings.rotationMode.always",
      off: "SER.Settings.rotationMode.off",
    },
    default: "selected",
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "rotationSpeed", {
    name: "SER.Settings.rotationSpeed.name",
    hint: "SER.Settings.rotationSpeed.hint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 0.1, max: 2.5, step: 0.05 },
    default: 0.55,
  });

  game.settings.register(MODULE_ID, "cycleSeconds", {
    name: "SER.Settings.cycleSeconds.name",
    hint: "SER.Settings.cycleSeconds.hint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 1.5, max: 10.0, step: 0.5 },
    default: 3.0,
  });

  game.settings.register(MODULE_ID, "maxArcs", {
    name: "SER.Settings.maxArcs.name",
    hint: "SER.Settings.maxArcs.hint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 1, max: 3, step: 1 },
    default: 3,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "deadFullRing", {
    name: "SER.Settings.deadFullRing.name",
    hint: "SER.Settings.deadFullRing.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "showEnemyEffects", {
    name: "SER.Settings.showEnemyEffects.name",
    hint: "SER.Settings.showEnemyEffects.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: trigger,
  });

  game.settings.register(MODULE_ID, "customOverrides", {
    name: "SER.Settings.customOverrides.name",
    hint: "SER.Settings.customOverrides.hint",
    scope: "world",
    config: true,
    type: String,
    default: "{}",
    onChange: trigger,
  });
}

export function getModuleConfig() {
  let customOverrides = {};
  try {
    const raw = game.settings.get(MODULE_ID, "customOverrides");
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object") customOverrides = parsed;
  } catch {
    customOverrides = {};
  }

  return {
    enabled: Boolean(game.settings.get(MODULE_ID, "enabled")),
    allowPlayerCustomRings: Boolean(game.settings.get(MODULE_ID, "allowPlayerCustomRings")),
    ringPlacement: String(game.settings.get(MODULE_ID, "ringPlacement") || "outside"),
    ringScale: Number(game.settings.get(MODULE_ID, "ringScale") || 1.0),
    hideCornerIcons: Boolean(game.settings.get(MODULE_ID, "hideCornerIcons")),
    rotationMode: String(game.settings.get(MODULE_ID, "rotationMode") || "selected"),
    rotationSpeed: Number(game.settings.get(MODULE_ID, "rotationSpeed") || 0.55),
    cycleSeconds: Math.max(1.0, Number(game.settings.get(MODULE_ID, "cycleSeconds") || 3.0)),
    maxArcs: Math.max(1, Math.min(3, Number(game.settings.get(MODULE_ID, "maxArcs") || 3))),
    deadFullRing: Boolean(game.settings.get(MODULE_ID, "deadFullRing")),
    showEnemyEffects: Boolean(game.settings.get(MODULE_ID, "showEnemyEffects")),
    customOverrides,
  };
}
