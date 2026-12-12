// Fungsi murni: membandingkan dua keadaan room dan menghasilkan pesan kehadiran.
// Tidak memakai DOM atau Firebase supaya mudah dites (lihat docs/SPEC.md 6.5).
const EVICT_MS = 120_000;

function nameOf(room, uid) {
  return room?.players?.[uid]?.name || "Pemain";
}

function ongoing(room) {
  return Boolean(room && room.status === "playing" && room.round && !room.round.result);
}

// nowMs dan lastSeenMs diberikan dari luar (jam server) agar fungsi tetap murni.
export function diffRoomPresence(prev, next, myUid, { nowMs = 0, lastSeenMs = () => 0 } = {}) {
  if (!prev || !next) return [];
  const prevOrder = prev.playerOrder || [];
  const nextOrder = next.playerOrder || [];
  const messages = [];

  for (const uid of nextOrder) {
    if (uid !== myUid && !prevOrder.includes(uid)) {
      messages.push(`${nameOf(next, uid)} bergabung ke room.`);
    }
  }

  let removed = false;
  for (const uid of prevOrder) {
    if (uid === myUid || nextOrder.includes(uid)) continue;
    removed = true;
    const seen = lastSeenMs(prev, uid);
    const evicted = seen > 0 && nowMs - seen >= EVICT_MS;
    messages.push(
      evicted
        ? `${nameOf(prev, uid)} dikeluarkan karena terlalu lama terputus.`
        : `${nameOf(prev, uid)} keluar dari room.`
    );
  }

  if (removed && ongoing(prev) && !ongoing(next)) messages.push("Ronde dibatalkan.");
  return messages;
}

// Perubahan daftar pemain yang sedang terputus ({ uid, name }), dibandingkan lewat uid
// agar dua pemain bernama sama tidak tertukar.
export function diffDisconnected(prev, next) {
  const prevIds = new Set(prev.map((p) => p.uid));
  const nextIds = new Set(next.map((p) => p.uid));
  const messages = [];
  for (const p of next) {
    if (!prevIds.has(p.uid)) messages.push(`${p.name} terputus. Menunggu tersambung kembali…`);
  }
  for (const p of prev) {
    if (!nextIds.has(p.uid)) messages.push(`${p.name} tersambung kembali.`);
  }
  return messages;
}
