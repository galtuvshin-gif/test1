import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCheck,
  ChevronRight,
  Download,
  FilePlus2,
  Pencil,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActivityActionType,
  ActivityModule,
  ActivityNotification,
} from '../types/access';

export const ACTION_META: Record<
  ActivityActionType,
  { label: string; colorClass: string; borderClass: string; bgClass: string }
> = {
  create: {
    label: 'Нэмсэн',
    colorClass: 'text-emerald-800 dark:text-emerald-300',
    borderClass: 'border-emerald-200 dark:border-emerald-800/70',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
  },
  update: {
    label: 'Өөрчилсөн',
    colorClass: 'text-[#0B2240] dark:text-slate-200',
    borderClass: 'border-slate-300 dark:border-slate-700',
    bgClass: 'bg-slate-100 dark:bg-slate-800',
  },
  delete: {
    label: 'Устгасан',
    colorClass: 'text-red-800 dark:text-red-300',
    borderClass: 'border-red-200 dark:border-red-900/70',
    bgClass: 'bg-red-50 dark:bg-red-950/60',
  },
  accept: {
    label: 'Зөвшөөрсөн',
    colorClass: 'text-teal-800 dark:text-teal-300',
    borderClass: 'border-teal-200 dark:border-teal-800/70',
    bgClass: 'bg-teal-50 dark:bg-teal-950/60',
  },
  export: {
    label: 'Таталт',
    colorClass: 'text-[#9A3412] dark:text-orange-300',
    borderClass: 'border-orange-200 dark:border-orange-800/70',
    bgClass: 'bg-orange-50 dark:bg-orange-950/60',
  },
  session: {
    label: 'Бүртгэлийн үе',
    colorClass: 'text-indigo-800 dark:text-indigo-300',
    borderClass: 'border-indigo-200 dark:border-indigo-800/70',
    bgClass: 'bg-indigo-50 dark:bg-indigo-950/60',
  },
};

export function formatNotificationTime(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') {
    return 'Яг одоо';
  }
  const d = ts.toDate();
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diffSec < 60) return 'Яг одоо';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} мин өмнө`;

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
}

function renderActionIcon(action: ActivityActionType) {
  switch (action) {
    case 'create':
      return <FilePlus2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />;
    case 'delete':
      return <Trash2 className="w-3.5 h-3.5 text-red-700 dark:text-red-400 shrink-0" />;
    case 'accept':
      return <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400 shrink-0" />;
    case 'export':
      return <Download className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400 shrink-0" />;
    case 'update':
      return <Pencil className="w-3.5 h-3.5 text-[#0B2240] dark:text-slate-300 shrink-0" />;
    default:
      return <Activity className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-400 shrink-0" />;
  }
}

interface NotificationBellProps {
  notifications: ActivityNotification[];
  unreadCount: number;
  readIds: Set<string>;
  canViewInventory?: boolean;
  onMarkAllRead: () => void;
  onMarkOneRead: (eventId: string) => void;
  onOpenFullLog: () => void;
}

const MODULE_FILTERS: ('Бүгд' | ActivityModule)[] = [
  'Бүгд',
  'Тооллого',
  'Шилжүүлэг',
  'Актлах санал',
  'Бүртгэл',
  'Систем',
];

export const NotificationBell: React.FC<NotificationBellProps> = ({
  notifications,
  unreadCount,
  readIds,
  canViewInventory = true,
  onMarkAllRead,
  onMarkOneRead,
  onOpenFullLog,
}) => {
  const [open, setOpen] = useState(false);
  const [moduleFilter, setModuleFilter] = useState<'Бүгд' | ActivityModule>('Бүгд');
  const panelRef = useRef<HTMLDivElement>(null);

  const availableFilters = useMemo(
    () =>
      canViewInventory
        ? MODULE_FILTERS
        : MODULE_FILTERS.filter((m) => m !== 'Тооллого'),
    [canViewInventory]
  );

  useEffect(() => {
    if (!canViewInventory && moduleFilter === 'Тооллого') {
      setModuleFilter('Бүгд');
    }
  }, [canViewInventory, moduleFilter]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const filtered = useMemo(() => {
    const base =
      moduleFilter === 'Бүгд'
        ? notifications
        : notifications.filter((n) => n.module === moduleFilter);
    return base.slice(0, 30);
  }, [notifications, moduleFilter]);

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative min-h-[44px] min-w-[44px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Хэн юу хийсэн, өөрчилсөн мэдэгдэл"
        aria-label="Мэдэгдэл нээх"
      >
        <Bell className="w-4 h-4 text-[#0B1736] dark:text-slate-200" />
        <span className="hidden xl:inline">Мэдэгдэл</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 sm:static px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums leading-none bg-[#C2410C] text-white rounded-md shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[72px] sm:top-full sm:mt-2.5 w-[calc(100vw-24px)] sm:w-[430px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[75vh] sm:max-h-[540px]">
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold text-[#0B1736] dark:text-slate-100">
                Мэдэгдэл ба Өөрчлөлтийн мэдээ
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Нийт {notifications.length} үйлдэл · Уншаагүй {unreadCount}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                >
                  <CheckCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                  <span>Бүгдийг уншсан</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
                aria-label="Хаах"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Strip */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-1 overflow-x-auto">
            {availableFilters.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModuleFilter(m)}
                className={`px-2 py-1 text-[11px] rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  moduleFilter === m
                    ? 'bg-[#0B2240] dark:bg-indigo-600 text-white font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Feed */}
          <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {filtered.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Одоогоор бүртгэгдсэн мэдэгдэл алга байна.
              </div>
            ) : (
              filtered.map((item) => {
                const isUnread = !readIds.has(item.eventId);
                const meta = ACTION_META[item.action] || ACTION_META.update;
                return (
                  <button
                    key={item.eventId}
                    type="button"
                    onClick={() => onMarkOneRead(item.eventId)}
                    className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-start gap-3 cursor-pointer ${
                      isUnread
                        ? 'bg-orange-50/45 dark:bg-orange-950/25'
                        : 'bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 mt-0.5 shrink-0">
                      {renderActionIcon(item.action)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B2240] dark:text-slate-100 truncate">
                          {item.actorName}
                        </span>
                        <span className="text-[10.5px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          {formatNotificationTime(item.createdAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                        <span
                          className={`px-1.5 py-0.5 rounded border font-semibold ${meta.bgClass} ${meta.colorClass} ${meta.borderClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          {item.module}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                          {item.actorDepartment}
                        </span>
                      </div>

                      <p className="text-xs text-slate-800 dark:text-slate-200 font-medium leading-snug">
                        {item.summary}
                      </p>
                      {item.details && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                          {item.details}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/80 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenFullLog();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-200 hover:text-[#C2410C] dark:hover:text-orange-400 py-1 cursor-pointer"
            >
              <span>Бүх үйл ажиллагаа, өөрчлөлтийн бүртгэл харах</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface NotificationToastStackProps {
  toasts: ActivityNotification[];
  onDismiss: (eventId: string) => void;
  onOpenLog: (eventId: string) => void;
}

export const NotificationToastStack: React.FC<NotificationToastStackProps> = ({
  toasts,
  onDismiss,
  onOpenLog,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-[80px] lg:bottom-5 right-3 sm:right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-24px)] print:hidden">
      {toasts.slice(0, 3).map((item) => {
        const meta = ACTION_META[item.action] || ACTION_META.update;
        return (
          <div
            key={item.eventId}
            className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden"
          >
            <div className="h-[3px] bg-[#0B1736] dark:bg-indigo-500" />
            <div className="p-3.5 flex items-start gap-2.5">
              <div className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shrink-0 mt-0.5">
                {renderActionIcon(item.action)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B1736] dark:text-slate-100 truncate">
                    {item.actorName} · {item.actorDepartment}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDismiss(item.eventId)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0 cursor-pointer"
                    aria-label="Хаах"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 mt-1 text-[10.5px]">
                  <span
                    className={`px-1.5 py-0.5 rounded-md border font-semibold ${meta.bgClass} ${meta.colorClass} ${meta.borderClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{item.module}</span>
                </div>

                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-1.5 leading-snug">
                  {item.summary}
                </p>
                {item.details && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                    {item.details}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onOpenLog(item.eventId)}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
                >
                  <span>Дэлгэрэнгүй харах</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
