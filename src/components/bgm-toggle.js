import { isBgmEnabled, toggleBgm, onBgmChange } from "../app/bgm.js";

// Tombol cepat nyala/mati musik latar di pojok kiri bawah (tidak bertabrakan dengan tombol Reaksi).
export function mountBgmToggle() {
  if (document.querySelector(".bgm-toggle")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn bgm-toggle";

  function sync(on) {
    btn.textContent = on ? "🎵" : "🔇";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Matikan musik latar" : "Nyalakan musik latar");
    btn.title = on ? "Musik latar: Nyala" : "Musik latar: Mati";
    btn.classList.toggle("bgm-toggle--off", !on);
  }

  btn.addEventListener("click", () => {
    toggleBgm();
  });

  sync(isBgmEnabled());
  onBgmChange(sync);
  document.body.appendChild(btn);
}
