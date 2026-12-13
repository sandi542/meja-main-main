import { safeColor } from "../app/colors.js";
import { el } from "../app/dom.js";
import { sendRoomReaction, toMillis } from "../firebase/rooms.js";
import quickMessages from "../data/quick-messages.json";
import stickers from "../data/stickers.json";

const COOLDOWN_MS = 1000;
const FLOAT_MS = 2500;

// onPoke(fromUid, targetUid): dipanggil saat ada colek baru (reaksi kind "poke", id = uid sasaran).
export function createReactionsWidget({ code, me, onPoke }) {
  const floatLayer = el("div", {
    className: "reactions-float-layer",
    attrs: { "aria-live": "polite" }
  });

  const panel = el("div", { className: "reactions-panel shell-card shell-card--compact" });
  panel.hidden = true;

  let activeTab = "quick";
  let lastSentAt = 0;
  let initialized = false;
  const seenReactionAt = new Map();

  async function triggerSend(kind, id) {
    // Panel selalu menutup setelah memilih, walaupun kiriman ditahan oleh batas 1 per detik
    panel.hidden = true;
    const now = Date.now();
    if (now - lastSentAt < COOLDOWN_MS) return;
    lastSentAt = now;
    await sendRoomReaction({ code, uid: me, kind, id }).catch(() => {});
  }

  function renderPanelContent() {
    const tabQuick = el("button", {
      className: activeTab === "quick" ? "btn btn-accent" : "btn btn-ghost",
      type: "button",
      text: "Pesan cepat",
      on: {
        click: () => {
          activeTab = "quick";
          renderPanelContent();
        }
      }
    });

    const tabSticker = el("button", {
      className: activeTab === "sticker" ? "btn btn-accent" : "btn btn-ghost",
      type: "button",
      text: "Stiker",
      on: {
        click: () => {
          activeTab = "sticker";
          renderPanelContent();
        }
      }
    });

    const body =
      activeTab === "quick"
        ? el(
            "div",
            { className: "reactions-quick-grid" },
            ...quickMessages.map((msg) =>
              el("button", {
                className: "btn btn-ghost reactions-quick-btn",
                type: "button",
                text: msg,
                on: { click: () => triggerSend("quick", msg) }
              })
            )
          )
        : el(
            "div",
            { className: "reactions-sticker-grid" },
            ...stickers.map((item) =>
              el(
                "button",
                {
                  className: "reactions-sticker-btn",
                  type: "button",
                  attrs: { title: item.label, "aria-label": item.label },
                  on: { click: () => triggerSend("sticker", item.id) }
                },
                el("img", {
                  attrs: {
                    src: `/stickers/${item.file}`,
                    alt: item.label,
                    width: "52",
                    height: "52"
                  }
                })
              )
            )
          );

    panel.replaceChildren(el("div", { className: "row" }, tabQuick, tabSticker), body);
  }

  renderPanelContent();

  const toggleBtn = el("button", {
    className: "btn btn-accent reactions-fab",
    type: "button",
    text: "💬 Reaksi",
    on: {
      click: () => {
        panel.hidden = !panel.hidden;
      }
    }
  });

  const root = el("div", { className: "reactions-widget" }, panel, toggleBtn);

  // Tutup panel saat menyentuh area di luar panel atau menekan Esc
  function handleOutsideClick(event) {
    if (!panel.hidden && !root.contains(event.target)) panel.hidden = true;
  }
  function handleKeydown(event) {
    if (event.key === "Escape") panel.hidden = true;
  }
  document.addEventListener("pointerdown", handleOutsideClick);
  document.addEventListener("keydown", handleKeydown);
  document.body.appendChild(floatLayer);

  function spawnBubble(player, reaction, players) {
    const bubble = el("div", {
      className: "reaction-bubble",
      attrs: { style: `--sender-color:${safeColor(player?.color)}` }
    });

    const sender = el("span", {
      className: "reaction-bubble__sender",
      text: player?.name || "Pemain"
    });

    if (reaction.kind === "sticker") {
      const found = stickers.find((s) => s.id === reaction.id);
      if (found) {
        const img = el("img", {
          className: "reaction-bubble__sticker",
          attrs: { src: `/stickers/${found.file}`, alt: found.label }
        });
        bubble.append(sender, img);
      } else {
        bubble.append(sender, el("span", { text: reaction.id }));
      }
    } else if (reaction.kind === "poke") {
      const target = reaction.id === me ? "kamu" : players[reaction.id]?.name || "Pemain";
      bubble.append(sender, el("span", { className: "reaction-bubble__text", text: `👉 mencolek ${target}!` }));
    } else {
      bubble.append(sender, el("span", { className: "reaction-bubble__text", text: reaction.id }));
    }

    floatLayer.appendChild(bubble);
    setTimeout(() => bubble.remove(), FLOAT_MS);
  }

  function update(room) {
    const reactions = room?.reactions || {};
    const players = room?.players || {};

    for (const [uid, reaction] of Object.entries(reactions)) {
      const atMs = toMillis(reaction?.at);
      if (!atMs) continue;
      const prevMs = seenReactionAt.get(uid) || 0;
      if (atMs > prevMs) {
        seenReactionAt.set(uid, atMs);
        if (initialized) {
          spawnBubble(players[uid], reaction, players);
          if (reaction.kind === "poke") onPoke?.(uid, reaction.id);
        }
      }
    }

    initialized = true;
  }

  function destroy() {
    document.removeEventListener("pointerdown", handleOutsideClick);
    document.removeEventListener("keydown", handleKeydown);
    root.remove();
    floatLayer.remove();
  }

  // Colek memakai batas kirim yang sama dengan reaksi lain.
  return { root, update, destroy, poke: (targetUid) => triggerSend("poke", targetUid) };
}
