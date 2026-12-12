import "../styles/history.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { toMillis } from "../firebase/rooms.js";
import { fetchRecentMatches, HISTORY_MAX } from "../firebase/matches.js";
import {
  computeSummary,
  computePerGame,
  computeHeadToHead,
  getMatchOutcome,
  formatMatchResult
} from "../app/history-stats.js";
import games, { getGameById } from "../games/index.js";

const PAGE_SIZE = 20;

function describeLoadError(err) {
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

export default function renderHistoryScreen(container, { navigate }) {
  const me = appState.user?.uid;
  let selectedGameId = "all";
  let allItems = [];
  let visibleCount = PAGE_SIZE;
  let destroyed = false;
  // Nomor permintaan terbaru: hasil dari permintaan yang sudah usang diabaikan.
  let requestSeq = 0;
  // Hasil per filter disimpan selama layar ini terbuka agar pindah filter tidak membaca ulang.
  const cache = new Map();

  const filterSelect = el(
    "select",
    { className: "select", id: "history-game-filter" },
    el("option", { text: "Semua game", attrs: { value: "all" } }),
    ...games.map((g) =>
      el("option", { text: `${g.icon || "🎮"} ${g.name}`, attrs: { value: g.id } })
    )
  );

  const statsSlot = el("div", { className: "stack" });
  const listSlot = el("div", { className: "stack" });

  function renderStats(allMatches) {
    if (allMatches.length === 0) {
      statsSlot.replaceChildren(
        el(
          "section",
          { className: "shell-card stack" },
          el("h2", { text: "Belum ada riwayat pertandingan" }),
          el("p", {
            className: "muted",
            text: "Selesaikan satu ronde permainan bersama teman agar catatan dan statistikmu muncul di sini."
          })
        )
      );
      return;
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

    statsSlot.replaceChildren(...blocks);
  }

  function renderRecentList() {
    if (allItems.length === 0) {
      listSlot.replaceChildren();
      return;
    }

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
              click: () => {
                visibleCount += PAGE_SIZE;
                renderRecentList();
              }
            }
          })
        : null;

    listSlot.replaceChildren(
      el(
        "section",
        { className: "shell-card stack" },
        el("h2", { text: "Pertandingan Terbaru" }),
        listEl,
        loadMoreBtn
      )
    );
  }

  function showMatches(items) {
    allItems = items;
    visibleCount = PAGE_SIZE;
    renderStats(allItems);
    renderRecentList();
  }

  function showLoadError(err) {
    statsSlot.replaceChildren(
      el(
        "section",
        { className: "shell-card stack" },
        el("div", { className: "alert alert--error", text: describeLoadError(err) }),
        el("button", {
          className: "btn btn-secondary",
          type: "button",
          text: "Coba lagi",
          on: { click: () => loadHistory() }
        })
      )
    );
    listSlot.replaceChildren();
  }

  async function loadHistory() {
    const seq = (requestSeq += 1);
    const gameId = selectedGameId;

    if (cache.has(gameId)) {
      showMatches(cache.get(gameId));
      return;
    }

    statsSlot.replaceChildren(
      el("section", { className: "shell-card" }, el("p", { className: "muted", text: "Memuat riwayat…" }))
    );
    listSlot.replaceChildren();

    try {
      const items = await fetchRecentMatches({ uid: me, gameId });
      // Abaikan hasil jika layar ditutup atau filter sudah berganti saat menunggu.
      if (destroyed || seq !== requestSeq) return;
      cache.set(gameId, items);
      showMatches(items);
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
      if (destroyed || seq !== requestSeq) return;
      showLoadError(err);
    }
  }

  filterSelect.addEventListener("change", () => {
    selectedGameId = filterSelect.value;
    loadHistory();
  });

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "history", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "history-filter-bar" },
      el("h1", { text: "Riwayat Pertandingan" }),
      filterSelect
    ),
    statsSlot,
    listSlot
  );

  container.appendChild(page);
  loadHistory();

  return () => {
    destroyed = true;
  };
}
