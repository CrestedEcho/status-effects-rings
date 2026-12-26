import { TEXTURE_BASE } from "./presets.mjs";

export const PREMADE_GROUPS = ["Core","Category","Combat","Gemstone","Material","Emotion","Solid"];

export const PREMADE_RINGS = [
  {
    "id": "dead",
    "label": "DEAD",
    "color": "#16161a",
    "rim": "#4a4a55",
    "group": "Core",
    "filename": "dead.webp"
  },
  {
    "id": "unconscious",
    "label": "UNCONSCIOUS",
    "color": "#3a1c2e",
    "rim": "#8e4a73",
    "group": "Core",
    "filename": "unconscious.webp"
  },
  {
    "id": "asleep",
    "label": "ASLEEP",
    "color": "#2b3a67",
    "rim": "#6c87d4",
    "group": "Core",
    "filename": "asleep.webp"
  },
  {
    "id": "petrified",
    "label": "PETRIFIED",
    "color": "#5b5e64",
    "rim": "#9ea2aa",
    "group": "Core",
    "filename": "petrified.webp"
  },
  {
    "id": "entangled",
    "label": "ENTANGLED",
    "color": "#284c2c",
    "rim": "#66a86d",
    "group": "Core",
    "filename": "entangled.webp"
  },
  {
    "id": "prone",
    "label": "PRONE",
    "color": "#764827",
    "rim": "#c88856",
    "group": "Core",
    "filename": "prone.webp"
  },
  {
    "id": "blinded",
    "label": "BLINDED",
    "color": "#2c2438",
    "rim": "#766591",
    "group": "Core",
    "filename": "blinded.webp"
  },
  {
    "id": "invisible",
    "label": "INVISIBLE",
    "color": "#4f6d8a",
    "rim": "#9cc1e3",
    "group": "Core",
    "filename": "invisible.webp"
  },
  {
    "id": "flying",
    "label": "FLYING",
    "color": "#2b77a6",
    "rim": "#7ac8f5",
    "group": "Core",
    "filename": "flying.webp"
  },
  {
    "id": "stun",
    "label": "STUNNED",
    "color": "#b58918",
    "rim": "#f5d36c",
    "group": "Core",
    "filename": "stun.webp"
  },
  {
    "id": "fear",
    "label": "FRIGHTENED",
    "color": "#652656",
    "rim": "#b85ea2",
    "group": "Core",
    "filename": "fear.webp"
  },
  {
    "id": "frenzy",
    "label": "FRENZIED",
    "color": "#a82020",
    "rim": "#f06556",
    "group": "Core",
    "filename": "frenzy.webp"
  },
  {
    "id": "confused",
    "label": "CONFUSED",
    "color": "#7e4396",
    "rim": "#c88be0",
    "group": "Core",
    "filename": "confused.webp"
  },
  {
    "id": "charmed",
    "label": "CHARMED",
    "color": "#b83e7a",
    "rim": "#f58ec0",
    "group": "Core",
    "filename": "charmed.webp"
  },
  {
    "id": "hungry",
    "label": "HUNGRY",
    "color": "#7d6233",
    "rim": "#c7a469",
    "group": "Core",
    "filename": "hungry.webp"
  },
  {
    "id": "intoxicated",
    "label": "INTOXICATED",
    "color": "#a66a22",
    "rim": "#e8af64",
    "group": "Core",
    "filename": "intoxicated.webp"
  },
  {
    "id": "poison",
    "label": "POISONED",
    "color": "#257831",
    "rim": "#72db6b",
    "group": "Core",
    "filename": "poison.webp"
  },
  {
    "id": "curse",
    "label": "CURSED",
    "color": "#4a1966",
    "rim": "#a75cd4",
    "group": "Core",
    "filename": "curse.webp"
  },
  {
    "id": "disease",
    "label": "DISEASED",
    "color": "#5c6f22",
    "rim": "#a8c255",
    "group": "Core",
    "filename": "disease.webp"
  },
  {
    "id": "spellsong",
    "label": "SPELLSONG",
    "color": "#237391",
    "rim": "#6fd0f2",
    "group": "Category",
    "filename": "spellsong.webp"
  },
  {
    "id": "technique",
    "label": "TECHNIQUE",
    "color": "#a85214",
    "rim": "#f09956",
    "group": "Category",
    "filename": "technique.webp"
  },
  {
    "id": "alchemy",
    "label": "ALCHEMY",
    "color": "#1b6e5d",
    "rim": "#5fd1b8",
    "group": "Category",
    "filename": "alchemy.webp"
  },
  {
    "id": "tactics",
    "label": "TACTICS",
    "color": "#35518c",
    "rim": "#7ea2ed",
    "group": "Category",
    "filename": "tactics.webp"
  },
  {
    "id": "spell-buff",
    "label": "SPELL BUFF",
    "color": "#2662a3",
    "rim": "#74b5fa",
    "group": "Category",
    "filename": "spell-buff.webp"
  },
  {
    "id": "spell-debuff",
    "label": "DEBUFF",
    "color": "#962032",
    "rim": "#e8687b",
    "group": "Category",
    "filename": "spell-debuff.webp"
  },
  {
    "id": "generic-buff",
    "label": "BUFF",
    "color": "#2a7043",
    "rim": "#6fd192",
    "group": "Category",
    "filename": "generic-buff.webp"
  },
  {
    "id": "generic-debuff",
    "label": "PENALTY",
    "color": "#8c2626",
    "rim": "#de6d6d",
    "group": "Category",
    "filename": "generic-debuff.webp"
  },
  {
    "id": "burning",
    "label": "BURNING",
    "color": "#8f240e",
    "rim": "#ff8833",
    "group": "Combat",
    "filename": "burning.webp"
  },
  {
    "id": "frozen",
    "label": "FROZEN",
    "color": "#1e5c82",
    "rim": "#9ae6ff",
    "group": "Combat",
    "filename": "frozen.webp"
  },
  {
    "id": "shocked",
    "label": "SHOCKED",
    "color": "#253478",
    "rim": "#91b8ff",
    "group": "Combat",
    "filename": "shocked.webp"
  },
  {
    "id": "bleeding",
    "label": "BLEEDING",
    "color": "#6e1118",
    "rim": "#e0434e",
    "group": "Combat",
    "filename": "bleeding.webp"
  },
  {
    "id": "blessed",
    "label": "BLESSED",
    "color": "#9e771c",
    "rim": "#ffe58f",
    "group": "Combat",
    "filename": "blessed.webp"
  },
  {
    "id": "warded",
    "label": "WARDED",
    "color": "#1c4d8a",
    "rim": "#6ec2ff",
    "group": "Combat",
    "filename": "warded.webp"
  },
  {
    "id": "healing",
    "label": "HEALING",
    "color": "#1d7348",
    "rim": "#7af0b0",
    "group": "Combat",
    "filename": "healing.webp"
  },
  {
    "id": "hasted",
    "label": "HASTED",
    "color": "#1b6b7a",
    "rim": "#7df2ff",
    "group": "Combat",
    "filename": "hasted.webp"
  },
  {
    "id": "silenced",
    "label": "SILENCED",
    "color": "#3b324f",
    "rim": "#9c8ec2",
    "group": "Combat",
    "filename": "silenced.webp"
  },
  {
    "id": "stealth",
    "label": "STEALTH",
    "color": "#1b202e",
    "rim": "#68789c",
    "group": "Combat",
    "filename": "stealth.webp"
  },
  {
    "id": "gravity",
    "label": "GRAVITY",
    "color": "#381c59",
    "rim": "#a770eb",
    "group": "Combat",
    "filename": "gravity.webp"
  },
  {
    "id": "berserk",
    "label": "BERSERK",
    "color": "#591015",
    "rim": "#ff4d57",
    "group": "Combat",
    "filename": "berserk.webp"
  },
  {
    "id": "gem-ruby",
    "label": "RUBY",
    "color": "#7d0f24",
    "rim": "#ff5c7a",
    "group": "Gemstone",
    "filename": "gem-ruby.webp"
  },
  {
    "id": "gem-sapphire",
    "label": "SAPPHIRE",
    "color": "#133378",
    "rim": "#69a2ff",
    "group": "Gemstone",
    "filename": "gem-sapphire.webp"
  },
  {
    "id": "gem-emerald",
    "label": "EMERALD",
    "color": "#0f6138",
    "rim": "#5ce69c",
    "group": "Gemstone",
    "filename": "gem-emerald.webp"
  },
  {
    "id": "gem-amethyst",
    "label": "AMETHYST",
    "color": "#55237a",
    "rim": "#c88cff",
    "group": "Gemstone",
    "filename": "gem-amethyst.webp"
  },
  {
    "id": "gem-obsidian",
    "label": "OBSIDIAN",
    "color": "#14131c",
    "rim": "#686285",
    "group": "Gemstone",
    "filename": "gem-obsidian.webp"
  },
  {
    "id": "gem-jade",
    "label": "JADE",
    "color": "#256e57",
    "rim": "#82d9bc",
    "group": "Gemstone",
    "filename": "gem-jade.webp"
  },
  {
    "id": "gem-opal",
    "label": "OPAL",
    "color": "#526373",
    "rim": "#c9e2f2",
    "group": "Gemstone",
    "filename": "gem-opal.webp"
  },
  {
    "id": "gem-onyx",
    "label": "ONYX",
    "color": "#1c1c20",
    "rim": "#757582",
    "group": "Gemstone",
    "filename": "gem-onyx.webp"
  },
  {
    "id": "metal-gold",
    "label": "GOLD",
    "color": "#8f6b1e",
    "rim": "#f7d472",
    "group": "Material",
    "filename": "metal-gold.webp"
  },
  {
    "id": "metal-silver",
    "label": "SILVER",
    "color": "#666d78",
    "rim": "#d0d8e3",
    "group": "Material",
    "filename": "metal-silver.webp"
  },
  {
    "id": "metal-bronze",
    "label": "BRONZE",
    "color": "#704926",
    "rim": "#cfa06e",
    "group": "Material",
    "filename": "metal-bronze.webp"
  },
  {
    "id": "metal-copper",
    "label": "COPPER",
    "color": "#82452b",
    "rim": "#e09572",
    "group": "Material",
    "filename": "metal-copper.webp"
  },
  {
    "id": "metal-damascus",
    "label": "DAMASCUS",
    "color": "#3a404a",
    "rim": "#9ba5b5",
    "group": "Material",
    "filename": "metal-damascus.webp"
  },
  {
    "id": "metal-mithril",
    "label": "MITHRIL",
    "color": "#486882",
    "rim": "#b8e1ff",
    "group": "Material",
    "filename": "metal-mithril.webp"
  },
  {
    "id": "mat-leather",
    "label": "LEATHER",
    "color": "#4a2c1a",
    "rim": "#a67553",
    "group": "Material",
    "filename": "mat-leather.webp"
  },
  {
    "id": "mat-marble",
    "label": "KINTSUGI",
    "color": "#212026",
    "rim": "#e0b85c",
    "group": "Material",
    "filename": "mat-marble.webp"
  },
  {
    "id": "emotion-rage",
    "label": "RAGE",
    "color": "#8c1515",
    "rim": "#ff6347",
    "group": "Emotion",
    "filename": "emotion-rage.webp"
  },
  {
    "id": "emotion-serenity",
    "label": "SERENITY",
    "color": "#1d5e73",
    "rim": "#82d4ed",
    "group": "Emotion",
    "filename": "emotion-serenity.webp"
  },
  {
    "id": "emotion-sorrow",
    "label": "SORROW",
    "color": "#283c59",
    "rim": "#85a8d9",
    "group": "Emotion",
    "filename": "emotion-sorrow.webp"
  },
  {
    "id": "emotion-joy",
    "label": "JOY",
    "color": "#b06a1c",
    "rim": "#ffd97d",
    "group": "Emotion",
    "filename": "emotion-joy.webp"
  },
  {
    "id": "emotion-envy",
    "label": "ENVY",
    "color": "#2b6923",
    "rim": "#95e858",
    "group": "Emotion",
    "filename": "emotion-envy.webp"
  },
  {
    "id": "emotion-hope",
    "label": "HOPE",
    "color": "#7a4468",
    "rim": "#f5b5d8",
    "group": "Emotion",
    "filename": "emotion-hope.webp"
  },
  {
    "id": "solid-crimson",
    "label": "CRIMSON",
    "color": "#991f2b",
    "rim": "#e86b78",
    "group": "Solid",
    "filename": "solid-crimson.webp"
  },
  {
    "id": "solid-cobalt",
    "label": "COBALT",
    "color": "#214b99",
    "rim": "#75a3f5",
    "group": "Solid",
    "filename": "solid-cobalt.webp"
  },
  {
    "id": "solid-emerald",
    "label": "EMERALD",
    "color": "#1e7843",
    "rim": "#6fd698",
    "group": "Solid",
    "filename": "solid-emerald.webp"
  },
  {
    "id": "solid-amber",
    "label": "AMBER",
    "color": "#b07419",
    "rim": "#f5c469",
    "group": "Solid",
    "filename": "solid-amber.webp"
  },
  {
    "id": "solid-violet",
    "label": "VIOLET",
    "color": "#612c8c",
    "rim": "#b882e6",
    "group": "Solid",
    "filename": "solid-violet.webp"
  },
  {
    "id": "solid-rose",
    "label": "ROSE",
    "color": "#a8366c",
    "rim": "#f28abc",
    "group": "Solid",
    "filename": "solid-rose.webp"
  },
  {
    "id": "solid-teal",
    "label": "TEAL",
    "color": "#1a7075",
    "rim": "#6fd4db",
    "group": "Solid",
    "filename": "solid-teal.webp"
  },
  {
    "id": "solid-ivory",
    "label": "IVORY",
    "color": "#787060",
    "rim": "#d6ccb8",
    "group": "Solid",
    "filename": "solid-ivory.webp"
  },
  {
    "id": "solid-slate",
    "label": "SLATE",
    "color": "#444c59",
    "rim": "#9aa6ba",
    "group": "Solid",
    "filename": "solid-slate.webp"
  },
  {
    "id": "solid-obsidian",
    "label": "OBSIDIAN",
    "color": "#1b1b20",
    "rim": "#686878",
    "group": "Solid",
    "filename": "solid-obsidian.webp"
  }
].map((item) => ({
  ...item,
  texture: `${TEXTURE_BASE}/${item.filename}`,
}));
