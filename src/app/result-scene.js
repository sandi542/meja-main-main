// Logika murni adegan avatar hasil (docs/SPEC.md 6.7): jenis hasil, pilihan variasi,
// urutan pemain di panggung, dan tingkat kemeriahan kerja sama. Tanpa DOM/Firebase.

/** Jenis hasil untuk memilih adegan: "win", "draw", "coop", atau null jika tidak ada adegan. */
export function sceneOutcome(result, kind) {
  if (!result) return null;
  if (kind === "coop") return "coop";
  if (result.draw) return "draw";
  if (Array.isArray(result.winnerUids) && result.winnerUids.length > 0) return "win";
  return null;
}

// Variasi ditentukan nomor ronde agar semua pemain melihat adegan yang sama.
export function pickScene(scenes, outcome, roundNumber) {
  const candidates = (scenes || []).filter((s) => s.outcome === outcome);
  if (candidates.length === 0) return null;
  const n = Number.isInteger(roundNumber) && roundNumber > 0 ? roundNumber : 1;
  return candidates[(n - 1) % candidates.length];
}

/**
 * Urutan pemain di panggung beserta perannya. Pemenang di tengah; untuk dua pemain
 * pemenang di kiri sehingga adegan bisa bergerak ke arah yang kalah (di kanan).
 * Peran: "winner" | "loser" (menang), "draw" (seri), "coop" (kerja sama).
 */
export function arrangeActors({ playerOrder, players, outcome, winnerUids }) {
  const known = players || {};
  const order = (Array.isArray(playerOrder) && playerOrder.length ? playerOrder : Object.keys(known))
    .filter((uid, i, list) => known[uid] && list.indexOf(uid) === i);

  if (outcome !== "win") {
    const role = outcome === "coop" ? "coop" : "draw";
    return order.map((uid) => ({ uid, role }));
  }

  const winners = new Set(winnerUids || []);
  const winnerList = order.filter((uid) => winners.has(uid));
  const losers = order.filter((uid) => !winners.has(uid));
  const leftCount = Math.floor(losers.length / 2);
  const toActor = (role) => (uid) => ({ uid, role });
  return [
    ...losers.slice(0, leftCount).map(toActor("loser")),
    ...winnerList.map(toActor("winner")),
    ...losers.slice(leftCount).map(toActor("loser"))
  ];
}

/** Tingkat kemeriahan tarian kerja sama: 1 (sedikit cocok) sampai 3 (sangat cocok). */
export function coopLevel(coopScore) {
  const matched = Number(coopScore?.matched);
  const total = Number(coopScore?.total);
  if (!Number.isFinite(matched) || !Number.isFinite(total) || total <= 0) return 2;
  const ratio = matched / total;
  if (ratio >= 0.75) return 3;
  if (ratio >= 0.4) return 2;
  return 1;
}

/** Kunci pembeda adegan: adegan hanya dibuat ulang (dan animasinya diputar ulang) jika berubah. */
export function sceneKey({ roundNumber, result, kind, players }) {
  const avatars = Object.keys(players || {})
    .sort()
    .map((uid) => [uid, players[uid]?.name || "", players[uid]?.avatar || null]);
  return JSON.stringify([roundNumber ?? null, kind, result || null, avatars]);
}
