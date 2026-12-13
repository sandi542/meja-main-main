// Logika murni fitur teman (SPEC 3.11): tanpa Firebase agar bisa dites.

export const FRIEND_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const FRIEND_CODE_LENGTH = 6;
export const ONLINE_WINDOW_MS = 150 * 1000;
export const INVITE_TTL_MS = 10 * 60 * 1000;

// ID dokumen pertemanan: dua uid diurutkan agar pasangan yang sama selalu satu dokumen.
export function pairId(a, b) {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

export function otherUid(friendship, me) {
  return (friendship.uids || []).find((uid) => uid !== me) || null;
}

export function generateFriendCode(randomInt) {
  let code = "";
  for (let i = 0; i < FRIEND_CODE_LENGTH; i += 1) {
    code += FRIEND_CODE_ALPHABET[randomInt(FRIEND_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeFriendCode(input) {
  const code = String(input || "").trim().toUpperCase().replace(/\s+/g, "");
  const valid = code.length === FRIEND_CODE_LENGTH && [...code].every((ch) => FRIEND_CODE_ALPHABET.includes(ch));
  return valid ? code : null;
}

// "none" | "sent" (aku meminta) | "received" (aku diminta) | "friend"
export function friendStatus(friendship, me) {
  if (!friendship) return "none";
  if (friendship.status === "accepted") return "friend";
  return friendship.from === me ? "sent" : "received";
}

export function isOnline(lastSeenMs, nowMs) {
  return Boolean(lastSeenMs) && nowMs - lastSeenMs < ONLINE_WINDOW_MS;
}

// Undangan room yang masih berlaku untukku (dikirim teman, belum lewat 10 menit).
export function activeInvites(friendships, me, nowMs, toMillis) {
  return friendships
    .filter((f) => f.status === "accepted" && f.invite && f.invite.from !== me)
    .filter((f) => nowMs - toMillis(f.invite.at) < INVITE_TTL_MS)
    .map((f) => ({ id: f.id, fromUid: f.invite.from, room: f.invite.room, name: f.names?.[f.invite.from] || "Teman" }));
}

export function presenceLabel(lastSeenMs, inRoom, nowMs) {
  if (!isOnline(lastSeenMs, nowMs)) return "⚪ Offline";
  return inRoom ? "🎲 Sedang di room" : "🟢 Online";
}
