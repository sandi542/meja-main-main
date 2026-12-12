import "./styles/shell-light.css";
import "./styles/shell-dark.css";
import "./styles/templates/ceria.css";
import "./styles/base.css";

import "./firebase/init.js";
import { createRouter } from "./app/router.js";
import { appState, applyShellAppearance } from "./app/state.js";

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
if (appContainer) {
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
    }
  });

  if (!window.location.hash) {
    if (appState.pendingRoomCode) {
      router.navigate(`/join/${appState.pendingRoomCode}`);
    } else {
      router.navigate("/login");
    }
  } else {
    router.render();
  }
}
