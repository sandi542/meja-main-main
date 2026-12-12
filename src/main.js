import { isEmulatorMode } from "./firebase/init.js";

const appContainer = document.getElementById("app");

if (appContainer) {
  const heading = document.createElement("h1");
  heading.textContent = "Meja Main Main";

  const status = document.createElement("p");
  status.textContent = isEmulatorMode
    ? "Terhubung ke Firebase Emulator lokal (mode pengembangan)."
    : "Terhubung ke Firebase produksi.";

  appContainer.replaceChildren(heading, status);
}
