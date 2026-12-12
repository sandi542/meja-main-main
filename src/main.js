import "./styles/shell-light.css";
import "./styles/shell-dark.css";
import "./styles/templates/ceria.css";
import "./styles/base.css";
import { isEmulatorMode } from "./firebase/init.js";

const appContainer = document.getElementById("app");

if (appContainer) {
  const page = document.createElement("main");
  page.className = "shell-page shell-page--narrow";

  const card = document.createElement("section");
  card.className = "shell-card stack";

  const heading = document.createElement("h1");
  heading.textContent = "Meja Main Main";

  const status = document.createElement("p");
  status.className = "muted";
  status.textContent = isEmulatorMode
    ? "Terhubung ke Firebase Emulator lokal (mode pengembangan)."
    : "Terhubung ke Firebase produksi.";

  card.append(heading, status);
  page.append(card);
  appContainer.replaceChildren(page);
}
