import "../styles/solo.css";
import { el } from "../app/dom.js";
import { listSoloRecords, formatSoloScore } from "../app/solo-records.js";
import games from "../games/index.js";

// Bagian "Rekor Main Sendiri" di laman Riwayat (docs/SPEC.md 3.10, 7.2). Dipisah dari
// statistik pertandingan agar hasil main sendiri tidak tercampur dengan hasil melawan teman.
export function buildSoloRecordsSection(records, { selectedGameId = "all" } = {}) {
  const list = listSoloRecords(records, games).filter(
    (item) => selectedGameId === "all" || item.game.id === selectedGameId
  );
  if (list.length === 0) return null;

  return el(
    "section",
    { className: "shell-card stack" },
    el("h2", { text: "Rekor Main Sendiri" }),
    el(
      "ul",
      { className: "solo-records" },
      ...list.map((item) =>
        el(
          "li",
          { className: "solo-records__item" },
          el("span", { text: item.game.icon || "🎮", attrs: { "aria-hidden": "true" } }),
          el(
            "span",
            { className: "solo-records__name" },
            el("strong", { text: item.game.name }),
            el("br"),
            el("span", { className: "muted", text: `${item.label} • ${item.plays}× main` })
          ),
          el("span", { className: "solo-records__best", text: formatSoloScore(item.game, item.best) })
        )
      )
    )
  );
}
