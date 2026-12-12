import "../styles/history.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { toMillis } from "../firebase/rooms.js";
import { fetchAllUserMatches, fetchUserMatchesPage } from "../firebase/matches.js";
import {
  computeSummary,
  computePerGame,
  computeHeadToHead,
  getMatchOutcome,
  formatMatchResult
} from "../app/history-stats.js";
import games, { getGameById } from "../games/index.js";

const PAGE_SIZE = 20;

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
  let pageCursor = null;
  let loadedItems = [];
  let destroyed = false;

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
    if (loadedItems.length === 0) {
      listSlot.replaceChildren();
      return;
    }

    const listEl = el(
      "ul",
      { className: "history-match-list" },
      ...loadedItems.map((m) => {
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

    const loadMoreBtn = pageCursor
      ? el("button", {
          className: "btn btn-secondary btn-full",
          type: "button",
          text: "Muat lebih banyak",
          on: {
            click: async () => {
              loadMoreBtn.disabled = true;
              loadMoreBtn.textContent = "Memuat…";
              try {
                const page = await fetchUserMatchesPage({
                  uid: me,
                  gameId: selectedGameId,
                  pageSize: PAGE_SIZE,
                  cursor: pageCursor
                });
                if (destroyed) return;
                loadedItems = [...loadedItems, ...page.items];
                pageCursor = page.nextCursor;
                renderRecentList();
              } catch (err) {
                console.error("Gagal memuat halaman riwayat berikutnya:", err);
                loadMoreBtn.disabled = false;
                loadMoreBtn.textContent = "Coba muat lagi";
              }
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

  async function loadHistory() {
    pageCursor = null;
    loadedItems = [];
    statsSlot.replaceChildren(
      el("section", { className: "shell-card" }, el("p", { className: "muted", text: "Memuat riwayat…" }))
    );
    listSlot.replaceChildren();

    try {
      const [allMatches, firstPage] = await Promise.all([
        fetchAllUserMatches({ uid: me, gameId: selectedGameId }),
        fetchUserMatchesPage({ uid: me, gameId: selectedGameId, pageSize: PAGE_SIZE })
      ]);
      if (destroyed) return;
      loadedItems = firstPage.items;
      pageCursor = firstPage.nextCursor;
      renderStats(allMatches);
      renderRecentList();
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
      if (destroyed) return;
      statsSlot.replaceChildren(
        el(
          "section",
          { className: "shell-card" },
          el("div", {
            className: "alert alert--error",
            text: "Gagal memuat riwayat pertandingan. Pastikan emulator atau koneksi aktif."
          })
        )
      );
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
