// Lawan komputer untuk Tebak Kapal (docs/SPEC.md 3.10).
// Murni tanpa DOM/Firebase, tidak pernah membaca susunan kapal pemain.
import { createRng } from "../../app/rng.js";
import { SIZE, FLEET, shipCells, randomFleet, createSecret, getTurn } from "./logic.js";

const CELLS = SIZE * SIZE;
const rowOf = (i) => Math.floor(i / SIZE);
const colOf = (i) => i % SIZE;

function orthoNeighbors(i) {
  const r = rowOf(i);
  const c = colOf(i);
  const out = [];
  if (r > 0) out.push((r - 1) * SIZE + c);
  if (r < SIZE - 1) out.push((r + 1) * SIZE + c);
  if (c > 0) out.push(r * SIZE + (c - 1));
  if (c < SIZE - 1) out.push(r * SIZE + (c + 1));
  return out;
}

function addNeighbors8(set, cell) {
  const r0 = rowOf(cell);
  const c0 = colOf(cell);
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r >= 0 && r < SIZE && c >= 0 && c < SIZE) {
        set.add(r * SIZE + c);
      }
    }
  }
}

function remainingShipLengths(sunkShips) {
  const remaining = [...FLEET];
  for (const ship of sunkShips) {
    const idx = remaining.indexOf(ship.length);
    if (idx !== -1) remaining.splice(idx, 1);
  }
  return remaining;
}

function pickTargetFromHits(activeHits, shotSet, forbidden, useForbidden, rng) {
  const isAllowed = (i) => !shotSet.has(i) && (!useForbidden || !forbidden.has(i));

  // Jika ada >= 2 kena yang segaris, perpanjang ujung garisnya dulu
  if (activeHits.length >= 2) {
    const sorted = [...activeHits].sort((a, b) => a - b);
    const sameRow = sorted.every((c) => rowOf(c) === rowOf(sorted[0]));
    const sameCol = sorted.every((c) => colOf(c) === colOf(sorted[0]));
    const ends = [];

    if (sameRow) {
      const r = rowOf(sorted[0]);
      const minC = colOf(sorted[0]);
      const maxC = colOf(sorted[sorted.length - 1]);
      if (minC > 0) ends.push(r * SIZE + (minC - 1));
      if (maxC < SIZE - 1) ends.push(r * SIZE + (maxC + 1));
    } else if (sameCol) {
      const c = colOf(sorted[0]);
      const minR = rowOf(sorted[0]);
      const maxR = rowOf(sorted[sorted.length - 1]);
      if (minR > 0) ends.push((minR - 1) * SIZE + c);
      if (maxR < SIZE - 1) ends.push((maxR + 1) * SIZE + c);
    }

    const validEnds = ends.filter(isAllowed);
    if (validEnds.length > 0) return rng.pick(validEnds);
  }

  const neighbors = new Set();
  for (const hit of activeHits) {
    for (const n of orthoNeighbors(hit)) {
      if (isAllowed(n)) neighbors.add(n);
    }
  }
  if (neighbors.size > 0) return rng.pick([...neighbors]);
  return null;
}

function pickBestProbabilityCell(shotSet, forbidden, sunkShips, rng) {
  const scores = Array(CELLS).fill(0);
  const lengths = remainingShipLengths(sunkShips);
  const blocked = new Set([...shotSet, ...forbidden]);

  for (const len of lengths) {
    for (let i = 0; i < CELLS; i += 1) {
      for (const horizontal of [true, false]) {
        const cells = shipCells(i, len, horizontal);
        if (!cells) continue;
        if (cells.some((c) => blocked.has(c))) continue;
        for (const c of cells) scores[c] += 1;
      }
    }
  }

  let best = 0;
  let candidates = [];
  for (let i = 0; i < CELLS; i += 1) {
    if (shotSet.has(i)) continue;
    if (scores[i] > best) {
      best = scores[i];
      candidates = [i];
    } else if (scores[i] === best) {
      candidates.push(i);
    }
  }

  if (candidates.length > 0 && best > 0) return rng.pick(candidates);
  return null;
}

export function getBotAction(state, botUid, { level = "mudah", seed = "bot" } = {}) {
  if (!state || state.phase === "done") return null;
  const rng = createRng(seed);

  if (state.phase === "setup") {
    if (state.ready?.[botUid]) return null;
    const ships = randomFleet(seed) || [
      [0, 1, 2],
      [12, 13],
      [24, 25]
    ];
    return {
      action: { type: "lock" },
      secret: createSecret({}, { ships })
    };
  }

  if (state.phase !== "play" || state.pending !== null || getTurn(state) !== botUid) {
    return null;
  }

  const myShots = state.shots?.[botUid] || [];
  const shotSet = new Set(myShots.map((s) => s.i));
  const sunkShips = myShots.filter((s) => s.r === "sunk" && Array.isArray(s.ship)).map((s) => s.ship);
  const sunkCells = new Set(sunkShips.flat());
  const forbidden = new Set();
  for (const c of sunkCells) addNeighbors8(forbidden, c);

  const activeHits = myShots
    .filter((s) => s.r === "hit" && !sunkCells.has(s.i))
    .map((s) => s.i);

  const isHard = level === "sulit";

  if (activeHits.length > 0) {
    const target = pickTargetFromHits(activeHits, shotSet, forbidden, isHard, rng);
    if (target !== null) return { action: { type: "shoot", index: target } };
  }

  if (isHard) {
    const best = pickBestProbabilityCell(shotSet, forbidden, sunkShips, rng);
    if (best !== null) return { action: { type: "shoot", index: best } };
  }

  const unshot = [];
  for (let i = 0; i < CELLS; i += 1) {
    if (!shotSet.has(i)) unshot.push(i);
  }
  if (unshot.length === 0) return null;
  return { action: { type: "shoot", index: rng.pick(unshot) } };
}
