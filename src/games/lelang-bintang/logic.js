// Lelang Bintang (docs/SPEC.md 8.12): semua pemain menawar koin secara rahasia untuk kartu bintang.
// Penawar tertinggi tunggal mendapat bintangnya; penawar tertinggi yang seri kehilangan tawarannya.
import { createRng } from "../../app/rng.js";

export const START_COINS = 15;
export const PRIZES = [1, 2, 3, 4, 5];

export function createInitialState({ playerUids, seed }) {
  const zero = (n) => Object.fromEntries(playerUids.map((uid) => [uid, n]));
  return {
    playerUids: [...playerUids],
    prizes: createRng(seed).shuffle([...PRIZES]), // urutan kartu hadiah, terlihat semua pemain
    round: 0,
    phase: "bid", // bid -> reveal -> show -> bid … -> done
    ready: {},
    revealed: {}, // uid -> tawaran babak ini
    coins: zero(START_COINS),
    stars: zero(0),
    history: [] // { prize, bids: { uid: koin }, winner: uid | null }
  };
}

export function getTurn() {
  return null; // semua menawar bersamaan
}

export function createSecret(_settings, input) {
  return { bid: input?.bid ?? null, round: input?.round ?? 0 };
}

const isBid = (n) => Number.isInteger(n) && n >= 0;

export function validateAction(state, action, uid) {
  if (!state.playerUids.includes(uid)) return { ok: false, reason: "Kamu bukan pemain di ronde ini." };
  if (state.phase === "done") return { ok: false, reason: "Lelang sudah selesai." };

  if (action?.type === "commit") {
    if (state.phase !== "bid") return { ok: false, reason: "Tahap menawar sudah selesai." };
    if (state.ready[uid]) return { ok: false, reason: "Tawaranmu sudah terkunci." };
    return { ok: true };
  }
  if (action?.type === "reveal") {
    if (state.phase !== "reveal") return { ok: false, reason: "Belum waktunya membuka tawaran." };
    if (uid in state.revealed) return { ok: false, reason: "Tawaranmu sudah terbuka." };
    if (!isBid(action.bid)) return { ok: false, reason: "Tawaran tidak valid." };
    return { ok: true };
  }
  if (action?.type === "next") {
    if (state.phase !== "show") return { ok: false, reason: "Belum waktunya lanjut." };
    return { ok: true };
  }
  return { ok: false, reason: "Aksi tidak dikenali." };
}

/** Pemenang satu babak: penawar tertinggi tunggal dengan tawaran > 0, atau null. */
export function auctionWinner(bids) {
  const top = Math.max(...Object.values(bids));
  if (top <= 0) return null;
  const leaders = Object.keys(bids).filter((uid) => bids[uid] === top);
  return leaders.length === 1 ? leaders[0] : null;
}

export function applyAction(state, action, uid) {
  if (action.type === "commit") {
    const ready = { ...state.ready, [uid]: true };
    const all = state.playerUids.every((id) => ready[id]);
    return { ...state, ready, phase: all ? "reveal" : "bid" };
  }

  if (action.type === "reveal") {
    // Tawaran di atas sisa koin (klien diubah) dipotong ke sisa koin agar permainan tidak macet.
    const revealed = { ...state.revealed, [uid]: Math.min(action.bid, state.coins[uid]) };
    if (!state.playerUids.every((id) => id in revealed)) return { ...state, revealed };
    const winner = auctionWinner(revealed);
    const top = Math.max(...Object.values(revealed));
    const coins = { ...state.coins };
    const stars = { ...state.stars };
    for (const id of state.playerUids) {
      if (revealed[id] === top && top > 0) coins[id] -= revealed[id]; // pemenang membayar, yang seri hangus
    }
    const prize = state.prizes[state.round];
    if (winner) stars[winner] += prize;
    const history = [...state.history, { prize, bids: revealed, winner }];
    const last = state.round + 1 >= state.prizes.length;
    return { ...state, revealed, coins, stars, history, phase: last ? "done" : "show" };
  }

  if (action.type === "next") {
    return { ...state, round: state.round + 1, phase: "bid", ready: {}, revealed: {} };
  }
  return state;
}

export function respond(state, mySecret, myUid) {
  if (
    state.phase === "reveal" &&
    !(myUid in state.revealed) &&
    mySecret &&
    mySecret.round === state.round &&
    isBid(mySecret.bid)
  ) {
    return { type: "reveal", bid: mySecret.bid };
  }
  return null;
}

export function onTimeout(state) {
  return state;
}

// Urutan: bintang terbanyak, lalu sisa koin terbanyak. Pemain yang sama kuat menang bersama;
// seri hanya jika semua pemain sama kuat.
export function getResult(state) {
  if (state.phase !== "done") return null;
  const score = (uid) => state.stars[uid] * 1000 + state.coins[uid];
  const best = Math.max(...state.playerUids.map(score));
  const winners = state.playerUids.filter((uid) => score(uid) === best);
  if (winners.length === state.playerUids.length) return { winnerUids: [], draw: true };
  return { winnerUids: winners, draw: false };
}

export function turnLabel(state) {
  if (state.phase === "bid") return "Semua menawar diam-diam";
  if (state.phase === "reveal") return "Membuka tawaran…";
  return null;
}
