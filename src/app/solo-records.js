// Logika murni mode Main sendiri (docs/SPEC.md 3.10): pengaturan, kunci rekor per varian,
// penggabungan skor, dan daftar rekor untuk Riwayat. Skor makin kecil makin baik.

// Batas jumlah rekor di profil; aturan Firestore memakai angka yang sama.
export const MAX_SOLO_RECORDS = 50;

function defaultsOf(game) {
  const result = {};
  for (const item of game.settings || []) result[item.key] = item.default;
  return result;
}

/**
 * Pengaturan untuk main sendiri: hanya pengaturan yang disebut `game.solo.settings` yang
 * boleh dipilih; sisanya memakai bawaan, dan batas waktu giliran selalu mati.
 */
export function soloSettings(game, chosen = {}) {
  const settings = defaultsOf(game);
  for (const key of game.solo?.settings || []) {
    if (chosen && chosen[key] !== undefined) settings[key] = chosen[key];
  }
  if ("turnSeconds" in settings) settings.turnSeconds = 0;
  return settings;
}

/** Varian papan, misalnya "4x4" atau "10". Rekor dipisah per varian. */
export function soloVariant(game, settings) {
  const parts = (game.solo?.settings || []).map((key) => String(settings?.[key] ?? ""));
  return parts.join("-") || "bawaan";
}

export function soloRecordKey(gameId, variant) {
  return `${gameId}:${variant}`;
}

/** Label varian dari pilihan pengaturan game, misalnya "4×4 (8 pasang)". */
export function variantLabel(game, variant) {
  const keys = game.solo?.settings || [];
  const values = String(variant).split("-");
  if (keys.length === 0) return "";
  return keys
    .map((key, i) => {
      const setting = (game.settings || []).find((s) => s.key === key);
      const option = (setting?.options || []).find((opt) =>
        String(opt && typeof opt === "object" ? opt.value : opt) === values[i]
      );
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

export function formatSoloScore(game, score) {
  return `${score} ${game.solo?.unit || "poin"}`;
}

/**
 * Daftar rekor untuk ditampilkan, urut sesuai registry game lalu urutan pilihan pengaturan.
 * Rekor milik game yang sudah tidak ada atau tidak lagi punya mode sendiri diabaikan.
 */
export function listSoloRecords(records, games) {
  const list = [];
  games.forEach((game, gameIndex) => {
    if (!game.solo) return;
    for (const entry of Object.values(records || {})) {
      if (!entry || entry.gameId !== game.id || !Number.isInteger(entry.best)) continue;
      const setting = (game.settings || []).find((s) => s.key === game.solo.settings?.[0]);
      const optionIndex = (setting?.options || []).findIndex(
        (opt) => String(opt && typeof opt === "object" ? opt.value : opt) === String(entry.variant).split("-")[0]
      );
      list.push({
        game,
        variant: entry.variant,
        label: variantLabel(game, entry.variant),
        best: entry.best,
        plays: Number.isInteger(entry.plays) ? entry.plays : 1,
        order: gameIndex * 1000 + (optionIndex < 0 ? 999 : optionIndex)
      });
    }
  });
  return list.sort((a, b) => a.order - b.order);
}
