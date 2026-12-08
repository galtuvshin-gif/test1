import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, isAdminEmail } from '../firebase';
import {
  AccessAcceptanceLog,
  ActivityNotification,
  StaffDirectoryProfile,
  StaffPrivateContact,
  hasInventoryPermission,
} from '../types/access';
import {
  ChatChannel,
  ChatMessage,
  ChatMessageStatus,
  LiveChatMessengerConfig,
} from '../types/chat';
import { getTimestampMillis } from '../utils/common';
import {
  fetchOwnStaffRecord,
  signOutUser,
  subscribeAccessRegistry,
} from '../services/accessRegistry';
import {
  deleteChatMessage,
  saveMessengerConfig,
  sendChatMessage,
  subscribeChatMessages,
  subscribeMessengerConfig,
  updateChatMessageStatus,
} from '../services/chatService';

export function useAppRealtimeState() {
  const [hasAcceptedNotice, setHasAcceptedNotice] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [ownProfile, setOwnProfile] = useState<StaffDirectoryProfile | null>(null);
  const [ownPrivate, setOwnPrivate] = useState<StaffPrivateContact | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [directoryList, setDirectoryList] = useState<StaffDirectoryProfile[]>([]);
  const [privateContactList, setPrivateContactList] = useState<StaffPrivateContact[]>([]);
  const [acceptanceLogs, setAcceptanceLogs] = useState<AccessAcceptanceLog[]>([]);
  const [activityNotifications, setActivityNotifications] = useState<
    ActivityNotification[]
  >([]);
  const [readNotifIds, setReadNotifIds] = useState<Set<string>>(new Set());
  const [liveToasts, setLiveToasts] = useState<ActivityNotification[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messengerConfig, setMessengerConfig] =
    useState<LiveChatMessengerConfig | null>(null);
  const [lastSeenChatMs, setLastSeenChatMs] = useState<number>(0);

  const hasLoadedInitialNotifsRef = useRef<boolean>(false);
  const subscriptionStartedAtRef = useRef<number>(Date.now());
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const clearToastTimers = useCallback(() => {
    toastTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    toastTimersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => clearToastTimers();
  }, [clearToastTimers]);

  const isAdmin = Boolean(
    authUser && authUser.emailVerified && isAdminEmail(authUser.email)
  );
  const canViewInventory = hasInventoryPermission(ownProfile, isAdmin);

  const visibleActivityNotifications = useMemo(
    () =>
      canViewInventory
        ? activityNotifications
        : activityNotifications.filter((n) => n.module !== 'Тооллого'),
    [canViewInventory, activityNotifications]
  );

  const visibleToasts = useMemo(
    () =>
      canViewInventory
        ? liveToasts
        : liveToasts.filter((n) => n.module !== 'Тооллого'),
    [canViewInventory, liveToasts]
  );

  const unreadNotifCount = useMemo(
    () =>
      visibleActivityNotifications.filter((n) => !readNotifIds.has(n.eventId))
        .length,
    [visibleActivityNotifications, readNotifIds]
  );

  useEffect(() => {
    if (!authUser) {
      setReadNotifIds(new Set());
      setLastSeenChatMs(0);
      return;
    }
    try {
      const savedChatSeen = Number(
        localStorage.getItem(`dmp_chat_seen_${authUser.uid}`) || '0'
      );
      setLastSeenChatMs(Number.isFinite(savedChatSeen) ? savedChatSeen : 0);

      const raw = localStorage.getItem(`dmp_read_notifs_${authUser.uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) {
          setReadNotifIds(new Set(parsed));
          return;
        }
      }
      setReadNotifIds(new Set());
    } catch {
      setReadNotifIds(new Set());
    }
  }, [authUser]);

  const unreadChatCount = useMemo(() => {
    if (!authUser) return 0;
    return chatMessages.filter(
      (m) =>
        m.senderUid !== authUser.uid &&
        getTimestampMillis(m.createdAt, 0) > lastSeenChatMs
    ).length;
  }, [authUser, chatMessages, lastSeenChatMs]);

  const openIssueCount = useMemo(
    () =>
      chatMessages.filter(
        (m) =>
          (m.channel === 'bug' || m.channel === 'feedback') &&
          m.status === 'open'
      ).length,
    [chatMessages]
  );

  const markChatSeen = useCallback(() => {
    if (!authUser) return;
    const latestMsgMs = chatMessages.reduce(
      (max, m) => Math.max(max, getTimestampMillis(m.createdAt, 0)),
      Date.now()
    );
    setLastSeenChatMs(latestMsgMs);
    try {
      localStorage.setItem(`dmp_chat_seen_${authUser.uid}`, String(latestMsgMs));
    } catch {
      // ignore storage limits
    }
  }, [authUser, chatMessages]);

  const persistReadIds = useCallback(
    (nextSet: Set<string>) => {
      if (!authUser) return;
      try {
        localStorage.setItem(
          `dmp_read_notifs_${authUser.uid}`,
          JSON.stringify(Array.from(nextSet).slice(-300))
        );
      } catch {
        // ignore storage limits
      }
    },
    [authUser]
  );

  const markNotifRead = useCallback(
    (eventId: string) => {
      setReadNotifIds((prev) => {
        if (prev.has(eventId)) return prev;
        const next = new Set(prev);
        next.add(eventId);
        persistReadIds(next);
        return next;
      });
    },
    [persistReadIds]
  );

  const markAllNotifsRead = useCallback(() => {
    setReadNotifIds((prev) => {
      const next = new Set(prev);
      visibleActivityNotifications.forEach((n) => next.add(n.eventId));
      persistReadIds(next);
      return next;
    });
  }, [visibleActivityNotifications, persistReadIds]);

  const dismissToast = useCallback((eventId: string) => {
    const timerId = toastTimersRef.current.get(eventId);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(eventId);
    }
    setLiveToasts((prev) => prev.filter((t) => t.eventId !== eventId));
  }, []);

  // Firebase Auth listener & initial own profile lookup
  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setHasAcceptedNotice(false);
        setOwnProfile(null);
        setOwnPrivate(null);
        setDirectoryList([]);
        setPrivateContactList([]);
        setAcceptanceLogs([]);
        setActivityNotifications([]);
        setLiveToasts([]);
        setChatMessages([]);
        setChatError(null);
        setMessengerConfig(null);
        clearToastTimers();
        hasLoadedInitialNotifsRef.current = false;
        seenNotifIdsRef.current = new Set();
        return;
      }
      setProfileLoading(true);
      void fetchOwnStaffRecord(user.uid)
        .then(({ profile, privateContact }) => {
          if (!active) return;
          setOwnProfile(profile);
          setOwnPrivate(privateContact);
        })
        .finally(() => {
          if (active) setProfileLoading(false);
        });
    });
    return () => {
      active = false;
      unsub();
    };
  }, [clearToastTimers]);

  // Subscribe to staff directory, acceptances, live activity notifications, and live chat
  useEffect(() => {
    if (!authReady || !authUser || !hasAcceptedNotice) {
      return;
    }
    hasLoadedInitialNotifsRef.current = false;
    subscriptionStartedAtRef.current = Date.now();
    seenNotifIdsRef.current = new Set();

    const unsubRegistry = subscribeAccessRegistry({
      uid: authUser.uid,
      isAdmin,
      onDirectory: (items) => {
        setDirectoryList(items);
        const me = items.find((i) => i.uid === authUser.uid) || null;
        if (me) setOwnProfile(me);
      },
      onPrivateContacts: (items) => {
        setPrivateContactList(items);
        const mePriv = items.find((i) => i.uid === authUser.uid) || null;
        if (mePriv) setOwnPrivate(mePriv);
      },
      onAcceptanceLogs: setAcceptanceLogs,
      onActivityNotifications: (items, meta) => {
        setActivityNotifications(items);
        if (!hasLoadedInitialNotifsRef.current) {
          items.forEach((it) => seenNotifIdsRef.current.add(it.eventId));
          if (!meta?.fromCache) {
            hasLoadedInitialNotifsRef.current = true;
          }
          return;
        }
        if (meta?.hasPendingWrites) {
          items.forEach((it) => seenNotifIdsRef.current.add(it.eventId));
          return;
        }
        const newlyArrived: ActivityNotification[] = [];
        const cutoffMs = subscriptionStartedAtRef.current + 1500;
        items.forEach((it) => {
          const isNew = !seenNotifIdsRef.current.has(it.eventId);
          seenNotifIdsRef.current.add(it.eventId);
          if (!isNew) return;
          if (it.actorUid === authUser.uid) return;
          if (getTimestampMillis(it.createdAt) <= cutoffMs) return;
          newlyArrived.push(it);
        });
        if (newlyArrived.length > 0) {
          const topTwo = newlyArrived.slice(0, 2);
          setLiveToasts((prev) => [...topTwo, ...prev].slice(0, 3));
          topTwo.forEach((ev) => {
            const existingTimer = toastTimersRef.current.get(ev.eventId);
            if (existingTimer !== undefined) {
              window.clearTimeout(existingTimer);
            }
            const timerId = window.setTimeout(() => {
              toastTimersRef.current.delete(ev.eventId);
              setLiveToasts((prev) =>
                prev.filter((t) => t.eventId !== ev.eventId)
              );
            }, 4500);
            toastTimersRef.current.set(ev.eventId, timerId);
          });
        }
      },
    });
    const unsubChat = subscribeChatMessages(
      (rows) => {
        setChatError(null);
        setChatMessages(rows);
      },
      (err) => {
        setChatError(
          err.message.includes('permission') || err.message.includes('insufficient')
            ? 'Live чатын зурвасуудыг унших эрх баталгаажуулахад алдаа гарлаа. Хуудсаа дахин ачаална уу.'
            : 'Live чаттай холбогдоход алдаа гарлаа.'
        );
      }
    );
    const unsubMessenger = subscribeMessengerConfig(
      (cfg) => setMessengerConfig(cfg),
      () => {
        // Silently ignore if config document has not been created yet
      }
    );
    return () => {
      unsubRegistry();
      unsubChat();
      unsubMessenger();
      hasLoadedInitialNotifsRef.current = false;
      seenNotifIdsRef.current = new Set();
    };
  }, [authReady, authUser, hasAcceptedNotice, isAdmin]);

  const handleSendChatMessage = useCallback(
    async (channel: ChatChannel, text: string) => {
      if (!authUser) return;
      await sendChatMessage({
        user: authUser,
        profile: ownProfile,
        channel,
        text,
      });
    },
    [authUser, ownProfile]
  );

  const handleToggleChatStatus = useCallback(
    async (messageId: string, nextStatus: ChatMessageStatus) => {
      if (!isAdmin) return;
      await updateChatMessageStatus({ messageId, nextStatus });
    },
    [isAdmin]
  );

  const handleDeleteChatMessage = useCallback(async (messageId: string) => {
    await deleteChatMessage(messageId);
  }, []);

  const handleSaveMessengerConfig = useCallback(
    async (rawInput: string, label?: string): Promise<string> => {
      if (!authUser || !isAdmin) {
        throw new Error('Зөвхөн админ Facebook холбоосыг тохируулах эрхтэй.');
      }
      return saveMessengerConfig({
        user: authUser,
        rawInput,
        label,
      });
    },
    [authUser, isAdmin]
  );

  const handleAcceptNotice = useCallback(
    (payload: {
      profile: StaffDirectoryProfile;
      privateContact: StaffPrivateContact;
    }) => {
      setOwnProfile(payload.profile);
      setOwnPrivate(payload.privateContact);
      setHasAcceptedNotice(true);
    },
    []
  );

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setHasAcceptedNotice(false);
  }, []);

  return {
    hasAcceptedNotice,
    authReady,
    authUser,
    ownProfile,
    ownPrivate,
    profileLoading,
    directoryList,
    privateContactList,
    acceptanceLogs,
    readNotifIds,
    chatMessages,
    chatError,
    messengerConfig,
    isAdmin,
    canViewInventory,
    visibleActivityNotifications,
    visibleToasts,
    unreadNotifCount,
    unreadChatCount,
    openIssueCount,
    markChatSeen,
    markNotifRead,
    markAllNotifsRead,
    dismissToast,
    handleSendChatMessage,
    handleToggleChatStatus,
    handleDeleteChatMessage,
    handleSaveMessengerConfig,
    handleAcceptNotice,
    handleSignOut,
  };
}
