import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeStatusId,
  formatRingLabel,
  shouldShowEffect,
  collectRingEntries,
  packRingPages,
} from "../scripts/rules/effect-filter.mjs";

test("normalizeStatusId maps canonical IDs and cross-system aliases", () => {
  assert.equal(normalizeStatusId("dead"), "dead");
  assert.equal(normalizeStatusId("defeated"), "dead");
  assert.equal(normalizeStatusId("stunned"), "stun");
  assert.equal(normalizeStatusId("frightened"), "fear");
  assert.equal(normalizeStatusId("unknown_foo"), null);
});

test("formatRingLabel shortens long sw25-ce labels cleanly", () => {
  assert.equal(formatRingLabel("Charmed / Dominated"), "CHARMED");
  assert.equal(formatRingLabel("Hungry / Sleep-deprived"), "HUNGRY");
  assert.equal(formatRingLabel("Morale (+1 Accuracy)"), "MORALE");
  assert.equal(formatRingLabel("Anything", "poison"), "POISONED");
});

test("shouldShowEffect excludes disabled, suppressed, hidden, and passive gear bonuses", () => {
  assert.equal(shouldShowEffect({ disabled: true, statuses: new Set(["poison"]) }), false);
  assert.equal(shouldShowEffect({ isSuppressed: true, statuses: new Set(["poison"]) }), false);
  assert.equal(
    shouldShowEffect({ flags: { "status-effects-rings": { hidden: true } }, statuses: new Set(["poison"]) }),
    false
  );
  // GM-only effect hidden from players, visible to GM
  const secretEff = { flags: { core: { hidden: true } }, isTemporary: true, name: "Hidden Trap" };
  assert.equal(shouldShowEffect(secretEff, { isGM: false }), false);
  assert.equal(shouldShowEffect(secretEff, { isGM: true }), true);

  // Permanent passive weapon bonus skipped
  assert.equal(
    shouldShowEffect({ transfer: true, isTemporary: false, name: "Magic Sword +1" }, { originItemType: "weapon" }),
    false
  );

  // Active spellsong / spell / temporary buff included
  assert.equal(
    shouldShowEffect({ transfer: true, isTemporary: false, name: "Morale" }, { originItemType: "magicalsong" }),
    true
  );
  assert.equal(
    shouldShowEffect({ transfer: false, isTemporary: false, flags: { "sw25-ce": { spellEffect: true } }, name: "Fanaticism" }),
    true
  );
});

test("collectRingEntries classifies SW2.5 effects and sorts by priority", () => {
  const effects = [
    { id: "e1", name: "Morale", isTemporary: true, _originItemType: "magicalsong" },
    { id: "e2", name: "Poisoned", statuses: new Set(["poison"]) },
    { id: "e3", name: "Stunned", statuses: new Set(["stun"]) },
    { id: "e4", name: "Cat's Eyes", isTemporary: true, _originItemType: "enhancearts" },
    { id: "e5", name: "Dead", statuses: new Set(["dead"]) },
  ];

  const entries = collectRingEntries(effects, { isGM: true });
  assert.deepEqual(
    entries.map((e) => e.label),
    ["DEAD", "STUNNED", "POISONED", "CAT'S EYES", "MORALE"]
  );
  assert.equal(entries[0].color, "#16161a");
  assert.match(entries[0].texture, /dead\.webp$/);
  assert.equal(entries[3].category, "technique");
  assert.equal(entries[4].category, "spellsong");
});

test("packRingPages packs up to 3 arcs, gives Dead a full ring, and widens long labels", () => {
  const entries = [
    { statusId: "dead", label: "DEAD" },
    { statusId: "poison", label: "POISONED" },
    { statusId: "prone", label: "PRONE" },
    { statusId: "blinded", label: "BLINDED" },
    { statusId: null, label: "PROTECTION FROM ELEMENTS" }, // 24 chars -> needs full 360°
    { statusId: null, label: "MORALE" },
  ];

  const pages = packRingPages(entries, { maxArcs: 3, deadFullRing: true });
  assert.deepEqual(
    pages.map((p) => p.map((e) => e.label)),
    [
      ["DEAD"],
      ["POISONED", "PRONE", "BLINDED"],
      ["PROTECTION FROM ELEMENTS"],
      ["MORALE"],
    ]
  );
});

test("packRingPages promotes 15-22 char labels to 2-arc half-rings instead of cramming into thirds", () => {
  const entries = [
    { statusId: null, label: "MORALE" },
    { statusId: null, label: "RESISTANCE SHIELD" }, // 17 chars -> max 2 arcs
    { statusId: null, label: "HASTE" },
  ];

  const pages = packRingPages(entries, { maxArcs: 3, deadFullRing: true });
  assert.deepEqual(
    pages.map((p) => p.map((e) => e.label)),
    [
      ["MORALE", "RESISTANCE SHIELD"],
      ["HASTE"],
    ]
  );
});
