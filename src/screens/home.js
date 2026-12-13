import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { createAvatar } from "../components/avatar.js";
import { cachedHomeSummary, loadHomeSummary } from "../firebase/home-summary.js";
import { createRoom, toMillis } from "../firebase/rooms.js";
import { subscribeFriendships, clearInvite } from "../firebase/friends.js";
import { serverNow } from "../firebase/clock.js";
import { activeInvites, friendStatus } from "../app/friends.js";
import { withTimeout, CONNECT_TIMEOUT_MS, CONNECT_TIMEOUT_MESSAGE } from "../app/with-timeout.js";

// Beranda karakter (SPEC 3.2): laman utama setelah login.
function summaryChips(summary) {
  if (!summary) {
    return [el("span", { className: "muted", text: "Memuat catatan permainan…" })];
  }
  if (summary.competitiveTotal === 0 && summary.coopSessions === 0) {
    return [el("span", { className: "muted", text: "Belum ada permainan. Ayo mulai!" })];
  }
  return [
    el("span", { className: "home-stat home-stat--win", text: `🏆 ${summary.wins} Menang` }),
    el("span", { className: "home-stat", text: `${summary.losses} Kalah` }),
    el("span", { className: "home-stat", text: `${summary.draws} Seri` })
  ];
}

export default function renderHomeScreen(container, { navigate }) {
  const uid = appState.user?.uid || "";
  const playerName = appState.profile?.displayName || "Pemain";
  let destroyed = false;

  const statsRow = el(
    "div",
    { className: "home-stats", attrs: { "aria-live": "polite" } },
    ...summaryChips(cachedHomeSummary(uid))
  );

  loadHomeSummary(uid)
    .then((summary) => {
      if (!destroyed) statsRow.replaceChildren(...summaryChips(summary));
    })
    .catch((err) => {
      // Ringkasan hanya pelengkap: jika gagal (mis. indeks belum siap), sembunyikan saja.
      console.error("Gagal memuat ringkasan permainan:", err);
      if (!destroyed) statsRow.hidden = true;
    });

  const roomError = el("p", { className: "field-hint", attrs: { "aria-live": "polite" } });

  // Room tanpa game: pemain berkumpul dulu di lobby, game dipilih di sana.
  const createRoomBtn = el("button", {
    className: "btn btn-accent",
    type: "button",
    text: "🎲 Buat Room",
    on: {
      click: async () => {
        createRoomBtn.disabled = true;
        roomError.textContent = "";
        try {
          const code = await withTimeout(
            createRoom({ uid, displayName: playerName, avatar: appState.profile?.avatar }),
            CONNECT_TIMEOUT_MS
          );
          if (appState.profile) appState.profile.activeRoom = code;
          navigate(`/room/${code}`);
        } catch (err) {
          console.error("Gagal membuat room:", err);
          roomError.textContent =
            err?.code === "timeout" ? CONNECT_TIMEOUT_MESSAGE : err?.message || "Gagal membuat room. Coba lagi.";
          if (!destroyed) createRoomBtn.disabled = false;
        }
      }
    }
  });

  const stage = el(
    "section",
    { className: "shell-card home-stage" },
    el(
      "div",
      { className: "home-stage__avatar" },
      createAvatar({
        avatar: appState.profile?.avatar,
        uid,
        size: 200,
        label: `Avatar ${playerName}`,
        className: "avatar--idle"
      })
    ),
    el(
      "div",
      { className: "home-stage__info" },
      el("p", { className: "home-stage__hello", text: "Halo," }),
      el("h1", { className: "home-stage__name", text: playerName }),
      statsRow,
      el("button", {
        className: "btn btn-primary home-stage__play",
        type: "button",
        text: "▶ Mulai Main",
        on: { click: () => navigate("/games") }
      }),
      el(
        "div",
        { className: "home-stage__more" },
        createRoomBtn,
        el("button", {
          className: "btn btn-secondary",
          type: "button",
          text: "Gabung dengan Kode",
          on: { click: () => navigate("/join") }
        }),
        el("button", {
          className: "btn",
          type: "button",
          text: "Ubah Avatar",
          on: { click: () => navigate("/avatar") }
        })
      ),
      roomError
    )
  );

  // Undangan room dari teman dan jumlah permintaan teman (SPEC 3.11).
  const friendBox = el("div", { className: "stack", attrs: { "aria-live": "polite" } });
  let friendships = [];
  function renderFriendBox() {
    const invites = activeInvites(friendships, uid, serverNow(), toMillis);
    const requests = friendships.filter((f) => friendStatus(f, uid) === "received").length;
    friendBox.replaceChildren(
      ...invites.map((inv) =>
        el(
          "section",
          { className: "shell-card friend-row" },
          el("span", { className: "friend-row__name", text: `📨 ${inv.name} mengundangmu ke room ${inv.room}` }),
          el("button", {
            className: "btn btn-primary",
            type: "button",
            text: "Gabung",
            on: {
              click: () => {
                clearInvite(inv.id).catch(() => {});
                navigate(`/join/${inv.room}`);
              }
            }
          }),
          el("button", {
            className: "btn btn-ghost",
            type: "button",
            text: "Abaikan",
            on: { click: () => clearInvite(inv.id).catch(() => {}) }
          })
        )
      ),
      ...(requests
        ? [el("button", {
            className: "btn btn-secondary",
            type: "button",
            text: `👋 ${requests} permintaan teman baru`,
            on: { click: () => navigate("/friends") }
          })]
        : [])
    );
  }
  const unsubFriends = uid
    ? subscribeFriendships(uid, (list) => {
        friendships = list;
        renderFriendBox();
      }, (err) => console.error("Gagal memuat teman:", err))
    : () => {};

  const page = el("main", { className: "shell-page" }, createTopbar({ navigate, active: "home" }), friendBox, stage);
  container.appendChild(page);

  return () => {
    destroyed = true;
    unsubFriends();
  };
}
