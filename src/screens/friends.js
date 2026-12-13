import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { createAvatar } from "../components/avatar.js";
import { showConfirmDialog } from "../components/confirm-dialog.js";
import { toMillis } from "../firebase/rooms.js";
import { serverNow } from "../firebase/clock.js";
import { otherUid, friendStatus, presenceLabel } from "../app/friends.js";
import {
  ensureFriendCode,
  lookupFriendCode,
  sendFriendRequest,
  acceptFriend,
  removeFriendship,
  sendRoomInvite,
  subscribeFriendships,
  subscribeProfile
} from "../firebase/friends.js";

const REQUEST_MESSAGES = {
  sent: "Permintaan teman terkirim!",
  accepted: "Kalian sekarang berteman!",
  "already-sent": "Permintaan sudah dikirim sebelumnya.",
  "already-friend": "Kalian sudah berteman."
};

// Laman Teman (SPEC 3.11): kode temanku, tambah teman, permintaan, dan daftar teman.
export default function renderFriendsScreen(container, { navigate }) {
  const me = appState.user?.uid;
  let friendships = [];
  const profiles = new Map();
  const profileUnsubs = new Map();

  const notice = el("p", { className: "field-hint", attrs: { "aria-live": "polite" } });
  const say = (text) => {
    notice.textContent = text;
  };
  async function run(task, failMessage) {
    try {
      await task();
    } catch (err) {
      console.error(err);
      say(err?.message || failMessage);
    }
  }

  // ---- Kode temanku ----
  const codeBox = el("div", { className: "room-code-big", text: "……" });
  ensureFriendCode(me)
    .then((code) => {
      codeBox.textContent = code;
    })
    .catch(() => {
      codeBox.textContent = "Gagal";
    });

  // ---- Tambah lewat kode ----
  const codeInput = el("input", {
    className: "input",
    id: "friend-code-input",
    attrs: { maxlength: "6", autocomplete: "off", placeholder: "Contoh: K7MP2Q", "aria-label": "Kode teman" }
  });
  const preview = el("div", { className: "stack" });

  async function findByCode() {
    preview.replaceChildren();
    say("");
    await run(async () => {
      const found = await lookupFriendCode(codeInput.value);
      if (found.uid === me) {
        say("Itu kode temanmu sendiri 😄");
        return;
      }
      preview.replaceChildren(
        el(
          "div",
          { className: "friend-row" },
          createAvatar({ avatar: found.avatar, uid: found.uid, size: 48, label: `Avatar ${found.name}` }),
          el("strong", { className: "friend-row__name", text: found.name }),
          el("button", {
            className: "btn btn-primary",
            type: "button",
            text: "➕ Tambah",
            on: {
              click: () =>
                run(async () => {
                  const result = await sendFriendRequest(me, found);
                  say(REQUEST_MESSAGES[result]);
                  preview.replaceChildren();
                  codeInput.value = "";
                }, "Gagal mengirim permintaan.")
            }
          })
        )
      );
    }, "Gagal mencari kode teman.");
  }

  const findForm = el(
    "form",
    {
      className: "row",
      on: {
        submit: (e) => {
          e.preventDefault();
          findByCode();
        }
      }
    },
    codeInput,
    el("button", { className: "btn btn-secondary", type: "submit", text: "Cari" })
  );

  // ---- Permintaan dan daftar teman ----
  const requestsCard = el("section", { className: "shell-card stack" });
  const friendsCard = el("section", { className: "shell-card stack" });

  function friendName(f) {
    const uid = otherUid(f, me);
    return profiles.get(uid)?.name || f.names?.[uid] || "Pemain";
  }

  function renderRequests() {
    const received = friendships.filter((f) => friendStatus(f, me) === "received");
    const sent = friendships.filter((f) => friendStatus(f, me) === "sent");
    requestsCard.hidden = received.length + sent.length === 0;
    requestsCard.replaceChildren(
      el("h2", { text: "Permintaan teman" }),
      ...received.map((f) =>
        el(
          "div",
          { className: "friend-row" },
          el("span", { className: "friend-row__name", text: `👋 ${friendName(f)} ingin berteman` }),
          el("button", {
            className: "btn btn-primary",
            type: "button",
            text: "Terima",
            on: { click: () => run(() => acceptFriend(f.id), "Gagal menerima.") }
          }),
          el("button", {
            className: "btn btn-ghost",
            type: "button",
            text: "Tolak",
            on: { click: () => run(() => removeFriendship(f.id), "Gagal menolak.") }
          })
        )
      ),
      ...sent.map((f) =>
        el(
          "div",
          { className: "friend-row" },
          el("span", { className: "friend-row__name muted", text: `⏳ Menunggu ${friendName(f)}` }),
          el("button", {
            className: "btn btn-ghost",
            type: "button",
            text: "Batalkan",
            on: { click: () => run(() => removeFriendship(f.id), "Gagal membatalkan.") }
          })
        )
      )
    );
  }

  async function confirmRemove(f) {
    const ok = await showConfirmDialog({
      title: "Hapus teman?",
      message: `${friendName(f)} akan dihapus dari daftar temanmu.`,
      confirmLabel: "Hapus",
      cancelLabel: "Batal",
      danger: true
    });
    if (ok) await run(() => removeFriendship(f.id), "Gagal menghapus teman.");
  }

  function renderFriends() {
    const friends = friendships.filter((f) => f.status === "accepted");
    const myRoom = appState.profile?.activeRoom;
    const now = serverNow();
    friendsCard.replaceChildren(
      el("h2", { text: `Teman (${friends.length})` }),
      ...(friends.length
        ? []
        : [el("p", { className: "muted", text: "Belum ada teman. Bagikan kode temanmu, atau tambah teman dari room." })]),
      ...friends.map((f) => {
        const uid = otherUid(f, me);
        const profile = profiles.get(uid);
        return el(
          "div",
          { className: "friend-row" },
          createAvatar({ avatar: profile?.avatar, uid, size: 48, label: `Avatar ${friendName(f)}` }),
          el(
            "span",
            { className: "friend-row__name" },
            el("strong", { text: friendName(f) }),
            el("span", { className: "field-hint", text: presenceLabel(toMillis(profile?.lastSeen), profile?.inRoom, now) })
          ),
          myRoom
            ? el("button", {
                className: "btn btn-secondary",
                type: "button",
                text: "📨 Undang",
                on: {
                  click: () =>
                    run(async () => {
                      await sendRoomInvite(f.id, me, myRoom);
                      say(`Undangan ke room ${myRoom} dikirim ke ${friendName(f)}.`);
                    }, "Gagal mengundang.")
                }
              })
            : null,
          el("button", {
            className: "btn btn-ghost",
            type: "button",
            text: "Hapus",
            attrs: { "aria-label": `Hapus ${friendName(f)}` },
            on: { click: () => confirmRemove(f) }
          })
        );
      })
    );
  }

  function render() {
    renderRequests();
    renderFriends();
  }

  // Profil (avatar, online) hanya didengarkan untuk teman yang sudah diterima.
  function syncProfileListeners() {
    const wanted = new Set(friendships.filter((f) => f.status === "accepted").map((f) => otherUid(f, me)));
    for (const [uid, unsub] of profileUnsubs) {
      if (!wanted.has(uid)) {
        unsub();
        profileUnsubs.delete(uid);
        profiles.delete(uid);
      }
    }
    for (const uid of wanted) {
      if (profileUnsubs.has(uid)) continue;
      profileUnsubs.set(
        uid,
        subscribeProfile(uid, (data) => {
          if (data) profiles.set(uid, data);
          renderFriends();
        })
      );
    }
  }

  const unsubFriendships = subscribeFriendships(
    me,
    (list) => {
      friendships = list;
      syncProfileListeners();
      render();
    },
    (err) => {
      console.error("Gagal memuat teman:", err);
      say("Gagal memuat daftar teman. Periksa koneksi.");
    }
  );
  const tick = setInterval(renderFriends, 30_000);
  render();

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "friends" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "🤝 Teman" }),
      el("span", { className: "field-hint", text: "Kode temanmu. Bagikan ke teman agar dia bisa menambahkanmu:" }),
      codeBox,
      el("label", { className: "field-label", text: "Tambah teman lewat kode", attrs: { for: "friend-code-input" } }),
      findForm,
      preview,
      notice
    ),
    requestsCard,
    friendsCard
  );
  container.appendChild(page);

  return () => {
    clearInterval(tick);
    unsubFriendships();
    for (const unsub of profileUnsubs.values()) unsub();
  };
}
