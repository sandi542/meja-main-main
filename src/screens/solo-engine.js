// Mesin permainan Main sendiri (docs/SPEC.md 3.10): menjalankan modul game di perangkat ini,
// tanpa room. Menggantikan peran transaksi room: validateAction lalu applyAction, rahasia
// disimpan di memori, jawaban otomatis (respond) dan langkah komputer (getBotAction).
import { normalizeAvatar } from "../app/avatar.js";

export const BOT_UID = "komputer";
export const BOT_PLAYER = {
  name: "Komputer",
  avatar: normalizeAvatar(
    { color: "awan", face: "jahil", hat: null, eyes: "pixel", neck: null, cheek: null, back: null },
    BOT_UID
  )
};
const BOT_DELAY_MS = 700; // jeda "berpikir" agar langkah komputer terlihat

function makeSeed(uid) {
  return `solo-${uid}-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

export function createSoloEngine({ game, me, settings, onChange }) {
  const vsBot = game.solo?.mode === "bot" && typeof game.getBotAction === "function";
  let state = null;
  let roundNumber = 0;
  let seedBase = "";
  let botStep = 0;
  let botTimer = null;
  let mySecret = null;
  let botSecret = null;
  let stopped = false;

  function apply(action, uid) {
    if (!state || stopped) return { ok: false, reason: "Permainan sudah ditutup." };
    const check = game.validateAction(state, action, uid);
    if (!check.ok) return check;
    state = game.applyAction(state, action, uid);
    return { ok: true };
  }

  function botPlan() {
    return game.getBotAction(state, BOT_UID, {
      level: settings.level,
      seed: `${seedBase}-${botStep}`,
      secret: botSecret
    });
  }

  function scheduleBot() {
    if (!vsBot || botTimer || !botPlan()) return;
    botTimer = setTimeout(() => {
      botTimer = null;
      if (stopped || game.getResult(state)) return;
      // Dihitung ulang saat jalan: keadaan bisa berubah selama jeda (mis. pemain mengunci Suit).
      const plan = botPlan();
      botStep += 1;
      if (!plan) return;
      if (plan.secret) botSecret = plan.secret;
      if (apply(plan.action, BOT_UID).ok) changed();
    }, BOT_DELAY_MS);
  }

  // Jawaban otomatis pola rahasia (SPEC 9), untuk pemain dan komputer.
  function autoRespond() {
    if (!game.usesSecrets || typeof game.respond !== "function") return false;
    let any = false;
    for (const [uid, secret] of [[me, mySecret], [BOT_UID, botSecret]]) {
      if (!secret || game.getResult(state)) continue;
      const action = game.respond(state, secret, uid);
      if (action && apply(action, uid).ok) any = true;
    }
    return any;
  }

  function changed() {
    if (stopped) return;
    while (!game.getResult(state) && autoRespond()) {
      // ulangi sampai tidak ada jawaban otomatis lagi
    }
    onChange();
    if (!game.getResult(state)) scheduleBot();
  }

  function start() {
    clearTimeout(botTimer);
    botTimer = null;
    roundNumber += 1;
    seedBase = makeSeed(me);
    botStep = 0;
    mySecret = null;
    botSecret = null;
    // Lawan komputer: giliran pertama bergantian setiap ronde.
    const playerUids = vsBot ? (roundNumber % 2 === 1 ? [me, BOT_UID] : [BOT_UID, me]) : [me];
    state = game.createInitialState({ playerUids, settings, seed: seedBase });
    changed();
  }

  return {
    vsBot,
    start,
    get state() {
      return state;
    },
    get roundNumber() {
      return roundNumber;
    },
    get mySecret() {
      return mySecret;
    },
    async dispatch(action) {
      const res = apply(action, me);
      if (res.ok) changed();
      return res;
    },
    async saveSecret(data) {
      mySecret = { ...data, roundNumber };
    },
    stop() {
      stopped = true;
      clearTimeout(botTimer);
      botTimer = null;
    }
  };
}
