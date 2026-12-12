// Fungsi murni perhitungan statistik riwayat pertandingan (tanpa DOM, tanpa Firebase).

export function getMatchOutcome(match, me) {
  if (match.kind === "coop") return "coop";
  if (match.draw) return "draw";
  if (Array.isArray(match.winnerUids) && match.winnerUids.includes(me)) return "win";
  return "loss";
}

export function formatMatchResult(match, me) {
  if (match.kind === "coop") {
    const matched = match.coopScore?.matched ?? 0;
    const total = match.coopScore?.total ?? 0;
    return `Cocok ${matched} dari ${total}`;
  }
  const outcome = getMatchOutcome(match, me);
  if (outcome === "win") return "Menang";
  if (outcome === "draw") return "Seri";
  return "Kalah";
}

export function computeSummary(matches, me) {
  let wins = 0;
  let losses = 0;
  let draws = 0;
  let coopSessions = 0;

  for (const m of matches) {
    const outcome = getMatchOutcome(m, me);
    if (outcome === "coop") {
      coopSessions += 1;
    } else if (outcome === "win") {
      wins += 1;
    } else if (outcome === "draw") {
      draws += 1;
    } else {
      losses += 1;
    }
  }

  const competitiveTotal = wins + losses + draws;
  const winRate = competitiveTotal > 0 ? Math.round((wins / competitiveTotal) * 100) : 0;

  return {
    wins,
    losses,
    draws,
    competitiveTotal,
    coopSessions,
    winRate
  };
}

export function computePerGame(matches, me) {
  const map = new Map();

  for (const m of matches) {
    const id = m.gameId || "unknown";
    if (!map.has(id)) {
      map.set(id, {
        gameId: id,
        wins: 0,
        losses: 0,
        draws: 0,
        coopSessions: 0,
        total: 0
      });
    }
    const row = map.get(id);
    row.total += 1;
    const outcome = getMatchOutcome(m, me);
    if (outcome === "coop") row.coopSessions += 1;
    else if (outcome === "win") row.wins += 1;
    else if (outcome === "draw") row.draws += 1;
    else row.losses += 1;
  }

  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

export function computeHeadToHead(matches, me) {
  const map = new Map();

  for (const m of matches) {
    if (m.kind === "coop") continue;
    const outcome = getMatchOutcome(m, me);
    const opponents = (m.playerUids || []).filter((uid) => uid !== me);

    for (const oppUid of opponents) {
      if (!map.has(oppUid)) {
        map.set(oppUid, {
          uid: oppUid,
          name: m.players?.[oppUid]?.name || "Lawan",
          wins: 0,
          losses: 0,
          draws: 0,
          total: 0
        });
      }
      const rec = map.get(oppUid);
      // Simpan nama terbaru dari pertandingan pertama (list sudah terurut terbaru dulu)
      if (!rec.name && m.players?.[oppUid]?.name) {
        rec.name = m.players[oppUid].name;
      }
      rec.total += 1;
      if (outcome === "win") rec.wins += 1;
      else if (outcome === "draw") rec.draws += 1;
      else rec.losses += 1;
    }
  }

  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}
