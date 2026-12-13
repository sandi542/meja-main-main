import "../styles/solo.css";
import { el } from "../app/dom.js";
import { listSoloRecords, formatSoloScore } from "../app/solo-records.js";
import games from "../games/index.js";

// Bagian "Main Sendiri" di laman Riwayat (docs/SPEC.md 3.10, 7.2). Dipisah dari statistik
// pertandingan agar hasil main sendiri tidak tercampur dengan hasil melawan teman.
function describe(item) {
  if (item.bot) {
    const level = item.label ? `Lawan komputer • ${item.label}` : "Lawan komputer";
    return { sub: `${level} • kalah ${item.losses}, seri ${item.draws}`, main: `${item.wins} menang` };
  }
  return { sub: `${item.label} • ${item.plays}× main`, main: formatSoloScore(item.game, item.best) };
}

export function buildSoloRecordsSection(records, { selectedGameId = "all" } = {}) {
  const list = listSoloRecords(records, games).filter(
    (item) => selectedGameId === "all" || item.game.id === selectedGameId
  );
  if (list.length === 0) return null;

  return el(
    "section",
    { className: "shell-card stack" },
    el("h2", { text: "Main Sendiri" }),
    el(
      "ul",
      { className: "solo-records" },
      ...list.map((item) => {
        const text = describe(item);
        return el(
          "li",
          { className: "solo-records__item" },
          el("span", { text: item.game.icon || "🎮", attrs: { "aria-hidden": "true" } }),
          el(
            "span",
            { className: "solo-records__name" },
            el("strong", { text: item.game.name }),
            el("br"),
            el("span", { className: "muted", text: text.sub })
          ),
          el("span", { className: "solo-records__best", text: text.main })
        );
      })
    )
  );
}
