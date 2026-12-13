// Security, Sanitization, PIN Hashing & Room-Scoped Encryption Utilities

const APP_SALT = 'CodexComplexity::StealthDSA::v1';

/**
 * Strip unsafe HTML characters / control codes while preserving clean readable text.
 */
export function sanitizeText(value = '') {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .trim();
}

export function sanitizeHandle(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 16);
}

export function sanitizeRoomName(value = '') {
  // Preserve exact spaces (including single space " "), casing, numbers, and symbols
  return String(value)
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .slice(0, 64);
}

/**
 * Exact Room Key Generator (Strict Case & Space Matching via UTF-8 Base64).
 */
export function getExactRoomKey(roomId) {
  try {
    return 'room_' + btoa(unescape(encodeURIComponent(roomId))).replace(/[=+/]/g, (c) =>
      c === '=' ? '' : c === '+' ? '-' : '_'
    );
  } catch {
    return 'room_' + String(roomId).replace(/[^a-zA-Z0-9_-]/g, '_');
  }
}

export function deriveUidFromEmail(email = '') {
  const clean = String(email).trim().toLowerCase();
  if (!clean) return 'UID-PENDING';
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = ((hash << 5) - hash) + clean.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).toUpperCase().padStart(6, '0').slice(0, 6);
  return `UID-${hex}`;
}

/**
 * Hash a 4-digit PIN using SHA-256 (with deterministic fallback).
 */
export async function hashPin(pin, scopeId = 'local') {
  const input = `${APP_SALT}::${scopeId}::${String(pin)}`;
  try {
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fb_${(h1 >>> 0).toString(16)}`;
}

export async function verifyPin(pin, storedHash, scopeId = 'local') {
  if (!storedHash) return false;
  const computed = await hashPin(pin, scopeId);
  return computed === storedHash;
}

/**
 * Derive an AES-GCM 256-bit key for a specific room key.
 */
async function deriveRoomAesKey(roomKey) {
  const material = new TextEncoder().encode(`${APP_SALT}::${roomKey}`);
  const digest = await window.crypto.subtle.digest('SHA-256', material);
  return window.crypto.subtle.importKey(
    'raw',
    digest,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encrypt message payload JSON before persistence/transport.
 */
export async function encryptPayload(payloadObj, roomKey) {
  const plaintext = JSON.stringify(payloadObj);
  try {
    if (window.crypto?.subtle && window.crypto?.getRandomValues) {
      const key = await deriveRoomAesKey(roomKey);
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(plaintext);
      const cipherBuf = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        encoded
      );
      return {
        v: 1,
        alg: 'AES-GCM',
        iv: bytesToBase64(iv),
        data: bytesToBase64(new Uint8Array(cipherBuf))
      };
    }
  } catch {
    // Fallback below for insecure non-HTTPS LAN origins
  }
  const utf8Bytes = new TextEncoder().encode(plaintext);
  const keyBytes = new TextEncoder().encode(`${APP_SALT}::${roomKey}`);
  const masked = utf8Bytes.map((b, idx) => b ^ keyBytes[idx % keyBytes.length]);
  return {
    v: 1,
    alg: 'XOR-UTF8',
    data: bytesToBase64(masked)
  };
}

/**
 * Decrypt message payload back to plain object for authorized room members.
 */
export async function decryptPayload(encryptedEnvelope, roomKey) {
  if (!encryptedEnvelope || !encryptedEnvelope.data) return null;
  try {
    if (encryptedEnvelope.alg === 'AES-GCM' && window.crypto?.subtle) {
      const key = await deriveRoomAesKey(roomKey);
      const iv = base64ToBytes(encryptedEnvelope.iv);
      const cipherBytes = base64ToBytes(encryptedEnvelope.data);
      const plainBuf = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        cipherBytes
      );
      return JSON.parse(new TextDecoder().decode(plainBuf));
    }
    if (encryptedEnvelope.alg === 'XOR-UTF8') {
      const masked = base64ToBytes(encryptedEnvelope.data);
      const keyBytes = new TextEncoder().encode(`${APP_SALT}::${roomKey}`);
      const unmasked = masked.map((b, idx) => b ^ keyBytes[idx % keyBytes.length]);
      return JSON.parse(new TextDecoder().decode(unmasked));
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Format WhatsApp-style date header from a timestamp (ms).
 */
export function formatDateHeader(ts) {
  if (!ts) return 'Today';
  const msgDate = new Date(ts);
  if (Number.isNaN(msgDate.getTime())) return 'Today';

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMsg = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfMsg) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return msgDate.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimeShort(ts = Date.now()) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatLastSeen(ts) {
  if (!ts) return 'Offline';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return 'Offline';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  if (sameDay) return `Last seen today at ${timeStr}`;
  return `Last seen ${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} at ${timeStr}`;
}
