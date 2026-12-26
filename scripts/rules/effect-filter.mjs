import {
  MODULE_ID,
  TEXTURE_BASE,
  STATUS_PRESETS,
  STATUS_ALIASES,
  CATEGORY_PRESETS,
  ACTIVE_ITEM_TYPES,
  PASSIVE_ITEM_TYPES,
  ITEM_TYPE_TO_CATEGORY,
  SHORT_LABEL_OVERRIDES,
} from "../../data/presets.mjs";

/**
 * Normalize a status ID to a canonical STATUS_PRESETS key if known.
 */
export function normalizeStatusId(raw) {
  if (!raw) return null;
  const key = String(raw).trim().toLowerCase();
  if (STATUS_PRESETS[key]) return key;
  if (STATUS_ALIASES[key]) return STATUS_ALIASES[key];
  return null;
}

/**
 * Shorten and uppercase an effect name for clean curved-text ring display.
 */
export function formatRingLabel(rawName, statusId = null) {
  if (statusId && STATUS_PRESETS[statusId]?.label) {
    return STATUS_PRESETS[statusId].label;
  }
  const clean = String(rawName ?? "").trim();
  if (!clean) return "EFFECT";
  const lower = clean.toLowerCase();
  if (SHORT_LABEL_OVERRIDES[lower]) return SHORT_LABEL_OVERRIDES[lower];
  // Strip parenthetical mechanical annotations like "(+2)" or "[3r]" if long
  const stripped = clean.length > 18 ? clean.replace(/\s*\([^)]*\)\s*/g, " ").trim() : clean;
  return (stripped || clean).toUpperCase();
}

/**
 * Heuristic check for whether an ActiveEffect's changes are mostly negative (debuff).
 */
export function inferIsDebuff(effect) {
  const changes = Array.isArray(effect?.changes) ? effect.changes : [];
  let neg = 0;
  let pos = 0;
  for (const ch of changes) {
    const val = Number(ch?.value);
    if (!Number.isFinite(val) || val === 0) continue;
    if (val < 0) neg++;
    else pos++;
  }
  if (neg > pos) return true;
  const name = String(effect?.name ?? effect?.label ?? "").toLowerCase();
  if (/(bane|curse|hex|slow|weak|drain|bleed|burn|fear|poison|blind|stun|paral|chill|rot|sunder|debuff)/.test(name)) {
    return true;
  }
  return false;
}

/**
 * Determine whether an ActiveEffect should be rendered on a token's status ring.
 * Pure function suitable for both Foundry runtime and unit testing.
 */
export function shouldShowEffect(effect, context = {}) {
  if (!effect) return false;
  if (effect.disabled || effect.isSuppressed) return false;

  const {
    isGM = false,
    showEnemyEffects = true,
    isHostileOrNeutral = false,
    originItemType = null,
    customOverrides = {},
  } = context;

  const serFlags = effect.flags?.[MODULE_ID] ?? {};
  if (serFlags.hidden === true) return false;

  // Anti-spoiler: respect hidden / GM-only flags for non-GM viewers
  const isSecret = Boolean(
    effect.flags?.core?.hidden ||
    effect.flags?.["dfreds-convenient-effects"]?.isHidden ||
    serFlags.gmOnly
  );
  if (isSecret && !isGM) return false;

  // Check custom overrides hidden flag
  const statusIds = effect.statuses ? Array.from(effect.statuses) : [];
  const lowerName = String(effect.name ?? effect.label ?? "").trim().toLowerCase();
  for (const sid of statusIds) {
    const ov = customOverrides[String(sid).toLowerCase()];
    if (ov?.hidden === true) return false;
  }
  if (customOverrides[lowerName]?.hidden === true) return false;

  // Explicit opt-in flag always shows (unless hidden above)
  if (serFlags.forceShow === true) return true;

  // Hostile token visibility check for non-GMs (conditions still show; non-status enemy effects respect setting)
  const hasStatuses = statusIds.length > 0;
  if (!isGM && isHostileOrNeutral && !showEnemyEffects && !hasStatuses) {
    return false;
  }

  // INCLUDE criteria
  if (hasStatuses) return true;
  if (effect.isTemporary) return true;
  if (effect.flags?.["sw25-ce"]?.spellEffect) return true;
  if (effect.flags?.sw25?.sourceId) return true;

  const itemType = originItemType ? String(originItemType).toLowerCase() : null;
  if (itemType && ACTIVE_ITEM_TYPES.has(itemType)) return true;

  // EXCLUDE permanent transfer:true passive gear/racial/skill bonuses by default
  if (effect.transfer === true) {
    if (!itemType || PASSIVE_ITEM_TYPES.has(itemType)) return false;
  }

  // Non-transfer standalone actor effects (manually toggled combat effects on actor)
  return !effect.transfer;
}

/**
 * Convert a visible ActiveEffect into a normalized RingEntry descriptor.
 */
export function buildRingEntry(effect, context = {}) {
  const { originItemType = null, customOverrides = {}, textureBase = TEXTURE_BASE } = context;
  const serFlags = effect.flags?.[MODULE_ID] ?? {};
  const statusIds = effect.statuses ? Array.from(effect.statuses) : [];

  let canonicalStatus = null;
  for (const sid of statusIds) {
    const norm = normalizeStatusId(sid);
    if (norm) {
      canonicalStatus = norm;
      break;
    }
  }

  const rawName = effect.name ?? effect.label ?? canonicalStatus ?? "Effect";
  const lowerName = String(rawName).trim().toLowerCase();

  let preset = null;
  let categoryKey = null;

  if (canonicalStatus) {
    preset = STATUS_PRESETS[canonicalStatus];
    categoryKey = canonicalStatus;
  } else {
    const itemType = originItemType ? String(originItemType).toLowerCase() : null;
    if (itemType && ITEM_TYPE_TO_CATEGORY[itemType]) {
      categoryKey = ITEM_TYPE_TO_CATEGORY[itemType];
    } else if (itemType === "spell" || effect.flags?.["sw25-ce"]?.spellEffect) {
      categoryKey = inferIsDebuff(effect) ? "spell-debuff" : "spell-buff";
    } else {
      categoryKey = inferIsDebuff(effect) ? "generic-debuff" : "generic-buff";
    }
    preset = CATEGORY_PRESETS[categoryKey] ?? CATEGORY_PRESETS["generic-buff"];
  }

  // Merge user/GM overrides: module setting overrides -> per-effect flags
  const settingOverride =
    (canonicalStatus && customOverrides[canonicalStatus]) ||
    customOverrides[lowerName] ||
    {};

  const label = (
    serFlags.label ||
    settingOverride.label ||
    formatRingLabel(rawName, canonicalStatus)
  ).toUpperCase();

  const color = serFlags.color || settingOverride.color || preset.color || "#2f7d4b";
  const textureFile = serFlags.texture || settingOverride.texture || (preset.texture ? `${textureBase}/${preset.texture}` : null);
  const priority = Number.isFinite(serFlags.priority) ? serFlags.priority : (preset.priority ?? 5);
  const anim = serFlags.anim || settingOverride.anim || preset.anim || "static";

  // Duration hint for sorting buffs/debuffs (shortest remaining first)
  const remaining = Number(effect.duration?.remaining);
  const sortDuration = Number.isFinite(remaining) ? remaining : Number.POSITIVE_INFINITY;

  return {
    id: effect.id ?? `${categoryKey}:${label}`,
    statusId: canonicalStatus,
    category: categoryKey,
    label,
    color,
    texture: textureFile,
    priority,
    anim,
    sortDuration,
  };
}

/**
 * Collect, filter, deduplicate, and priority-sort all ring entries for an actor/token.
 */
export function collectRingEntries(effects = [], context = {}) {
  const entries = [];
  const seenLabels = new Set();

  for (const eff of effects) {
    const itemType = typeof context.resolveOriginItemType === "function"
      ? context.resolveOriginItemType(eff)
      : (eff._originItemType ?? null);
    const effCtx = { ...context, originItemType: itemType };
    if (!shouldShowEffect(eff, effCtx)) continue;
    const entry = buildRingEntry(eff, effCtx);
    const dedupeKey = `${entry.statusId ?? entry.category}:${entry.label}`;
    if (seenLabels.has(dedupeKey)) continue;
    seenLabels.add(dedupeKey);
    entries.push(entry);
  }

  entries.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.sortDuration !== b.sortDuration) return a.sortDuration - b.sortDuration;
    return a.label.localeCompare(b.label);
  });

  return entries;
}

/**
 * Compute how many simultaneous arcs an entry can comfortably fit in without text cramping.
 * - <= 14 chars -> fits in 3-arc (120°)
 * - 15..22 chars -> needs at most 2-arc (180°)
 * - > 22 chars -> needs full 1-arc (360°)
 */
export function maxArcsForLabel(label) {
  const len = String(label ?? "").trim().length;
  if (len <= 14) return 3;
  if (len <= 22) return 2;
  return 1;
}

/**
 * Pack sorted RingEntries into display pages (each page has 1..maxArcs entries).
 * Respects:
 * - deadFullRing: gives `dead` its own full 360° page first
 * - Long labels: automatically widens arc (180° or 360°) so curved text stays readable
 * - Max arcs cap (1, 2, or 3)
 */
export function packRingPages(entries = [], options = {}) {
  const maxArcs = Math.max(1, Math.min(3, Number(options.maxArcs ?? 3)));
  const deadFullRing = options.deadFullRing !== false;

  const pages = [];
  const remaining = [...entries];

  // If dead is present and deadFullRing is enabled, give it its own full 360° ring page first
  if (deadFullRing) {
    const deadIdx = remaining.findIndex((e) => e.statusId === "dead");
    if (deadIdx !== -1) {
      const [deadEntry] = remaining.splice(deadIdx, 1);
      pages.push([deadEntry]);
    }
  }

  let currentPage = [];
  let currentCap = maxArcs;

  for (const entry of remaining) {
    const entryCap = Math.min(maxArcs, maxArcsForLabel(entry.label));

    // Would adding this entry fit within the tightest arc cap of the current page?
    const nextCap = Math.min(currentCap, entryCap);
    if (currentPage.length > 0 && currentPage.length + 1 > nextCap) {
      pages.push(currentPage);
      currentPage = [entry];
      currentCap = entryCap;
    } else {
      currentPage.push(entry);
      currentCap = nextCap;
    }

    if (currentPage.length >= currentCap) {
      pages.push(currentPage);
      currentPage = [];
      currentCap = maxArcs;
    }
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}
