import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  MessageSquarePlus,
  Send,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { STAFF_ROLE_LABELS, StaffDirectoryProfile } from '../types/access';
import {
  CHAT_CHANNELS,
  ChatChannel,
  ChatMessage,
  ChatMessageStatus,
  LiveChatMessengerConfig,
} from '../types/chat';

import {
  DEFAULT_MESSENGER_URL,
  fetchTelegramStatus,
} from '../services/chatService';

interface HomeLiveChatProps {
  messages: ChatMessage[];
  subscriptionError?: string | null;
  messengerConfig?: LiveChatMessengerConfig | null;
  unreadChatCount?: number;
  openIssueCount?: number;
  currentUser: User;
  currentStaff: StaffDirectoryProfile | null;
  isAdmin: boolean;
  onMarkChatSeen?: () => void;
  onSendMessage: (channel: ChatChannel, text: string) => Promise<void>;
  onToggleStatus: (
    messageId: string,
    nextStatus: ChatMessageStatus
  ) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onSaveMessengerConfig?: (rawInput: string, label?: string) => Promise<string>;
}

function formatFriendlyChatError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let inner = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      inner = parsed.error;
    }
  } catch {
    // plain text message
  }
  const lower = inner.toLowerCase();
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return 'Чат бичих эсвэл унших эрх баталгаажуулахад алдаа гарлаа. Хуудсаа дахин ачаалж, бүртгэлээ шалгана уу.';
  }
  return inner || fallback;
}

function formatMessageTime(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') {
    return 'Саяхан';
  }
  const d = ts.toDate();
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return `${hh}:${min}`;
  }
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${mm}.${dd} ${hh}:${min}`;
}

function getChannelIcon(channel: ChatChannel) {
  if (channel === 'bug') {
    return <AlertTriangle className="w-3.5 h-3.5 shrink-0" />;
  }
  if (channel === 'feedback') {
    return <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />;
  }
  return <MessageSquare className="w-3.5 h-3.5 shrink-0" />;
}

export const HomeLiveChat: React.FC<HomeLiveChatProps> = ({
  messages,
  subscriptionError,
  messengerConfig,
  unreadChatCount = 0,
  openIssueCount = 0,
  currentUser,
  currentStaff,
  isAdmin,
  onMarkChatSeen,
  onSendMessage,
  onToggleStatus,
  onDeleteMessage,
  onSaveMessengerConfig,
}) => {
  const [activeChannel, setActiveChannel] = useState<ChatChannel>('general');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>(
    'all'
  );
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showFbSetup, setShowFbSetup] = useState(false);
  const [fbInput, setFbInput] = useState('');
  const [fbLabelInput, setFbLabelInput] = useState('');
  const [fbSaving, setFbSaving] = useState(false);
  const [fbFeedback, setFbFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [messengerCopyHint, setMessengerCopyHint] = useState<string | null>(null);
  const [telegramConfigured, setTelegramConfigured] = useState<boolean | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);

  const activeMessengerUrl =
    messengerConfig === undefined || messengerConfig === null
      ? DEFAULT_MESSENGER_URL
      : (messengerConfig.messengerUrl || '').trim();
  const activeMessengerLabel =
    (messengerConfig?.messengerLabel || '').trim() || 'FB Messenger-ээр бичих';

  useEffect(() => {
    setFbInput(
      messengerConfig === undefined || messengerConfig === null
        ? DEFAULT_MESSENGER_URL
        : messengerConfig.messengerUrl || ''
    );
    setFbLabelInput(messengerConfig?.messengerLabel || '');
  }, [messengerConfig]);

  useEffect(() => {
    if (!isAdmin || !showFbSetup) return;
    let active = true;
    void fetchTelegramStatus(currentUser).then((configured) => {
      if (active) setTelegramConfigured(configured);
    });
    return () => {
      active = false;
    };
  }, [isAdmin, showFbSetup, currentUser]);

  const channelMeta = useMemo(
    () => CHAT_CHANNELS.find((c) => c.id === activeChannel) || CHAT_CHANNELS[0],
    [activeChannel]
  );

  const channelCounts = useMemo(() => {
    const counts: Record<ChatChannel, { total: number; open: number }> = {
      general: { total: 0, open: 0 },
      bug: { total: 0, open: 0 },
      feedback: { total: 0, open: 0 },
    };
    messages.forEach((m) => {
      if (counts[m.channel]) {
        counts[m.channel].total += 1;
        if (m.status === 'open') {
          counts[m.channel].open += 1;
        }
      }
    });
    return counts;
  }, [messages]);

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (m.channel !== activeChannel) return false;
      if (
        (activeChannel === 'bug' || activeChannel === 'feedback') &&
        statusFilter !== 'all'
      ) {
        return m.status === statusFilter;
      }
      return true;
    });
  }, [messages, activeChannel, statusFilter]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [filteredMessages.length, activeChannel]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setErrorMsg(null);
    setSending(true);
    try {
      await onSendMessage(activeChannel, trimmed);
      setDraft('');
      onMarkChatSeen?.();
    } catch (err) {
      setErrorMsg(
        formatFriendlyChatError(err, 'Мессеж илгээхэд алдаа гарлаа.')
      );
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleToggle = async (msg: ChatMessage) => {
    if (!isAdmin || busyId) return;
    setBusyId(msg.messageId);
    setErrorMsg(null);
    try {
      await onToggleStatus(
        msg.messageId,
        msg.status === 'resolved' ? 'open' : 'resolved'
      );
    } catch (err) {
      setErrorMsg(
        formatFriendlyChatError(err, 'Төлөв шинэчлэхэд алдаа гарлаа.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (busyId) return;
    setBusyId(messageId);
    setErrorMsg(null);
    try {
      await onDeleteMessage(messageId);
    } catch (err) {
      setErrorMsg(
        formatFriendlyChatError(err, 'Мессеж устгахад алдаа гарлаа.')
      );
    } finally {
      setBusyId(null);
    }
  };

  const displayedError = errorMsg || subscriptionError;

  const handleMessengerClick = () => {
    const senderLabel = currentStaff?.fullName || currentUser.email || 'Ажилтан';
    const deptLabel = currentStaff?.department || 'Нийт нэгж';
    const latestOpen = messages.find(
      (m) => (m.channel === 'bug' || m.channel === 'feedback') && m.status === 'open'
    );
    const bodyText =
      draft.trim() ||
      (latestOpen
        ? `Шийдэгдээгүй (${latestOpen.channel === 'bug' ? 'Алдаа' : 'Санал'}): ${latestOpen.text}`
        : 'Системийн бүртгэл, тайлангийн талаар холбогдож байна.');
    const summaryText = [
      `[ДТҮ Хөрөнгө · ${channelMeta.label}]`,
      `Илгээгч: ${senderLabel} (${deptLabel})`,
      `Агуулга: ${bodyText}`,
    ].join('\n');

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(summaryText).then(
        () => {
          setMessengerCopyHint(
            'Мэдээлэл хуулагдлаа — Messenger чат руу Paste (Ctrl+V) хийж шууд илгээнэ үү.'
          );
          window.setTimeout(() => setMessengerCopyHint(null), 3200);
        },
        () => {
          // ignore clipboard permission blocks
        }
      );
    }
  };

  const handleSaveFbLink = async (disconnect = false) => {
    if (!onSaveMessengerConfig || fbSaving) return;
    setFbSaving(true);
    setFbFeedback(null);
    try {
      const savedUrl = await onSaveMessengerConfig(
        disconnect ? '' : fbInput,
        disconnect ? '' : fbLabelInput
      );
      setFbFeedback({
        type: 'success',
        text: savedUrl
          ? 'Facebook Messenger холбоос амжилттай хадгалагдлаа. Бүх ажилтан харна.'
          : 'Facebook Messenger холбоос салгагдлаа.',
      });
      if (savedUrl || disconnect) {
        setTimeout(() => {
          setShowFbSetup(false);
          setFbFeedback(null);
        }, 1200);
      }
    } catch (err) {
      setFbFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Facebook холбоос хадгалахад алдаа гарлаа.',
      });
    } finally {
      setFbSaving(false);
    }
  };

  return (
    <section
      aria-label="Шуурхай Live чат"
      className="v35-card rounded-3xl overflow-hidden flex flex-col"
    >
      {/* Header & Channel Switcher */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200/70 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#0B1736]/5 dark:bg-indigo-500/15 border border-[#0B1736]/10 dark:border-indigo-400/20 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-[#0B1736] dark:text-indigo-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="text-base font-bold text-[#0B1736] dark:text-slate-100 tracking-tight">
                Шуурхай харилцаа <span className="font-editorial-italic font-normal text-indigo-700 dark:text-indigo-300">&amp; санал</span>
              </h2>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                · Бодит цаг
              </span>
              {unreadChatCount > 0 && (
                <button
                  type="button"
                  onClick={() => onMarkChatSeen?.()}
                  className="text-[11px] font-mono font-bold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
                >
                  · {unreadChatCount} уншаагүй
                </button>
              )}
              {openIssueCount > 0 && (
                <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 font-semibold">
                  · {openIssueCount} шийдэгдээгүй
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Алдаа мэдэгдэх, санал гомдол болон ажилтнуудын шуурхай харилцаа
            </p>
          </div>
        </div>

        {/* 3 Channel Tabs & Messenger Shortcut */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-slate-100/85 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700">
            {CHAT_CHANNELS.map((ch) => {
              const active = activeChannel === ch.id;
              const stats = channelCounts[ch.id];
              const activeColors =
                ch.id === 'bug'
                  ? 'bg-[#C2410C] text-white shadow-xs'
                  : ch.id === 'feedback'
                  ? 'bg-[#0F766E] text-white shadow-xs'
                  : 'bg-[#0B1736] dark:bg-indigo-600 text-white shadow-xs';
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setActiveChannel(ch.id);
                    setStatusFilter('all');
                    onMarkChatSeen?.();
                  }}
                  className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? activeColors
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-700/70'
                  }`}
                >
                  {getChannelIcon(ch.id)}
                  <span>{ch.label}</span>
                  <span
                    className={`ml-0.5 text-[10.5px] font-mono tabular-nums ${
                      active ? 'text-white/85' : 'text-slate-400 dark:text-slate-400'
                    }`}
                  >
                    {ch.id === 'general'
                      ? stats.total
                      : `${stats.open}/${stats.total}`}
                  </span>
                </button>
              );
            })}
          </div>

          {activeMessengerUrl && (
            <a
              href={activeMessengerUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleMessengerClick}
              title="Чат болон алдааны товч мэдээллийг хуулаад FB Messenger нээх"
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0084FF] hover:bg-[#0073E6] rounded-xl shadow-xs transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{activeMessengerLabel}</span>
            </a>
          )}

          {isAdmin && onSaveMessengerConfig && (
            <button
              type="button"
              onClick={() => {
                setShowFbSetup((prev) => !prev);
                setFbFeedback(null);
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0B1736] dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors shrink-0 cursor-pointer"
              title="Хувийн Facebook Messenger холбоос тохируулах"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#0084FF]" />
              <span>{activeMessengerUrl ? 'FB засах' : 'FB холбох'}</span>
            </button>
          )}
        </div>
      </div>

      {messengerCopyHint && (
        <div className="px-4 sm:px-6 py-2 bg-sky-50 dark:bg-sky-950/60 border-b border-sky-200/70 dark:border-sky-800/60 text-[11px] font-semibold text-sky-800 dark:text-sky-200 flex items-center justify-between gap-2">
          <span>{messengerCopyHint}</span>
          <button
            type="button"
            onClick={() => setMessengerCopyHint(null)}
            className="text-sky-600 dark:text-sky-300 hover:underline cursor-pointer shrink-0"
          >
            Хаах
          </button>
        </div>
      )}

      {/* Inline Admin FB Messenger Config Panel */}
      {isAdmin && showFbSetup && (
        <div className="px-4 sm:px-6 py-3.5 bg-sky-50/75 dark:bg-sky-950/35 border-b border-sky-200/70 dark:border-sky-800/60 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[#0B1736] dark:text-slate-100">
                Хувийн Facebook Messenger холбох
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                Анхдагч холбоос: <span className="font-mono font-semibold">{DEFAULT_MESSENGER_URL}</span>. Өөрчлөх бол шинэ холбоос оруулаад хадгална уу.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFbSetup(false)}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Хаах"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={fbInput}
              onChange={(e) => setFbInput(e.target.value)}
              placeholder="https://m.me/amaraa1112 эсвэл https://www.facebook.com/..."
              className="sm:col-span-6 min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1736] dark:text-slate-100"
            />
            <input
              type="text"
              maxLength={60}
              value={fbLabelInput}
              onChange={(e) => setFbLabelInput(e.target.value)}
              placeholder="Товчны нэр (Ж: FB Messenger-ээр бичих)"
              className="sm:col-span-3 min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1736] dark:text-slate-100"
            />
            <div className="sm:col-span-3 flex items-center gap-1.5">
              <button
                type="button"
                disabled={fbSaving}
                onClick={() => void handleSaveFbLink(false)}
                className="flex-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#0084FF] hover:bg-[#0073E6] disabled:opacity-60 rounded-xl cursor-pointer"
              >
                {fbSaving ? 'Хадгалж байна...' : 'Хадгалах'}
              </button>
              {activeMessengerUrl ? (
                <button
                  type="button"
                  disabled={fbSaving}
                  onClick={() => void handleSaveFbLink(true)}
                  className="min-h-[38px] px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-800 rounded-xl cursor-pointer"
                >
                  Салгах
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setFbInput(DEFAULT_MESSENGER_URL)}
                  className="min-h-[38px] px-2.5 py-1.5 text-xs font-semibold text-[#0084FF] bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800 rounded-xl cursor-pointer"
                >
                  Сэргээх
                </button>
              )}
            </div>
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
            <span className="font-semibold text-[#0B1736] dark:text-slate-200">
              Telegram шуурхай мэдэгдэл (Алдаа / Санал):
            </span>
            {telegramConfigured === null ? (
              <span className="font-mono text-slate-400">Шалгаж байна...</span>
            ) : telegramConfigured ? (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Идэвхтэй — Алдаа, санал илгээгдэх бүрт Telegram руу очно
              </span>
            ) : (
              <span>
                Идэвхгүй — Settings &gt; Secrets дотор <span className="font-mono">TELEGRAM_BOT_TOKEN</span> ба <span className="font-mono">TELEGRAM_CHAT_ID</span> оруулна уу
              </span>
            )}
          </div>

          {fbFeedback && (
            <p
              className={`text-[11px] font-semibold ${
                fbFeedback.type === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {fbFeedback.text}
            </p>
          )}
        </div>
      )}

      {/* Active Channel Sub-toolbar */}
      <div className="px-4 sm:px-6 py-2.5 bg-slate-50/70 dark:bg-slate-900/60 border-b border-slate-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">{channelMeta.description}</span>
        <div className="flex items-center gap-2">
          {(activeChannel === 'bug' || activeChannel === 'feedback') && (
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl p-0.5">
              {(
                [
                  { id: 'all', label: 'Бүгд' },
                  { id: 'open', label: 'Хүлээгдэж буй' },
                  { id: 'resolved', label: 'Шийдвэрлэсэн' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-0.5 text-[11px] rounded-lg cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-[#0B1736] dark:bg-indigo-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
          <span className="font-mono tabular-nums text-[11px] text-slate-400">
            {filteredMessages.length} зурвас
          </span>
        </div>
      </div>

      {/* Message Feed */}
      <div className="h-[290px] overflow-y-auto px-5 py-4 space-y-3 bg-slate-50/45 dark:bg-slate-950/50">
        {filteredMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center">
            <div className="max-w-sm space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {activeChannel === 'bug'
                  ? 'Одоогоор бүртгэгдсэн алдааны мэдэгдэл алга.'
                  : activeChannel === 'feedback'
                  ? 'Одоогоор ирүүлсэн санал, гомдол алга.'
                  : 'Энгийн чат хэсэгт одоогоор зурвас алга.'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Доорх талбарт бичээд бүх бүртгэлтэй ажилтнуудтай шууд хуваалцаарай.
              </p>
            </div>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isOwn = msg.senderUid === currentUser.uid;
            const showStatusBadge =
              msg.channel === 'bug' || msg.channel === 'feedback';
            const canDelete = isAdmin || isOwn;
            const roleLabel =
              STAFF_ROLE_LABELS[msg.senderRole] || 'Энгийн ажилтан';

            return (
              <div
                key={msg.messageId}
                className={`flex flex-col ${
                  isOwn ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`w-full max-w-[88%] sm:max-w-[78%] rounded-2xl border px-4 py-3 shadow-xs ${
                    isOwn
                      ? 'bg-indigo-50/55 dark:bg-indigo-950/50 border-indigo-200/70 dark:border-indigo-700/60'
                      : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-700'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-200/50 dark:border-slate-700/60">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-bold text-[#0B1736] dark:text-slate-100">
                        {msg.senderName}
                        {isOwn ? ' (Та)' : ''}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{msg.senderDepartment}</span>
                      <span className="text-slate-300 dark:text-slate-600">·</span>
                      <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        {roleLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {showStatusBadge && (
                        <span
                          className={`text-[10.5px] font-semibold ${
                            msg.status === 'resolved'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-[#C2410C] dark:text-orange-400'
                          }`}
                        >
                          {msg.status === 'resolved'
                            ? '· Шийдвэрлэсэн'
                            : '· Хүлээгдэж буй'}
                        </span>
                      )}
                      <span className="font-mono tabular-nums text-[10.5px] text-slate-400">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words leading-relaxed pt-1.5">
                    {msg.text}
                  </p>

                  {(isAdmin || canDelete) && (
                    <div className="flex items-center justify-end gap-2 mt-1.5">
                      {isAdmin && showStatusBadge && (
                        <button
                          type="button"
                          disabled={busyId === msg.messageId}
                          onClick={() => void handleToggle(msg)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-semibold text-[#0B2240] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span>
                            {msg.status === 'resolved'
                              ? 'Дахин нээх'
                              : 'Шийдвэрлэсэн'}
                          </span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          disabled={busyId === msg.messageId}
                          onClick={() => void handleDelete(msg.messageId)}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer disabled:opacity-50"
                          title="Мессеж устгах"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-4 bg-white/80 dark:bg-slate-900/70 border-t border-slate-200/70 dark:border-slate-800 space-y-2"
      >
        {displayedError && (
          <div className="px-3 py-1.5 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 rounded-xl">
            {displayedError}
          </div>
        )}
        <div className="flex items-end gap-2.5">
          <div className="flex-1">
            <textarea
              rows={2}
              maxLength={1000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={channelMeta.placeholder}
              className="w-full px-3.5 py-2.5 text-xs text-slate-800 dark:text-slate-100 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#0B1736] dark:focus:border-indigo-400 placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-45 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-orange-300" />
            <span>{sending ? 'Илгээж байна...' : 'Илгээх'}</span>
          </button>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Илгээгч:{' '}
            <strong className="text-[#0B1736] dark:text-slate-200">
              {currentStaff?.fullName || currentUser.email}
            </strong>{' '}
            ({currentStaff?.department || 'Нийт нэгж'}) · Суваг:{' '}
            <strong className="text-[#0B1736] dark:text-slate-200">{channelMeta.label}</strong>
          </span>
          <span className="font-mono tabular-nums">{draft.length}/1000</span>
        </div>
      </form>
    </section>
  );
};
