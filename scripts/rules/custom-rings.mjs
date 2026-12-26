/**
 * Pure data helpers for user-saved custom rings and token-applied custom rings.
 */

export function normalizeCustomRing(input = {}, userId = "unknown") {
  const label = String(input.label ?? "").trim().toUpperCase() || "CUSTOM";
  const color = /^#[0-9a-fA-F]{3,6}$/.test(String(input.color ?? "").trim())
    ? String(input.color).trim()
    : "#2a7f9e";
  const texture = input.texture ? String(input.texture).trim() : null;
  const anim = String(input.anim ?? "static").trim() || "static";
  const id = String(input.id ?? "").trim() || `ring_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    label,
    color,
    texture,
    anim,
    createdBy: String(input.createdBy ?? userId),
  };
}

export function upsertSavedRing(savedList = [], ring) {
  const list = Array.isArray(savedList) ? savedList.map((r) => ({ ...r })) : [];
  const idx = list.findIndex((r) => r.id === ring.id);
  if (idx >= 0) {
    list[idx] = { ...ring };
  } else {
    list.push({ ...ring });
  }
  return list;
}

export function removeSavedRing(savedList = [], ringId) {
  const list = Array.isArray(savedList) ? savedList : [];
  return list.filter((r) => r.id !== ringId);
}

export function applyRingToTokenList(appliedList = [], ring) {
  const list = Array.isArray(appliedList) ? appliedList.map((r) => ({ ...r })) : [];
  // Replace existing ring with same id OR same uppercase label so we don't duplicate
  const idx = list.findIndex((r) => r.id === ring.id || r.label === ring.label);
  if (idx >= 0) {
    list[idx] = { ...ring };
  } else {
    list.push({ ...ring });
  }
  return list;
}

export function removeRingFromTokenList(appliedList = [], ringIdOrLabel) {
  const list = Array.isArray(appliedList) ? appliedList : [];
  return list.filter((r) => r.id !== ringIdOrLabel && r.label !== ringIdOrLabel);
}

export function customRingToEntry(ring) {
  return {
    id: `custom:${ring.id}`,
    statusId: null,
    category: "custom",
    label: String(ring.label ?? "CUSTOM").toUpperCase(),
    color: ring.color || "#2a7f9e",
    texture: ring.texture || null,
    priority: 5,
    anim: ring.anim || "static",
    sortDuration: Number.POSITIVE_INFINITY,
    isCustom: true,
    customRingId: ring.id,
  };
}
