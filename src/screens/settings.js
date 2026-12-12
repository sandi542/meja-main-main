import { el, createTopbar } from "../app/dom.js";
import { appState } from "../app/state.js";
import { logout } from "../firebase/auth.js";

export default function renderSettingsScreen(container, { navigate }) {
  const logoutBtn = el("button", {
    className: "btn btn-danger",
    type: "button",
    text: "Keluar Akun",
    on: {
      click: async () => {
        logoutBtn.disabled = true;
        await logout();
      }
    }
  });

  const page = el(
    "main",
    { className: "shell-page" },
    createTopbar({ navigate, active: "settings", showBack: true, backTo: "/home" }),
    el(
      "section",
      { className: "shell-card stack" },
      el("h1", { text: "Pengaturan" }),
      el("p", {
        className: "muted",
        text: `Masuk sebagai ${appState.profile?.displayName || "Pemain"}.`
      }),
      el("div", { className: "row" }, logoutBtn)
    )
  );
  container.appendChild(page);
}
