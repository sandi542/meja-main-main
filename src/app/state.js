// State aplikasi sederhana yang dibagi antar layar.
export const appState = {
  user: null,
  profile: null,
  pendingRoomCode: null,
  authReady: false
};

export function applyShellAppearance(settings) {
  const theme = settings?.theme === "dark" ? "dark" : "light";
  const template = settings?.template || "ceria";
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-template", template);
}
