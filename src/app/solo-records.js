// Logika murni mode Main sendiri (docs/SPEC.md 3.10): pengaturan, kunci rekor per varian,
// penggabungan hasil, dan daftar rekor untuk Riwayat. Dua jenis:
// - mode "record" (bawaan): kejar skor tersedikit (makin kecil makin baik);
// - mode "bot": lawan komputer, dicatat menang/kalah/seri.

// Batas jumlah rekor di profil; aturan Firestore memakai angka yang sama.
export const MAX_SOLO_RECORDS = 50;

export function isBotMode(game) {
  return game?.solo?.mode === "bot";
}

function defaultsOf(game) {
  const result = {};
  for (const item of game.settings || []) result[item.key] = item.default;
  return result;
}

// Kunci pengaturan yang membedakan rekor, termasuk tingkat komputer.
function variantKeys(game) {
  const keys = [...(game.solo?.settings || [])];
  if (Array.isArray(game.solo?.levels) && game.solo.levels.length > 0) keys.push("level");
  return keys;
}

// Pilihan untuk satu kunci: dari pengaturan game, atau dari solo.levels untuk "level".
function optionsFor(game, key) {
  if (key === "level") return game.solo?.levels || [];
  return (game.settings || []).find((s) => s.key === key)?.options || [];
}

const optionValue = (opt) => String(opt && typeof opt === "object" ? opt.value : opt);

/**
 * Pengaturan untuk main sendiri: hanya pengaturan yang disebut `game.solo.settings` (dan
 * tingkat komputer) yang boleh dipilih; sisanya memakai bawaan, dan batas waktu giliran mati.
 */
export function soloSettings(game, chosen = {}) {
  const settings = defaultsOf(game);
  for (const key of game.solo?.settings || []) {
    if (chosen && chosen[key] !== undefined) settings[key] = chosen[key];
  }
  const levels = game.solo?.levels || [];
  if (levels.length > 0) {
    const wanted = levels.find((l) => l.value === chosen?.level);
    settings.level = (wanted || levels[0]).value;
  }
  if ("turnSeconds" in settings) settings.turnSeconds = 0;
  return settings;
}

/** Varian, misalnya "4x4", "10", atau "sulit". Rekor dipisah per varian. */
export function soloVariant(game, settings) {
  const parts = variantKeys(game).map((key) => String(settings?.[key] ?? ""));
  return parts.join("-") || "bawaan";
}

export function soloRecordKey(gameId, variant) {
  return `${gameId}:${variant}`;
}

/** Label varian dari pilihan pengaturan, misalnya "4×4 (8 pasang)" atau "Sulit". */
export function variantLabel(game, variant) {
  const values = String(variant).split("-");
  return variantKeys(game)
    .map((key, i) => {
      const option = optionsFor(game, key).find((opt) => optionValue(opt) === values[i]);
      if (option && typeof option === "object" && option.label) return option.label;
      return values[i] ?? "";
    })
    .join(", ");
}

/** Gabungkan skor baru dengan rekor lama (atau undefined jika belum pernah main). */
export function mergeSoloRecord(previous, score) {
  const prevBest = Number.isInteger(previous?.best) ? previous.best : null;
  const plays = (Number.isInteger(previous?.plays) ? previous.plays : 0) + 1;
  const isNewBest = prevBest === null || score < prevBest;
  return {
    best: isNewBest ? score : prevBest,
    plays,
    isNewBest,
    previousBest: prevBest
  };
}

/** Gabungkan hasil lawan komputer ("win" | "lose" | "draw") dengan catatan lama. */
export function mergeBotRecord(previous, outcome) {
  const count = (key) => (Number.isInteger(previous?.[key]) ? previous[key] : 0);
  return {
    wins: count("wins") + (outcome === "win" ? 1 : 0),
    losses: count("losses") + (outcome === "lose" ? 1 : 0),
    draws: count("draws") + (outcome === "draw" ? 1 : 0),
    plays: count("plays") + 1
  };
}

/** Hasil satu ronde lawan komputer dari sudut pandang pemain. */
export function botOutcome(result, me) {
  if (!result) return null;
  if (result.draw) return "draw";
  return (result.winnerUids || []).includes(me) ? "win" : "lose";
}

/** Isi rekor baru yang disimpan beserta keterangan untuk layar hasil. */
export function buildSoloEntry({ gameId, variant, bot = false, previous, score, outcome }) {
  if (bot) {
    const merged = mergeBotRecord(previous, outcome);
    return { entry: { gameId, variant, mode: "bot", ...merged }, info: merged };
  }
  const merged = mergeSoloRecord(previous, score);
  return { entry: { gameId, variant, best: merged.best, plays: merged.plays }, info: merged };
}

export function formatSoloScore(game, score) {
  return `${score} ${game.solo?.unit || "poin"}`;
}

export function formatBotTally({ wins = 0, losses = 0, draws = 0 } = {}) {
  return `${wins} menang, ${losses} kalah, ${draws} seri`;
}

/**
 * Daftar rekor untuk ditampilkan, urut sesuai registry game lalu urutan pilihan pengaturan.
 * Rekor milik game yang sudah tidak ada atau berganti jenis mode diabaikan.
 */
export function listSoloRecords(records, games) {
  const list = [];
  games.forEach((game, gameIndex) => {
    if (!game.solo) return;
    const bot = isBotMode(game);
    const firstKey = variantKeys(game)[0];
    for (const entry of Object.values(records || {})) {
      if (!entry || entry.gameId !== game.id) continue;
      if (bot ? entry.mode !== "bot" : entry.mode === "bot" || !Number.isInteger(entry.best)) continue;
      const optionIndex = firstKey
        ? optionsFor(game, firstKey).findIndex((opt) => optionValue(opt) === String(entry.variant).split("-")[0])
        : 0;
      const item = {
        game,
        bot,
        variant: entry.variant,
        label: variantLabel(game, entry.variant),
        plays: Number.isInteger(entry.plays) ? entry.plays : 1,
        order: gameIndex * 1000 + (optionIndex < 0 ? 999 : optionIndex)
      };
      if (bot) {
        item.wins = entry.wins || 0;
        item.losses = entry.losses || 0;
        item.draws = entry.draws || 0;
      } else {
        item.best = entry.best;
      }
      list.push(item);
    }
  });
  return list.sort((a, b) => a.order - b.order);
}
