import "./styles/shell-light.css";
import "./styles/shell-dark.css";
import "./styles/templates/ceria.css";
import "./styles/base.css";
import "./styles/home.css";
import "./styles/room.css";
import "./styles/overlays.css";
import "./styles/responsive.css";
import "./styles/presence-toast.css";
import "./styles/confetti.css";

import "./firebase/init.js";
import { subscribeAuth, ensureUserProfile } from "./firebase/auth.js";
import { createRouter } from "./app/router.js";
import { appState, applyShellAppearance } from "./app/state.js";
import { el } from "./app/dom.js";

import renderLoginScreen from "./screens/login.js";
import renderHomeScreen from "./screens/home.js";
import renderGameDetailScreen from "./screens/game-detail.js";
import renderJoinScreen from "./screens/join.js";
import renderRoomScreen from "./screens/room.js";
import renderHistoryScreen from "./screens/history.js";
import renderSettingsScreen from "./screens/settings.js";

applyShellAppearance();

// Tangkap parameter ?room=ABCD dari link undangan
const urlParams = new URLSearchParams(window.location.search);
const invitedRoom = urlParams.get("room");
if (invitedRoom) {
  appState.pendingRoomCode = invitedRoom.trim().toUpperCase();
}

const appContainer = document.getElementById("app");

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

if (appContainer) {
  renderLoading();

  const router = createRouter({
    container: appContainer,
    screens: {
      login: renderLoginScreen,
      home: renderHomeScreen,
      "game-detail": renderGameDetailScreen,
      join: renderJoinScreen,
      room: renderRoomScreen,
      history: renderHistoryScreen,
      settings: renderSettingsScreen
    },
    onBeforeRender(route) {
      if (!appState.authReady) return null;

      if (!appState.user && route.name !== "login") {
        window.location.hash = "#/login";
        return { name: "login", params: {} };
      }

      if (appState.user && route.name === "login") {
        if (appState.profile?.activeRoom) {
          const code = appState.profile.activeRoom;
          window.location.hash = `#/room/${code}`;
          return { name: "room", params: { code } };
        }
        if (appState.pendingRoomCode) {
          const code = appState.pendingRoomCode;
          appState.pendingRoomCode = null;
          window.location.hash = `#/join/${code}`;
          return { name: "join", params: { code } };
        }
        window.location.hash = "#/home";
        return { name: "home", params: {} };
      }

      return null;
    }
  });

  subscribeAuth(async (user) => {
    appState.user = user;

    if (user) {
      try {
        appState.profile = await ensureUserProfile(user);
        applyShellAppearance(appState.profile.settings);
      } catch (err) {
        console.error("Gagal memuat profil pemain:", err);
        appState.profile = {
          displayName: user.displayName || "Pemain",
          photoURL: user.photoURL || "",
          settings: { theme: "light", template: "ceria", sound: true },
          activeRoom: null
        };
      }
    } else {
      appState.profile = null;
      applyShellAppearance({ theme: "light", template: "ceria" });
    }

    appState.authReady = true;

    if (!user) {
      router.navigate("/login");
    } else if (!window.location.hash || window.location.hash === "#/login") {
      if (appState.profile?.activeRoom) {
        router.navigate(`/room/${appState.profile.activeRoom}`);
      } else if (appState.pendingRoomCode) {
        const code = appState.pendingRoomCode;
        appState.pendingRoomCode = null;
        router.navigate(`/join/${code}`);
      } else {
        router.navigate("/home");
      }
    } else {
      router.render();
    }
  });
}
