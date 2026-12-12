import { el } from "../app/dom.js";
import { diffRoomPresence, diffDisconnected } from "../app/presence-diff.js";
import { toMillis } from "../firebase/rooms.js";
import { serverNow } from "../firebase/clock.js";

const SHOW_MS = 4000;
const MAX_VISIBLE = 3;

// Toast kehadiran pemain (docs/SPEC.md 6.5). Dipasang sekali per layar Room.
export function createPresenceToast() {
  const root = el("div", {
    className: "presence-toast-layer",
    attrs: { "aria-live": "polite", role: "status" }
  });
  let prevRoom = null;
  let prevDisconnected = [];

  function show(message) {
    while (root.children.length >= MAX_VISIBLE) root.firstChild.remove();
    const item = el("button", {
      className: "presence-toast",
      type: "button",
      text: message,
      attrs: { "aria-label": `${message} Sentuh untuk menutup.` }
    });
    const timer = setTimeout(() => item.remove(), SHOW_MS);
    item.addEventListener("click", () => {
      clearTimeout(timer);
      item.remove();
    });
    root.appendChild(item);
  }

  function updateRoom(room, myUid) {
    const messages = diffRoomPresence(prevRoom, room, myUid, {
      nowMs: serverNow(),
      lastSeenMs: (r, uid) => toMillis(r.players?.[uid]?.lastSeen) || 0
    });
    // Pemain yang sudah keluar tidak perlu dilaporkan "tersambung kembali"
    const stillHere = new Set((room.playerOrder || []).map((uid) => room.players?.[uid]?.name));
    prevDisconnected = prevDisconnected.filter((name) => stillHere.has(name));
    prevRoom = room;
    messages.forEach(show);
  }

  function updateDisconnected(names) {
    const messages = diffDisconnected(prevDisconnected, names);
    prevDisconnected = names.slice();
    messages.forEach(show);
  }

  function destroy() {
    root.remove();
  }

  return { root, updateRoom, updateDisconnected, destroy };
}
