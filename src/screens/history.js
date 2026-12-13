import "../styles/history.css";
import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { fetchRecentMatches } from "../firebase/matches.js";
import { buildStatsSections, buildRecentList, describeLoadError } from "./history-sections.js";
import games from "../games/index.js";
import { buildSoloRecordsSection } from "./history-solo.js";
import { fetchSoloRecords } from "../firebase/solo-records.js";

const PAGE_SIZE = 20;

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

  const soloSlot = el("div", { className: "stack" });
  const statsSlot = el("div", { className: "stack" });
  let soloRecords = appState.profile?.soloRecords || {};

  function renderSolo() {
    const section = buildSoloRecordsSection(soloRecords, { selectedGameId });
    soloSlot.replaceChildren(...(section ? [section] : []));
  }

  // Rekor dibaca ulang sekali saat layar dibuka (bisa berubah dari perangkat lain).
  async function loadSolo() {
    renderSolo();
    try {
      soloRecords = await fetchSoloRecords(me);
      if (appState.profile) appState.profile.soloRecords = soloRecords;
      if (!destroyed) renderSolo();
    } catch (err) {
      console.error("Gagal memuat rekor Main sendiri:", err);
    }
  }
  const listSlot = el("div", { className: "stack" });

  function renderStats(allMatches) {
    statsSlot.replaceChildren(...buildStatsSections(allMatches, { me, selectedGameId }));
  }

  function onLoadMore() {
    visibleCount += PAGE_SIZE;
    renderRecentList();
  }

  function renderRecentList() {
    const section = buildRecentList(allItems, { me, visibleCount, onLoadMore });
    listSlot.replaceChildren(...(section ? [section] : []));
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
    renderSolo();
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
    soloSlot,
    statsSlot,
    listSlot
  );

  container.appendChild(page);
  loadSolo();
  loadHistory();

  return () => {
    destroyed = true;
  };
}
