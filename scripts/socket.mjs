import { MODULE_ID } from "../data/presets.mjs";
import {
  normalizeCustomRing,
  applyRingToTokenList,
  removeRingFromTokenList,
} from "./rules/custom-rings.mjs";

const SOCKET_CHANNEL = `module.${MODULE_ID}`;

/**
 * Register GM socket listener so players can apply/remove custom rings on
 * unowned/enemy tokens when `allowPlayerCustomRings` is enabled.
 */
export function registerSocketHandlers() {
  game.socket.on(SOCKET_CHANNEL, async (payload) => {
    if (!payload || typeof payload !== "object") return;
    // Only the active GM executes privileged token document writes
    const activeGM = game.users.activeGM ?? game.users.find((u) => u.isGM && u.active);
    if (!game.user.isGM || activeGM?.id !== game.user.id) return;

    if (!game.settings.get(MODULE_ID, "allowPlayerCustomRings")) return;

    const scene = game.scenes.get(payload.sceneId);
    const tokenDoc = scene?.tokens?.get(payload.tokenId);
    if (!tokenDoc) return;

    const current = tokenDoc.getFlag(MODULE_ID, "appliedRings") ?? [];

    if (payload.action === "applyRing" && payload.ring) {
      const normalized = normalizeCustomRing(payload.ring, payload.userId);
      const next = applyRingToTokenList(current, normalized);
      await tokenDoc.setFlag(MODULE_ID, "appliedRings", next);
    } else if (payload.action === "removeRing" && payload.ringId) {
      const next = removeRingFromTokenList(current, payload.ringId);
      await tokenDoc.setFlag(MODULE_ID, "appliedRings", next);
    }
  });
}

/**
 * Apply a custom ring to a token (works for both owned ally tokens AND unowned enemy tokens).
 */
export async function applyCustomRingToToken(token, ring) {
  if (!token?.document) return false;
  const normalized = normalizeCustomRing(ring, game.user.id);

  if (game.user.isGM || token.isOwner) {
    const current = token.document.getFlag(MODULE_ID, "appliedRings") ?? [];
    const next = applyRingToTokenList(current, normalized);
    await token.document.setFlag(MODULE_ID, "appliedRings", next);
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
 * Remove a custom ring from a token (works for both owned ally tokens AND unowned enemy tokens).
 */
export async function removeCustomRingFromToken(token, ringIdOrLabel) {
  if (!token?.document) return false;

  if (game.user.isGM || token.isOwner) {
    const current = token.document.getFlag(MODULE_ID, "appliedRings") ?? [];
    const next = removeRingFromTokenList(current, ringIdOrLabel);
    await token.document.setFlag(MODULE_ID, "appliedRings", next);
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
    ringId: ringIdOrLabel,
    userId: game.user.id,
  });
  return true;
}
