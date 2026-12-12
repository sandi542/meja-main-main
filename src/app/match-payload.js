// Fungsi murni untuk catatan pertandingan (dipakai src/firebase/matches.js dan dites terpisah).
export function buildMatchId(roomCode, roundNumber, gameId) {
  return `${roomCode}_${roundNumber}_${gameId}`;
}

// `now` adalah nilai cap waktu server (serverTimestamp()) yang diberikan pemanggil.
export function buildMatchPayload({ room, game, now }) {
  const round = room.round;
  const result = round.result;
  const playerUids = Array.isArray(room.playerOrder) ? [...room.playerOrder] : [];
  const players = {};
  for (const uid of playerUids) {
    players[uid] = { name: room.players?.[uid]?.name || "Pemain" };
  }

  return {
    gameId: game.id,
    roomCode: room.code,
    playerUids,
    players,
    kind: game.kind === "coop" ? "coop" : "versus",
    winnerUids: Array.isArray(result.winnerUids) ? [...result.winnerUids] : [],
    draw: Boolean(result.draw),
    coopScore: result.coopScore || null,
    startedAt: round.startedAt || now,
    endedAt: now
  };
}
