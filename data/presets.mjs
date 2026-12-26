export const MODULE_ID = "status-effects-rings";
export const TEXTURE_BASE = `modules/${MODULE_ID}/assets/textures`;

/**
 * SW2.5 core status presets (matching sw25-ce module/rules/conditions.mjs)
 * plus system-agnostic aliases.
 */
export const STATUS_PRESETS = {
  dead:        { label: "DEAD",        color: "#16161a", texture: "dead.webp",        priority: 1, anim: "drift" },
  unconscious: { label: "UNCONSCIOUS", color: "#3a1c2e", texture: "unconscious.webp", priority: 2, anim: "pulse" },
  petrified:   { label: "PETRIFIED",   color: "#6c6f75", texture: "petrified.webp",   priority: 2, anim: "static" },
  asleep:      { label: "ASLEEP",      color: "#2b3a67", texture: "asleep.webp",      priority: 2, anim: "drift" },
  stun:        { label: "STUNNED",     color: "#c79a1e", texture: "stun.webp",        priority: 2, anim: "flicker" },
  entangled:   { label: "ENTANGLED",   color: "#2f5233", texture: "entangled.webp",   priority: 2, anim: "sway" },
  prone:       { label: "PRONE",       color: "#7c4d2b", texture: "prone.webp",       priority: 3, anim: "static" },
  blinded:     { label: "BLINDED",     color: "#2c2438", texture: "blinded.webp",     priority: 3, anim: "swirl" },
  invisible:   { label: "INVISIBLE",   color: "#5c7a99", texture: "invisible.webp",   priority: 3, anim: "shimmer" },
  flying:      { label: "FLYING",      color: "#3888b8", texture: "flying.webp",      priority: 3, anim: "flow" },
  fear:        { label: "FRIGHTENED",  color: "#6b2d5c", texture: "fear.webp",        priority: 3, anim: "pulse" },
  frenzy:      { label: "FRENZIED",    color: "#b82525", texture: "frenzy.webp",      priority: 3, anim: "pulse" },
  confused:    { label: "CONFUSED",    color: "#8f4fa8", texture: "confused.webp",    priority: 3, anim: "swirl" },
  charmed:     { label: "CHARMED",     color: "#c94c8a", texture: "charmed.webp",     priority: 3, anim: "pulse" },
  hungry:      { label: "HUNGRY",      color: "#8a6e3d", texture: "hungry.webp",      priority: 3, anim: "static" },
  intoxicated: { label: "INTOXICATED", color: "#b5762a", texture: "intoxicated.webp", priority: 3, anim: "drift" },
  poison:      { label: "POISONED",    color: "#2e8b3c", texture: "poison.webp",      priority: 4, anim: "drift" },
  curse:       { label: "CURSED",      color: "#4a1966", texture: "curse.webp",       priority: 4, anim: "pulse" },
  disease:     { label: "DISEASED",    color: "#6b7f2a", texture: "disease.webp",     priority: 4, anim: "drift" },
};

/** Common cross-system status ID aliases -> canonical STATUS_PRESETS key. */
export const STATUS_ALIASES = {
  defeated: "dead",
  sleep: "asleep",
  sleeping: "asleep",
  blind: "blinded",
  fly: "flying",
  hover: "flying",
  restrain: "entangled",
  restrained: "entangled",
  grappled: "entangled",
  stunned: "stun",
  frightened: "fear",
  frenzied: "frenzy",
  berserk: "frenzy",
  poisoned: "poison",
  cursed: "curse",
  diseased: "disease",
  petrifaction: "petrified",
  stone: "petrified",
  charm: "charmed",
  dominated: "charmed",
  drunk: "intoxicated",
};

/** Non-status ActiveEffect category presets (SW2.5 item types + generic fallbacks). */
export const CATEGORY_PRESETS = {
  spellsong:       { color: "#2a7f9e", texture: "spellsong.webp",       priority: 5, anim: "flow" },
  technique:       { color: "#b85d19", texture: "technique.webp",       priority: 5, anim: "pulse" },
  alchemy:         { color: "#1f7a68", texture: "alchemy.webp",         priority: 5, anim: "shimmer" },
  tactics:         { color: "#3d5a99", texture: "tactics.webp",         priority: 5, anim: "static" },
  "spell-buff":    { color: "#2b6cb0", texture: "spell-buff.webp",      priority: 5, anim: "shimmer" },
  "spell-debuff":  { color: "#a62639", texture: "spell-debuff.webp",    priority: 5, anim: "pulse" },
  "generic-buff":  { color: "#2f7d4b", texture: "generic-buff.webp",    priority: 5, anim: "static" },
  "generic-debuff":{ color: "#9b2c2c", texture: "generic-debuff.webp",  priority: 5, anim: "static" },
};

/** SW2.5 item types whose transferred ActiveEffects are active combat effects. */
export const ACTIVE_ITEM_TYPES = new Set([
  "spell",
  "magicalsong",
  "enhancearts",
  "ridingtrick",
  "alchemytech",
  "phasearea",
  "tactics",
  "infusion",
  "barbarousskill",
  "essenceweave",
  "combatability",
  "monsterability",
  "consumable",
]);

/** SW2.5 item types whose permanent transfer:true ActiveEffects are passive gear/racial bonuses (skip by default). */
export const PASSIVE_ITEM_TYPES = new Set([
  "weapon",
  "armor",
  "accessory",
  "item",
  "race",
  "raceability",
  "skill",
  "language",
  "otherfeature",
]);

/** Map SW2.5 active item types to CATEGORY_PRESETS keys. */
export const ITEM_TYPE_TO_CATEGORY = {
  magicalsong: "spellsong",
  enhancearts: "technique",
  ridingtrick: "technique",
  barbarousskill: "technique",
  alchemytech: "alchemy",
  phasearea: "alchemy",
  infusion: "alchemy",
  essenceweave: "alchemy",
  tactics: "tactics",
  combatability: "tactics",
};

/** Shorten long sw25-ce display labels cleanly for ring arcs. */
export const SHORT_LABEL_OVERRIDES = {
  "charmed / dominated": "CHARMED",
  "hungry / sleep-deprived": "HUNGRY",
};
