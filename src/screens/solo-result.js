// Teks kotak hasil dan baris catatan di layar Main sendiri (docs/SPEC.md 3.10).
import { formatSoloScore, formatBotTally, botOutcome } from "../app/solo-records.js";

const HEADLINES = { win: "Kamu menang! 🎉", lose: "Komputer menang! 🤖", draw: "Seri! 🤝" };

/** Baris catatan di atas papan. */
export function recordLineText(game, record, vsBot) {
  if (vsBot) {
    return record?.mode === "bot"
      ? `Lawan komputer: ${formatBotTally(record)}`
      : "Belum pernah melawan komputer. Ayo coba!";
  }
  return Number.isInteger(record?.best)
    ? `Rekormu: ${formatSoloScore(game, record.best)} • ${record.plays || 1}× main`
    : "Belum ada rekor. Ayo cetak rekor pertamamu!";
}

/** Teks banner di atas papan selama bermain. */
export function bannerText({ game, state, result, me, players, vsBot, isMyTurn, tally }) {
  if (vsBot) {
    const session = `Kamu ${tally.win} – ${tally.lose} Komputer`;
    if (result) return { text: `Selesai • ${session}`, mine: false };
    if (isMyTurn) return { text: `Giliranmu! • ${session}`, mine: true };
    if (game.getTurn(state) === null) {
      // Sama seperti room: tahap persiapan (susun kapal, kunci angka/kata) punya teks sendiri.
      const label = game.turnLabel?.(state, me, players) || "Pilih bersamaan dengan komputer";
      return { text: `${label} • ${session}`, mine: true };
    }
    return { text: `Komputer berpikir… • ${session}`, mine: false };
  }
  const score = formatSoloScore(game, game.getSoloScore(state));
  return result ? { text: `Selesai • ${score}`, mine: false } : { text: `Main sendiri • ${score}`, mine: true };
}

/** Judul, rincian, dan keterangan catatan di kotak hasil. saveInfo: null | {status, info}. */
export function resultTexts({ game, state, result, me, vsBot, saveInfo, tally }) {
  let note;
  if (!saveInfo || saveInfo.status === "saving") note = "Menyimpan catatan…";
  else if (saveInfo.status === "error") note = "Catatan gagal disimpan. Periksa koneksi internetmu.";

  if (vsBot) {
    const outcome = botOutcome(result, me);
    if (!note) note = `Total lawan komputer: ${formatBotTally(saveInfo.info)}.`;
    return {
      headline: HEADLINES[outcome],
      detail: `Skor sesi ini: Kamu ${tally.win} – ${tally.lose} Komputer${tally.draw ? `, seri ${tally.draw}` : ""}.`,
      note,
      outcome
    };
  }

  const score = game.getSoloScore(state);
  if (!note) {
    const { info } = saveInfo;
    if (info.previousBest === null) note = "🏆 Rekor pertamamu tercatat!";
    else if (info.isNewBest) note = `🏆 Rekor baru! Sebelumnya ${formatSoloScore(game, info.previousBest)}.`;
    else if (score === info.best) note = "Menyamai rekormu. Hebat!";
    else note = `Rekormu tetap ${formatSoloScore(game, info.best)}. Coba lagi!`;
  }
  return {
    headline: "Selesai! 🎉",
    detail: `Kamu menyelesaikannya dengan ${formatSoloScore(game, score)}.`,
    note,
    outcome: "win"
  };
}
