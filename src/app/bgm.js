// Pemutar musik latar (BGM) playlist bergantian: bgm-2 -> bgm-3 -> bgm-1 -> berulang.
// Preferensi disimpan di localStorage per perangkat agar mudah dimatikan saat video call.

export const BGM_PLAYLIST = [
  "/audio/bgm-2.mp3",
  "/audio/bgm-3.mp3",
  "/audio/bgm-1.mp3"
];

export const BGM_STORAGE_KEY = "meja-main-bgm";
export const BGM_VOLUME = 0.25;

let enabled = true;
let trackIndex = 0;
let audio = null;
let initialized = false;
let waitingForGesture = false;
let errorStreak = 0;
const listeners = new Set();

export function nextTrackIndex(current, total = BGM_PLAYLIST.length) {
  return (current + 1) % total;
}

function readStoredEnabled() {
  try {
    const raw = window.localStorage.getItem(BGM_STORAGE_KEY);
    return raw === "off" ? false : true;
  } catch {
    return true;
  }
}

function writeStoredEnabled(val) {
  try {
    window.localStorage.setItem(BGM_STORAGE_KEY, val ? "on" : "off");
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi browser (mis. mode privat ketat)
  }
}

function notify() {
  for (const fn of listeners) fn(enabled);
}

function loadCurrentTrack() {
  if (!audio) return;
  const src = BGM_PLAYLIST[trackIndex];
  if (audio.getAttribute("src") !== src) {
    audio.setAttribute("src", src);
  }
}

function tryPlay() {
  if (!audio || !enabled || document.hidden) return;
  loadCurrentTrack();
  const promise = audio.play();
  if (promise && typeof promise.catch === "function") {
    promise
      .then(() => {
        waitingForGesture = false;
        errorStreak = 0;
      })
      .catch(() => {
        // Browser menahan autoplay sebelum interaksi pertama pengguna
        waitingForGesture = true;
      });
  }
}

function onFirstGesture() {
  if (!waitingForGesture || !enabled) return;
  tryPlay();
}

export function isBgmEnabled() {
  return enabled;
}

export function setBgmEnabled(next) {
  enabled = Boolean(next);
  writeStoredEnabled(enabled);

  if (audio) {
    if (enabled) {
      errorStreak = 0;
      tryPlay();
    } else {
      waitingForGesture = false;
      audio.pause();
    }
  }

  notify();
}

export function toggleBgm() {
  setBgmEnabled(!enabled);
  return enabled;
}

export function onBgmChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function initBgm() {
  if (initialized || typeof window === "undefined" || typeof Audio === "undefined") return;
  initialized = true;
  enabled = readStoredEnabled();

  audio = new Audio();
  audio.volume = BGM_VOLUME;
  audio.preload = "none";

  audio.addEventListener("ended", () => {
    trackIndex = nextTrackIndex(trackIndex);
    errorStreak = 0;
    tryPlay();
  });

  audio.addEventListener("error", () => {
    errorStreak += 1;
    if (errorStreak < BGM_PLAYLIST.length && enabled) {
      trackIndex = nextTrackIndex(trackIndex);
      tryPlay();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!audio) return;
    if (document.hidden) {
      audio.pause();
    } else if (enabled) {
      tryPlay();
    }
  });

  window.addEventListener("pointerdown", onFirstGesture, { passive: true });
  window.addEventListener("keydown", onFirstGesture, { passive: true });

  if (enabled) {
    tryPlay();
  }
}
