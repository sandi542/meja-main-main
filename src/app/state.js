// State aplikasi sederhana yang dibagi antar layar.
export const appState = {
  user: null,
  profile: null,
  pendingRoomCode: null,
  // Pengaturan terakhir dari Detail game untuk Main sendiri: { gameId, values }
  soloSettings: null,
  authReady: false
};

// Template tampilan yang tersedia (nilai `settings.template`); yang pertama adalah bawaan.
export const SHELL_TEMPLATES = [
  { id: "ceria", label: "Ceria (bawaan)" },
  { id: "minimalis", label: "Minimalis Modern" }
];

export function safeTemplate(value) {
  return SHELL_TEMPLATES.some((t) => t.id === value) ? value : SHELL_TEMPLATES[0].id;
}

export function applyShellAppearance(settings) {
  const theme = settings?.theme === "dark" ? "dark" : "light";
  const template = safeTemplate(settings?.template);
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-template", template);
}
