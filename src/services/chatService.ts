import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, isAdminEmail, OperationType } from '../firebase';
import { StaffDirectoryProfile, StaffRole } from '../types/access';
import {
  ChatChannel,
  ChatMessage,
  ChatMessageStatus,
  LiveChatMessengerConfig,
} from '../types/chat';
import { clampText, createSafeId, getTimestampMillis } from '../utils/common';

export const DEFAULT_MESSENGER_URL = 'https://m.me/amaraa1112';

export async function fetchTelegramStatus(user: User): Promise<boolean> {
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/notifications/telegram-status', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { configured?: boolean };
    return Boolean(data.configured);
  } catch {
    return false;
  }
}

async function notifyTelegramAlert(params: {
  user: User;
  channel: ChatChannel;
  senderName: string;
  senderDepartment: string;
  text: string;
}): Promise<void> {
  if (params.channel !== 'bug' && params.channel !== 'feedback') return;
  try {
    const token = await params.user.getIdToken();
    await fetch('/api/notifications/telegram', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        channel: params.channel,
        senderName: params.senderName,
        senderDepartment: params.senderDepartment,
        text: params.text,
      }),
    });
  } catch {
    // Optional Telegram webhook must never block chat delivery
  }
}

export function subscribeChatMessages(
  onMessages: (messages: ChatMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    query(
      collection(db, 'chatMessages'),
      orderBy('createdAt', 'desc'),
      limit(150)
    ),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as ChatMessage);
      rows.sort(
        (a, b) =>
          getTimestampMillis(a.createdAt, Date.now()) -
          getTimestampMillis(b.createdAt, Date.now())
      );
      onMessages(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'chatMessages');
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          return;
        }
        throw wrapped;
      }
    }
  );
}

async function fetchLatestStaffProfile(
  uid: string
): Promise<StaffDirectoryProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'staffDirectory', uid));
    if (snap.exists()) {
      return snap.data() as StaffDirectoryProfile;
    }
  } catch {
    // fallback handled by caller
  }
  return null;
}

function buildChatPayload(params: {
  messageId: string;
  user: User;
  profile: StaffDirectoryProfile | null;
  channel: ChatChannel;
  text: string;
}) {
  const { messageId, user, profile, channel, text } = params;
  const senderName =
    clampText(profile?.fullName || user.displayName || user.email || 'Ажилтан', 80) ||
    'Ажилтан';
  const senderDepartment =
    clampText(profile?.department || 'Нийт нэгж', 100) || 'Нийт нэгж';
  const senderRole: StaffRole =
    profile?.role || (isAdminEmail(user.email) ? 'admin' : 'staff');

  return {
    messageId,
    channel,
    senderUid: user.uid,
    senderName,
    senderDepartment,
    senderRole,
    text,
    status: 'open' as ChatMessageStatus,
    createdAt: serverTimestamp(),
  };
}

export async function sendChatMessage(params: {
  user: User;
  profile: StaffDirectoryProfile | null;
  channel: ChatChannel;
  text: string;
}): Promise<void> {
  const { user, profile, channel, text } = params;
  const safeText = clampText(text, 1000);
  if (safeText.length < 1) {
    throw new Error('Мессежийн утга хоосон байж болохгүй.');
  }

  let resolvedProfile = profile;
  if (!resolvedProfile) {
    resolvedProfile = await fetchLatestStaffProfile(user.uid);
  }

  const messageId = createSafeId('msg', user.uid);
  const payload = buildChatPayload({
    messageId,
    user,
    profile: resolvedProfile,
    channel,
    text: safeText,
  });

  try {
    await setDoc(doc(db, 'chatMessages', messageId), payload);
    void notifyTelegramAlert({
      user,
      channel,
      senderName: payload.senderName,
      senderDepartment: payload.senderDepartment,
      text: safeText,
    });
  } catch (err) {
    // If cached client profile was stale against Firestore staffDirectory, refresh and retry once
    const freshProfile = await fetchLatestStaffProfile(user.uid);
    if (
      freshProfile &&
      (freshProfile.fullName !== payload.senderName ||
        freshProfile.department !== payload.senderDepartment ||
        freshProfile.role !== payload.senderRole)
    ) {
      const retryPayload = buildChatPayload({
        messageId,
        user,
        profile: freshProfile,
        channel,
        text: safeText,
      });
      try {
        await setDoc(doc(db, 'chatMessages', messageId), retryPayload);
        void notifyTelegramAlert({
          user,
          channel,
          senderName: retryPayload.senderName,
          senderDepartment: retryPayload.senderDepartment,
          text: safeText,
        });
        return;
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.CREATE, `chatMessages/${messageId}`);
      }
    }
    handleFirestoreError(err, OperationType.CREATE, `chatMessages/${messageId}`);
  }
}

export async function updateChatMessageStatus(params: {
  messageId: string;
  nextStatus: ChatMessageStatus;
}): Promise<void> {
  const { messageId, nextStatus } = params;
  try {
    await updateDoc(doc(db, 'chatMessages', messageId), {
      status: nextStatus,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `chatMessages/${messageId}`);
  }
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'chatMessages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `chatMessages/${messageId}`);
  }
}

const VALID_FB_URL_REGEX =
  /^https:\/\/(m\.me|www\.facebook\.com|facebook\.com|fb\.com)\/[a-zA-Z0-9_.\-/?=&%]+$/;

const RESERVED_FB_PATHS = new Set([
  'share',
  'sharer.php',
  'watch',
  'groups',
  'events',
  'pages',
  'photo',
  'photos',
  'reel',
  'reels',
  'marketplace',
  'gaming',
  'login',
]);

export function normalizeFacebookMessengerUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  const withoutAt = trimmed.startsWith('@') ? trimmed.slice(1).trim() : trimmed;
  if (/^[a-zA-Z0-9._-]+$/.test(withoutAt)) {
    const url = `https://m.me/${withoutAt}`;
    if (url.length > 200 || !VALID_FB_URL_REGEX.test(url)) {
      throw new Error('Facebook хэрэглэгчийн нэр хэт урт эсвэл буруу тэмдэгттэй байна.');
    }
    return url;
  }

  let candidate = withoutAt;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      'Facebook эсвэл m.me холбоос буруу байна. Ж: https://m.me/username эсвэл username'
    );
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host !== 'm.me' &&
    host !== 'www.facebook.com' &&
    host !== 'facebook.com' &&
    host !== 'fb.com' &&
    host !== 'm.facebook.com'
  ) {
    throw new Error(
      'Зөвхөн Facebook эсвэл Messenger (m.me / facebook.com) холбоос оруулна уу.'
    );
  }

  const normalizedHost = host === 'm.facebook.com' ? 'www.facebook.com' : host;
  let normalizedUrl = `https://${normalizedHost}${parsed.pathname}${parsed.search}`;

  if (normalizedHost !== 'm.me') {
    if (parsed.pathname === '/profile.php') {
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^\d+$/.test(idParam)) {
        normalizedUrl = `https://m.me/${idParam}`;
      }
    } else {
      const singleSegMatch = parsed.pathname.match(/^\/([a-zA-Z0-9._-]+)\/?$/);
      if (
        singleSegMatch &&
        !RESERVED_FB_PATHS.has(singleSegMatch[1].toLowerCase())
      ) {
        normalizedUrl = `https://m.me/${singleSegMatch[1]}`;
      }
    }
  }

  if (normalizedUrl.length > 200 || !VALID_FB_URL_REGEX.test(normalizedUrl)) {
    throw new Error(
      'Facebook холбоос 200 тэмдэгтээс бага бөгөөд зөв форматтай байх ёстой.'
    );
  }
  return normalizedUrl;
}

export function subscribeMessengerConfig(
  onConfig: (config: LiveChatMessengerConfig | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'appSettings/liveChat';
  return onSnapshot(
    doc(db, 'appSettings', 'liveChat'),
    (snap) => {
      if (!snap.exists()) {
        onConfig(null);
        return;
      }
      onConfig(snap.data() as LiveChatMessengerConfig);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          return;
        }
        throw wrapped;
      }
    }
  );
}

export async function saveMessengerConfig(params: {
  user: User;
  rawInput: string;
  label?: string;
}): Promise<string> {
  const normalizedUrl = normalizeFacebookMessengerUrl(params.rawInput);
  const cleanLabel = clampText(params.label || '', 60);
  const path = 'appSettings/liveChat';
  const payload: Record<string, unknown> = {
    settingId: 'liveChat',
    messengerUrl: normalizedUrl,
    updatedByUid: params.user.uid,
    updatedAt: serverTimestamp(),
  };
  if (cleanLabel) {
    payload.messengerLabel = cleanLabel;
  }

  try {
    await setDoc(doc(db, 'appSettings', 'liveChat'), payload);
    return normalizedUrl;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
