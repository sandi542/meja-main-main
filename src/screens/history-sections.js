import { el } from "../app/dom.js";
import { toMillis } from "../firebase/rooms.js";
import { HISTORY_MAX } from "../firebase/matches.js";
import {
  computeSummary,
  computePerGame,
  computeHeadToHead,
  getMatchOutcome,
  formatMatchResult
} from "../app/history-stats.js";
import { getGameById } from "../games/index.js";

// Bagian tampilan Laman Riwayat (dipisah dari history.js agar berkas tetap ringkas).

export function describeLoadError(err) {
  if (err?.code === "failed-precondition") {
    return "Indeks database untuk Riwayat belum siap. Coba lagi beberapa menit lagi.";
  }
  if (err?.code === "permission-denied") {
    return "Kamu tidak punya izin membaca riwayat ini. Coba keluar lalu masuk lagi.";
  }
  if (err?.code === "unavailable") {
    return "Tidak ada koneksi ke database. Periksa internet atau emulator, lalu coba lagi.";
  }
  return "Gagal memuat riwayat pertandingan. Coba lagi sebentar.";
}

function formatMatchDate(ts) {
  const ms = toMillis(ts);
  if (!ms) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(ms));
}

function getGameLabel(gameId) {
  const g = getGameById(gameId);
  return g ? `${g.icon || "🎮"} ${g.name}` : gameId;
}

function getOpponentLabel(match, me) {
  const others = (match.playerUids || [])
    .filter((uid) => uid !== me)
    .map((uid) => match.players?.[uid]?.name || "Lawan");
  return others.length > 0 ? others.join(", ") : "-";
}

export function buildStatsSections(allMatches, { me, selectedGameId }) {
  if (allMatches.length === 0) {
    return [
      el(
        "section",
        { className: "shell-card stack" },
        el("h2", { text: "Belum ada riwayat pertandingan" }),
        el("p", {
          className: "muted",
          text: "Selesaikan satu ronde permainan bersama teman agar catatan dan statistikmu muncul di sini."
        })
      )
    ];
  }

  const summary = computeSummary(allMatches, me);
  const summaryCard = el(
    "section",
    { className: "shell-card stack" },
    el("h2", { text: "Ringkasan" }),
    el(
      "div",
      { className: "history-summary-grid" },
      el(
        "div",
        { className: "history-stat history-stat--win" },
        el("span", { className: "history-stat__value", text: String(summary.wins) }),
        el("span", { className: "history-stat__label", text: "Menang" })
      ),
      el(
        "div",
        { className: "history-stat history-stat--loss" },
        el("span", { className: "history-stat__value", text: String(summary.losses) }),
        el("span", { className: "history-stat__label", text: "Kalah" })
      ),
      el(
        "div",
        { className: "history-stat" },
        el("span", { className: "history-stat__value", text: String(summary.draws) }),
        el("span", { className: "history-stat__label", text: "Seri" })
      ),
      el(
        "div",
        { className: "history-stat" },
        el("span", { className: "history-stat__value", text: `${summary.winRate}%` }),
        el("span", { className: "history-stat__label", text: "Persentase Menang" })
      )
    ),
    allMatches.length >= HISTORY_MAX
      ? el("p", {
          className: "field-hint",
          text: `Statistik dihitung dari ${HISTORY_MAX} pertandingan terakhir.`
        })
      : null,
    summary.coopSessions > 0
      ? el("p", {
          className: "field-hint",
          text: `Ditambah ${summary.coopSessions} sesi santai (non-kompetitif) yang tidak dihitung ke menang/kalah/seri.`
        })
      : null
  );

  const blocks = [summaryCard];

  if (selectedGameId === "all") {
    const perGame = computePerGame(allMatches, me);
    const tbody = el(
      "tbody",
      {},
      ...perGame.map((row) =>
        el(
          "tr",
          {},
          el("td", { text: getGameLabel(row.gameId) }),
          row.coopSessions > 0 && row.wins + row.losses + row.draws === 0
            ? el("td", { text: `${row.coopSessions} sesi santai`, attrs: { colspan: "3" } })
            : el("td", { text: String(row.wins) }),
          row.coopSessions > 0 && row.wins + row.losses + row.draws === 0
            ? null
            : el("td", { text: String(row.losses) }),
          row.coopSessions > 0 && row.wins + row.losses + row.draws === 0
            ? null
            : el("td", { text: String(row.draws) })
        )
      )
    );

    blocks.push(
      el(
        "section",
        { className: "shell-card stack" },
        el("h2", { text: "Statistik per Game" }),
        el(
          "div",
          { className: "history-table-wrap" },
          el(
            "table",
            { className: "history-table" },
            el(
              "thead",
              {},
              el(
                "tr",
                {},
                el("th", { text: "Game" }),
                el("th", { text: "Menang" }),
                el("th", { text: "Kalah" }),
                el("th", { text: "Seri" })
              )
            ),
            tbody
          )
        )
      )
    );
  }

  const h2h = computeHeadToHead(allMatches, me);
  if (h2h.length > 0) {
    blocks.push(
      el(
        "section",
        { className: "shell-card stack" },
        el("h2", { text: "Head-to-Head" }),
        el(
          "ul",
          { className: "history-h2h-list" },
          ...h2h.map((rec) =>
            el(
              "li",
              { className: "history-h2h-item" },
              el("strong", { text: `vs ${rec.name}` }),
              el("span", {
                className: "muted",
                text: `${rec.wins} menang, ${rec.losses} kalah, ${rec.draws} seri`
              })
            )
          )
        )
      )
    );
  }

  return blocks;
}

export function buildRecentList(allItems, { me, visibleCount, onLoadMore }) {
  if (allItems.length === 0) return null;

  const shown = allItems.slice(0, visibleCount);

  const listEl = el(
    "ul",
    { className: "history-match-list" },
    ...shown.map((m) => {
      const outcome = getMatchOutcome(m, me);
      const badgeClass =
        outcome === "win"
          ? "badge history-badge--win"
          : outcome === "loss"
            ? "badge history-badge--loss"
            : outcome === "coop"
              ? "badge history-badge--coop"
              : "badge";

      return el(
        "li",
        { className: "history-match-item" },
        el(
          "div",
          { className: "history-match-item__meta" },
          el("strong", { text: `${getGameLabel(m.gameId)} • vs ${getOpponentLabel(m, me)}` }),
          el("span", { className: "field-hint", text: formatMatchDate(m.endedAt) })
        ),
        el("span", { className: badgeClass, text: formatMatchResult(m, me) })
      );
    })
  );

  // Halaman berikutnya dipotong dari data yang sudah dimuat, tanpa membaca database lagi.
  const loadMoreBtn =
    visibleCount < allItems.length
      ? el("button", {
          className: "btn btn-secondary btn-full",
          type: "button",
          text: "Muat lebih banyak",
          on: {
            click: onLoadMore
          }
        })
      : null;

  return el(
    "section",
    { className: "shell-card stack" },
    el("h2", { text: "Pertandingan Terbaru" }),
    listEl,
    loadMoreBtn
  );
}
