import "./styles/shell-light.css";
import "./styles/shell-dark.css";
import "./styles/templates/ceria.css";
import "./styles/templates/minimalis.css";
import "./styles/avatar.css";
import "./styles/result-scene.css";
import "./styles/base.css";
import "./styles/home.css";
import "./styles/room.css";
import "./styles/overlays.css";
import "./styles/responsive.css";
import "./styles/presence-toast.css";
import "./styles/confetti.css";
import "./styles/bgm.css";

import "./firebase/init.js";
import { subscribeAuth, ensureUserProfile, updateUserProfile, verifySession } from "./firebase/auth.js";
import { isActiveRoomValid } from "./firebase/rooms.js";
import { startFriendPresence } from "./firebase/friends.js";
import { createRouter, parseRoute } from "./app/router.js";
import { appState, applyShellAppearance } from "./app/state.js";
import { el } from "./app/dom.js";
import { mountCeriaBackground } from "./components/ceria-bg.js";
import { initBgm } from "./app/bgm.js";
import { mountBgmToggle } from "./components/bgm-toggle.js";

applyShellAppearance();
mountCeriaBackground();
initBgm();
mountBgmToggle();

// Tangkap parameter ?room=ABCD dari link undangan
const urlParams = new URLSearchParams(window.location.search);
const invitedRoom = urlParams.get("room");
if (invitedRoom) {
  appState.pendingRoomCode = invitedRoom.trim().toUpperCase();
}

const appContainer = document.getElementById("app");

// Layar dimuat saat dibutuhkan agar halaman pertama (login) lebih ringan.
function lazy(loader) {
  return (container, ctx) => {
    let cleanup = null;
    let cancelled = false;
    loader()
      .then((mod) => {
        if (cancelled) return;
        const result = mod.default(container, ctx);
        if (typeof result === "function") cleanup = result;
      })
      .catch((err) => {
        console.error("Gagal memuat layar:", err);
        if (!cancelled) {
          container.replaceChildren(
            el("main", { className: "shell-page shell-page--narrow" },
              el("section", { className: "shell-card" },
                el("p", { className: "muted", text: "Gagal memuat halaman. Periksa koneksi lalu muat ulang." })))
          );
        }
      });
    return () => {
      cancelled = true;
      if (typeof cleanup === "function") cleanup();
    };
  };
}

function renderLoading() {
  if (!appContainer) return;
  const page = el(
    "main",
    { className: "shell-page shell-page--narrow" },
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "🎲 Meja Main Main" }),
      el("p", { className: "muted", text: "Memuat akun…" })
    )
  );
  appContainer.replaceChildren(page);
}

// Mengambil kode undangan sekali pakai dan membersihkan ?room= dari address bar.
function takePendingRoom() {
  const code = appState.pendingRoomCode;
  if (!code) return null;
  appState.pendingRoomCode = null;
  if (window.location.search) {
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.hash}`);
  }
  return code;
}

// Tujuan setelah masuk: undangan lebih dulu, lalu room aktif, lalu Beranda.
function landingPath() {
  const invited = takePendingRoom();
  if (invited) return `/join/${invited}`;
  if (appState.profile?.activeRoom) return `/room/${appState.profile.activeRoom}`;
  return "/home";
}

if (appContainer) {
  renderLoading();

  const router = createRouter({
    container: appContainer,
    screens: {
      login: lazy(() => import("./screens/login.js")),
      home: lazy(() => import("./screens/home.js")),
      games: lazy(() => import("./screens/games.js")),
      "game-detail": lazy(() => import("./screens/game-detail.js")),
      join: lazy(() => import("./screens/join.js")),
      room: lazy(() => import("./screens/room.js")),
      history: lazy(() => import("./screens/history.js")),
      settings: lazy(() => import("./screens/settings.js")),
      avatar: lazy(() => import("./screens/avatar-editor.js")),
      friends: lazy(() => import("./screens/friends.js")),
      solo: lazy(() => import("./screens/solo.js"))
    },
    onBeforeRender(route) {
      if (!appState.authReady) return null;

      // Pengalihan memakai replaceState agar tidak memicu hashchange (render dua kali).
      if (!appState.user && route.name !== "login") {
        window.history.replaceState(null, "", "#/login");
        return { name: "login", params: {} };
      }

      if (appState.user && route.name === "login") {
        const path = landingPath();
        window.history.replaceState(null, "", `#${path}`);
        return parseRoute(`#${path}`);
      }

      return null;
    }
  });

  let stopFriendPresence = null;

  subscribeAuth(async (user) => {
    // Sesi basi dikeluarkan; onAuthStateChanged lalu terpanggil lagi dengan user null.
    if (user && !(await verifySession(user))) return;
    appState.user = user;

    if (user) {
      try {
        appState.profile = await ensureUserProfile(user);
        applyShellAppearance(appState.profile.settings);
        // Room aktif yang sudah tidak berlaku (dikeluarkan, kedaluwarsa) dibersihkan di sini.
        const active = appState.profile.activeRoom;
        if (active && !(await isActiveRoomValid(active, user.uid))) {
          appState.profile.activeRoom = null;
          updateUserProfile(user.uid, { activeRoom: null }).catch(() => {});
        }
      } catch (err) {
        console.error("Gagal memuat profil pemain:", err);
        appState.profile = {
          displayName: user.displayName || "Pemain",
          photoURL: user.photoURL || "",
          settings: { theme: "light", template: "ceria", sound: true },
          activeRoom: null,
          avatar: null
        };
      }
    } else {
      appState.profile = null;
      applyShellAppearance({ theme: "light", template: "ceria" });
    }

    appState.authReady = true;

    // Status online untuk teman (SPEC 3.11) berjalan selama pemain masuk.
    stopFriendPresence?.();
    stopFriendPresence = user ? startFriendPresence(user.uid) : null;

    if (!user) {
      router.navigate("/login");
    } else if (appState.pendingRoomCode || !window.location.hash || window.location.hash === "#/login") {
      router.navigate(landingPath());
    } else {
      router.render();
    }
  });
}
