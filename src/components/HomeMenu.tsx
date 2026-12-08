import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  ArrowUpRight,
  Bot,
  ChevronRight,
  ClipboardList,
  Database,
  FileCheck2,
  Lock,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DepartmentGroupType, InventoryReportData } from '../types/inventory';
import {
  DEFAULT_ACCOUNTANT_REPORT,
  DMP_IMAGES,
  SLIDES_META,
  formatInteger,
  formatQty,
} from '../data/defaultReportData';
import {
  computeMasterAssetSummary,
  formatExactMnt,
  MASTER_ASSETS_2026_10_31,
  MASTER_ASSETS_AS_OF,
} from '../data/masterAssets2026';
import { StaffDirectoryProfile } from '../types/access';
import {
  ChatChannel,
  ChatMessage,
  ChatMessageStatus,
  LiveChatMessengerConfig,
} from '../types/chat';
import {
  DEPARTMENT_GROUP_ORDER,
  getDepartmentIdentity,
  inferDepartmentGroupType,
} from '../utils/departmentTheme';
import { useTheme } from '../hooks/useThemeMode';
import { HomeLiveChat } from './HomeLiveChat';
import { PWAInstallButton } from './PWAInstallPrompt';

export type HomeTargetModule =
  | 'assets'
  | 'inventory'
  | 'receiving'
  | 'transfer'
  | 'writeoff_proposal'
  | 'ai_assistant'
  | 'access_registry';

interface HomeMenuProps {
  data: InventoryReportData;
  activeSessionLabel: string;
  currentUser: User;
  currentStaff: StaffDirectoryProfile | null;
  currentEmail?: string | null;
  isAdmin: boolean;
  canViewInventory: boolean;
  acceptanceCount: number;
  activityCount: number;
  chatMessages: ChatMessage[];
  chatError?: string | null;
  messengerConfig?: LiveChatMessengerConfig | null;
  unreadChatCount?: number;
  openIssueCount?: number;
  onMarkChatSeen?: () => void;
  onSendChatMessage: (channel: ChatChannel, text: string) => Promise<void>;
  onToggleChatStatus: (
    messageId: string,
    nextStatus: ChatMessageStatus
  ) => Promise<void>;
  onDeleteChatMessage: (messageId: string) => Promise<void>;
  onSaveMessengerConfig?: (rawInput: string, label?: string) => Promise<string>;
  onNavigate: (module: HomeTargetModule, subTab?: string) => void;
  onOpenDepartmentAssets?: (deptName: string) => void;
}

interface MenuCardConfig {
  id: Exclude<HomeTargetModule, 'access_registry' | 'assets'>;
  title: string;
  summary: string;
  statText: string;
  accentColor: string;
  icon: React.ReactNode;
  defaultTab: string;
  items: { tab: string; label: string }[];
}

function formatBillionMnt(mnt: number): string {
  return (mnt / 1_000_000_000).toFixed(2);
}

function formatMillionMnt(mnt: number): string {
  const millions = mnt / 1_000_000;
  return millions.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export const HomeMenu: React.FC<HomeMenuProps> = ({
  data,
  activeSessionLabel,
  currentUser,
  currentStaff,
  currentEmail,
  isAdmin,
  canViewInventory,
  acceptanceCount,
  activityCount,
  chatMessages,
  chatError,
  messengerConfig,
  unreadChatCount,
  openIssueCount,
  onMarkChatSeen,
  onSendChatMessage,
  onToggleChatStatus,
  onDeleteChatMessage,
  onSaveMessengerConfig,
  onNavigate,
  onOpenDepartmentAssets,
}) => {
  const [overviewTab, setOverviewTab] = useState<'departments' | 'modules'>(
    'departments'
  );
  const [deptSearch, setDeptSearch] = useState('');
  const [deptGroupFilter, setDeptGroupFilter] = useState<'ALL' | DepartmentGroupType>(
    'ALL'
  );
  const { isDark } = useTheme();

  const totalAssets = data.departments.reduce((s, d) => s + d.bookCount, 0);
  const transferCount = (data.transfers || []).length;
  const writeOffCount = (data.writeOffAssets || []).length;
  const receivingActsCount = (data.acceptanceActs || []).length;
  const masterList = data.masterAssets || MASTER_ASSETS_2026_10_31;
  const masterAsOf = data.masterAssetsAsOfDate || MASTER_ASSETS_AS_OF;
  const masterSummary = useMemo(
    () => computeMasterAssetSummary(masterList, data.writeOffAssets || []),
    [masterList, data.writeOffAssets]
  );

  const report = data.accountantReport || DEFAULT_ACCOUNTANT_REPORT;
  const balanceSheet = report.balanceSheet;
  const reconciliation = report.reconciliation;
  const zeroNbvStudy = report.zeroNbvStudy;

  const completionPct =
    reconciliation.bookCostMnt > 0
      ? ((reconciliation.countedCostMnt / reconciliation.bookCostMnt) * 100).toFixed(2)
      : '100.00';
  const depRatePct =
    balanceSheet.originalCostMnt > 0
      ? (
          (balanceSheet.accumulatedDepMnt / balanceSheet.originalCostMnt) *
          100
        ).toFixed(2)
      : '0.00';

  const displayFirstName = useMemo(() => {
    const raw =
      currentStaff?.fullName?.trim() ||
      currentEmail?.split('@')[0] ||
      'Хэрэглэгч';
    return raw;
  }, [currentStaff, currentEmail]);

  const filteredDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return data.departments.filter((dep) => {
      const gt = inferDepartmentGroupType(dep);
      if (deptGroupFilter !== 'ALL' && gt !== deptGroupFilter) return false;
      if (!q) return true;
      const id = getDepartmentIdentity(dep.name);
      return (
        dep.name.toLowerCase().includes(q) ||
        id.code.toLowerCase().includes(q) ||
        id.shortLabel.toLowerCase().includes(q) ||
        gt.toLowerCase().includes(q)
      );
    });
  }, [data.departments, deptSearch, deptGroupFilter]);

  const menuCards: MenuCardConfig[] = [
    {
      id: 'inventory',
      title: 'Тооллогын бүртгэл',
      summary:
        `Эргэлтийн бус хөрөнгийн тооллого, цех нэгжийн гүйцэтгэл, зөрүү болон ${SLIDES_META.length} слайд танилцуулга.`,
      statText: `${formatQty(totalAssets)} хөрөнгө · ${data.departments.length} нэгж`,
      accentColor: '#0B1736',
      icon: <ClipboardList className="w-4 h-4 text-[#0B1736] dark:text-indigo-300" />,
      defaultTab: 'data',
      items: [
        { tab: 'data', label: 'Тоо баримт бүртгэл' },
        { tab: 'variances', label: 'Зөрүү & Дүгнэлт' },
        { tab: 'writeoff', label: 'Актлах жагсаалт' },
        { tab: 'print_summary', label: 'Нэгдсэн маягт (А4)' },
        { tab: 'preview', label: `PPT Танилцуулга (${SLIDES_META.length} слайд)` },
        { tab: 'guide', label: 'Хэрэглэх заавар' },
      ],
    },
    {
      id: 'receiving',
      title: 'Хөрөнгө хүлээн авалт (БМ-1)',
      summary:
        'Шинээр хүлээн авсан үндсэн хөрөнгийн жагсаалт, бэлэн НХМаягт БМ-1 ба Комиссын АКТ бэлтгэх хэсэг.',
      statText: `${formatInteger(receivingActsCount)} хүлээн авах акт · БМ-1 маягт`,
      accentColor: '#0B1736',
      icon: <PackageCheck className="w-4 h-4 text-[#0B1736] dark:text-indigo-300" />,
      defaultTab: 'registry',
      items: [
        { tab: 'registry', label: 'Хүлээн авсан жагсаалт' },
        { tab: 'bm1', label: 'НХМаягт БМ-1 (А4)' },
        { tab: 'act', label: 'Комиссын АКТ бэлтгэх' },
      ],
    },
    {
      id: 'transfer',
      title: 'Хөрөнгө шилжүүлэг',
      summary:
        'Дотоод болон салбар хоорондын шилжүүлэг, ҮХ-4 / ҮХ-1 / ҮХ-2 бэлэн А4 маягтууд.',
      statText: `${formatInteger(transferCount)} шилжүүлгийн баримт`,
      accentColor: '#C2410C',
      icon: <ArrowRightLeft className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />,
      defaultTab: 'registry',
      items: [
        { tab: 'registry', label: 'Шилжүүлгийн бүртгэл' },
        { tab: 'act', label: 'Актын бэлэн загвар (А4)' },
        { tab: 'slides', label: 'PPT Танилцуулга (4 слайд)' },
      ],
    },
    {
      id: 'writeoff_proposal',
      title: 'Актлах санал (ТӨ-12)',
      summary:
        'Ашиглалтаас хасах, актлах санал бүртгэл болон Өмч хамгаалах зөвлөлийн акт.',
      statText: `${formatInteger(writeOffCount)} актлах санал`,
      accentColor: '#0F766E',
      icon: <FileCheck2 className="w-4 h-4 text-[#0F766E] dark:text-teal-400" />,
      defaultTab: 'registry',
      items: [
        { tab: 'registry', label: 'Актлах бүртгэл' },
        { tab: 'act', label: 'Актын бэлэн загвар (ҮХ-3)' },
        { tab: 'slides', label: 'PPT Танилцуулга (4 слайд)' },
      ],
    },
    {
      id: 'ai_assistant',
      title: 'AI Туслах & Дуу',
      summary:
        'Тооллогын чат туслах, шууд дуут яриа болон хөрөнгийн ангилал/актлах AI үнэлгээ.',
      statText: 'Чат · Дуут яриа · Үнэлгээ',
      accentColor: '#4338CA',
      icon: <Bot className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />,
      defaultTab: 'chat',
      items: [
        { tab: 'chat', label: 'AI Чат туслах' },
        { tab: 'voice', label: 'Шууд дуут яриа (Live Voice)' },
        { tab: 'decisions', label: 'AI Шүүлт & Үнэлгээ' },
      ],
    },
  ];

  const visibleMenuCards = canViewInventory
    ? menuCards
    : menuCards.filter((card) => card.id !== 'inventory');

  // Coverage Donut segments for lower right card
  const coverageSegments = useMemo(() => {
    const segs = [
      {
        label: 'Үйлдлийн бүртгэл',
        value: Math.max(activityCount, 1),
        color: '#2563EB',
        onClick: () => onNavigate('access_registry', 'activity'),
      },
      {
        label: 'Зөвшөөрсөн ажилтан',
        value: Math.max(acceptanceCount, 1),
        color: '#10B981',
        onClick: () => onNavigate('access_registry', 'logs'),
      },
      {
        label: 'Актлах санал (ТӨ-12)',
        value: Math.max(writeOffCount, 1),
        color: '#F59E0B',
        onClick: () => onNavigate('writeoff_proposal', 'registry'),
      },
      {
        label: 'Хөрөнгийн шилжүүлэг',
        value: Math.max(transferCount, 1),
        color: '#6366F1',
        onClick: () => onNavigate('transfer', 'registry'),
      },
    ];
    const total = segs.reduce((s, item) => s + item.value, 0);
    const circumference = 2 * Math.PI * 42;
    let offset = 0;
    return {
      total: activityCount + acceptanceCount + writeOffCount + transferCount,
      circumference,
      items: segs.map((seg) => {
        const dash = (seg.value / total) * circumference;
        const currentOffset = offset;
        offset += dash;
        return {
          ...seg,
          dash,
          offset: -currentOffset,
        };
      }),
    };
  }, [activityCount, acceptanceCount, writeOffCount, transferCount, onNavigate]);

  return (
    <div className="flex-1 w-full max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-2 py-4 lg:py-6 space-y-5 lg:space-y-6">
      {/* Editorial Greeting & Quick Actions Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 sm:gap-4 px-1">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[#0B1736] dark:text-slate-200">
              {data.meta.companyName}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span>Тушаал {data.meta.orderNumber}</span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="font-mono hidden sm:inline">{activeSessionLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight text-[#0B1736] dark:text-slate-100 leading-[1.15]">
            Сайн байна уу,{' '}
            <span className="font-editorial-italic text-indigo-800 dark:text-indigo-300 font-medium">
              {displayFirstName}
            </span>
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400">
            Үндсэн хөрөнгийн тооллого, баланс, шилжүүлэг болон актлах үйл явцын нэгдсэн хяналтын самбар.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('assets')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-2xl shadow-xs transition-colors cursor-pointer"
          >
            <Database className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />
            <span className="truncate">Бүх хөрөнгө ({formatInteger(masterSummary.rowCount)})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('receiving', 'registry')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50/95 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200/80 dark:border-orange-800/70 rounded-2xl shadow-xs transition-colors cursor-pointer"
          >
            <PackageCheck className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <span className="truncate">Хүлээн авалт ({formatInteger(receivingActsCount)})</span>
          </button>

          {canViewInventory && (
            <button
              type="button"
              onClick={() => onNavigate('inventory', 'preview')}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-2xl shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-orange-300 shrink-0" />
              <span className="truncate">{SLIDES_META.length} слайд</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}

          <div className="col-span-2 sm:col-span-1">
            <PWAInstallButton variant="banner" />
          </div>
        </div>
      </div>

      {!canViewInventory && (
        <div className="v35-card rounded-2xl px-4 sm:px-5 py-3 flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
          <Lock className="w-4 h-4 text-[#C2410C] dark:text-orange-400 shrink-0" />
          <span>
            <strong className="text-[#0B1736] dark:text-slate-100">Тооллогын бүртгэл хязгаарлагдсан: </strong>
            Зөвхөн Нягтлан бодогч, Нярав болон админаас зөвшөөрлийн эрх олгогдсон ажилтан хандана.
          </span>
        </div>
      )}

      {/* Top 4 KPI Bento Cards (2x2 on Phone, 4 cols on XL) */}
      <section
        aria-label="Гол үзүүлэлтүүд"
        className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4"
      >
        {/* KPI 1: Total Quantity */}
        <button
          type="button"
          onClick={() => onNavigate('assets')}
          className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer group transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Database className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <span className="truncate">Нийт хөрөнгө</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0B1736] dark:group-hover:text-slate-200 transition-colors shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#0B1736] dark:text-slate-100 tabular-nums truncate">
                {formatExactMnt(balanceSheet.totalQty)}
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                {formatInteger(masterSummary.rowCount)} нэр төрөл · {masterAsOf}
              </div>
            </div>
            <svg width="64" height="28" viewBox="0 0 64 28" aria-hidden="true" className="hidden sm:block shrink-0">
              <path
                d="M2 22 C12 20, 18 11, 28 14 C38 17, 44 7, 62 5"
                fill="none"
                stroke={isDark ? '#818CF8' : '#4F46E5'}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </button>

        {/* KPI 2: Original Balance Cost */}
        <button
          type="button"
          onClick={() =>
            onNavigate(canViewInventory ? 'inventory' : 'assets', canViewInventory ? 'data' : undefined)
          }
          className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer group transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                <ClipboardList className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <span className="truncate">Анхны өртөг</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0B1736] dark:group-hover:text-slate-200 transition-colors shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#0B1736] dark:text-slate-100 tabular-nums truncate">
                {formatBillionMnt(balanceSheet.originalCostMnt)}{' '}
                <span className="text-[11px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">тэрбум ₮</span>
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1 tabular-nums truncate">
                +4.82% өсөлт · {data.departments.length} нэгж
              </div>
            </div>
            <svg width="56" height="28" viewBox="0 0 56 28" aria-hidden="true" className="hidden sm:block shrink-0">
              {[12, 18, 15, 22, 19, 26].map((h, idx) => (
                <rect
                  key={idx}
                  x={idx * 9 + 2}
                  y={28 - h}
                  width="6"
                  height={h}
                  rx="2"
                  fill={
                    idx === 5
                      ? isDark
                        ? '#38BDF8'
                        : '#0B1736'
                      : isDark
                      ? '#334155'
                      : '#CBD5E1'
                  }
                />
              ))}
            </svg>
          </div>
        </button>

        {/* KPI 3: Inventory Reconciliation Rate */}
        <button
          type="button"
          onClick={() =>
            onNavigate(canViewInventory ? 'inventory' : 'assets', canViewInventory ? 'variances' : undefined)
          }
          className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer group transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <span className="truncate">Тооллогын биелэлт</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0B1736] dark:group-hover:text-slate-200 transition-colors shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#0B1736] dark:text-slate-100 tabular-nums">
                {completionPct}%
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                {formatInteger(reconciliation.disputedCount)} дутагдал ·{' '}
                {formatInteger(reconciliation.unregisteredCount)} илүү
              </div>
            </div>
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" className="hidden sm:block shrink-0">
              <circle cx="18" cy="18" r="14" fill="none" stroke={isDark ? '#334155' : '#E2E8F0'} strokeWidth="4" />
              <circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke="#059669"
                strokeWidth="4"
                strokeDasharray="87.9"
                strokeDashoffset="1.5"
                strokeLinecap="round"
                transform="rotate(-90 18 18)"
              />
            </svg>
          </div>
        </button>

        {/* KPI 4: Write-off & Transfers */}
        <button
          type="button"
          onClick={() => onNavigate('writeoff_proposal', 'registry')}
          className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2.5 sm:gap-3 cursor-pointer group transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-orange-50 dark:bg-orange-950/70 text-[#C2410C] dark:text-orange-400 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <span className="truncate">Актлах санал</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0B1736] dark:group-hover:text-slate-200 transition-colors shrink-0" />
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl lg:text-[26px] font-extrabold tracking-tight text-[#0B1736] dark:text-slate-100 tabular-nums">
                {formatInteger(writeOffCount)}{' '}
                <span className="text-[11px] sm:text-sm font-semibold text-slate-500 dark:text-slate-400">ш</span>
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                {formatInteger(transferCount)} шилжүүлэг
              </div>
            </div>
            <svg width="56" height="28" viewBox="0 0 56 28" aria-hidden="true" className="hidden sm:block shrink-0">
              {[22, 16, 25, 13, 19, 11].map((h, idx) => (
                <rect
                  key={idx}
                  x={idx * 9 + 2}
                  y={28 - h}
                  width="6"
                  height={h}
                  rx="2"
                  fill={
                    idx === 2
                      ? isDark
                        ? '#FB923C'
                        : '#C2410C'
                      : isDark
                      ? '#7C2D12'
                      : '#FED7AA'
                  }
                />
              ))}
            </svg>
          </div>
        </button>
      </section>

      {/* Main 12-Col Hero Split: Left Departments/Modules Overview (8) + Right Dark Indigo Monitor (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left 8 Cols: Switchable Departments Radial Grid / System Modules */}
        <section className="lg:col-span-8 v35-card rounded-3xl p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-xl font-extrabold text-[#0B1736] dark:text-slate-100 tracking-tight">
                  {overviewTab === 'departments' ? (
                    <>
                      Цех, нэгжийн{' '}
                      <span className="font-editorial-italic text-indigo-800 dark:text-indigo-300 font-medium">
                        гүйцэтгэл
                      </span>
                    </>
                  ) : (
                    <>
                      Системийн{' '}
                      <span className="font-editorial-italic text-indigo-800 dark:text-indigo-300 font-medium">
                        үндсэн модулиуд
                      </span>
                    </>
                  )}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {overviewTab === 'departments'
                    ? `${data.departments.length} нэгжийн бүртгэл ба биет тооллогын хувь — нэгж дээр дарж хөрөнгө шүүнэ үү`
                    : 'Тооллого, шилжүүлэг, актлах санал болон AI туслах руу шууд нэвтрэх'}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 bg-slate-100/90 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setOverviewTab('departments')}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    overviewTab === 'departments'
                      ? 'bg-[#0B1736] dark:bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white'
                  }`}
                >
                  Цех, нэгжүүд ({data.departments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOverviewTab('modules')}
                  className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    overviewTab === 'modules'
                      ? 'bg-[#0B1736] dark:bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white'
                  }`}
                >
                  Ажлын модулиуд
                </button>
              </div>
            </div>

            {overviewTab === 'departments' ? (
              <>
                {/* Search + Group Filter Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                    {(['ALL', ...DEPARTMENT_GROUP_ORDER] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setDeptGroupFilter(g)}
                        className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          deptGroupFilter === g
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
                        }`}
                      >
                        {g === 'ALL' ? 'Бүгд' : g}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 bg-slate-100/80 dark:bg-slate-800/80 focus-within:bg-white dark:focus-within:bg-slate-900 border border-slate-200/70 dark:border-slate-700 focus-within:border-indigo-400 rounded-xl px-3 py-2 sm:py-1.5 sm:w-[220px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={deptSearch}
                      onChange={(e) => setDeptSearch(e.target.value)}
                      placeholder="Нэгж хайх (БҮЦ, ЦҮЦ...)"
                      className="w-full bg-transparent text-xs text-[#0B1736] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Department Radial Gauge Cards */}
                {filteredDepartments.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    Хайлтад тохирох цех, нэгж олдсонгүй.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {filteredDepartments.map((dep) => {
                      const identity = getDepartmentIdentity(dep.name);
                      const groupType = inferDepartmentGroupType(dep);
                      const rate =
                        dep.bookCount > 0
                          ? Math.min(100, (dep.countedCount / dep.bookCount) * 100)
                          : 100;
                      const radius = 26;
                      const circumference = 2 * Math.PI * radius;
                      const dashOffset =
                        circumference - (rate / 100) * circumference;

                      return (
                        <button
                          key={dep.id}
                          type="button"
                          onClick={() =>
                            onOpenDepartmentAssets
                              ? onOpenDepartmentAssets(dep.name)
                              : onNavigate('assets')
                          }
                          className="group text-left bg-slate-50/75 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-700/80 hover:border-indigo-200 dark:hover:border-indigo-500/50 hover:shadow-md transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-extrabold shrink-0"
                                style={{
                                  backgroundColor: `#${identity.tintHex}`,
                                  color: `#${identity.accentHex}`,
                                }}
                              >
                                {identity.code}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#0B1736] dark:text-slate-100 truncate group-hover:text-indigo-800 dark:group-hover:text-indigo-300 transition-colors">
                                  {identity.shortLabel}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                  {groupType} · {dep.name}
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-[#0B1736] dark:group-hover:text-slate-200 shrink-0 transition-colors" />
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                              <svg
                                width="64"
                                height="64"
                                viewBox="0 0 64 64"
                                aria-hidden="true"
                              >
                                <circle
                                  cx="32"
                                  cy="32"
                                  r={radius}
                                  fill="none"
                                  stroke={isDark ? '#334155' : '#E2E8F0'}
                                  strokeWidth="6"
                                />
                                <circle
                                  cx="32"
                                  cy="32"
                                  r={radius}
                                  fill="none"
                                  stroke={`#${identity.accentHex}`}
                                  strokeWidth="6"
                                  strokeLinecap="round"
                                  strokeDasharray={circumference}
                                  strokeDashoffset={dashOffset}
                                  transform="rotate(-90 32 32)"
                                />
                              </svg>
                              <span className="absolute text-xs font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums">
                                {rate.toFixed(0)}%
                              </span>
                            </div>

                            <div className="flex-1 min-w-0 space-y-1 text-[11.5px]">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Бүртгэл</span>
                                <span className="font-mono font-semibold text-[#0B1736] dark:text-slate-100 tabular-nums">
                                  {formatQty(dep.bookCount)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Тоологдсон</span>
                                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                  {formatQty(dep.countedCount)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Нийт өртөг</span>
                                <span className="font-mono font-semibold text-[#0B1736] dark:text-slate-100 tabular-nums">
                                  {formatMillionMnt(dep.totalValueMnt)} сая ₮
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              /* System Workflow Modules Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleMenuCards.map((card) => (
                  <div
                    key={card.id}
                    className="bg-slate-50/75 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-700/80 transition-all flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                            {card.icon}
                          </span>
                          <h3 className="text-sm font-bold text-[#0B1736] dark:text-slate-100">
                            {card.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate(card.id, card.defaultTab)}
                          className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 cursor-pointer"
                        >
                          Нээх →
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {card.summary}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
                        {card.statText}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-700 flex flex-wrap gap-1.5">
                      {card.items.map((item) => (
                        <button
                          key={item.tab}
                          type="button"
                          onClick={() => onNavigate(card.id, item.tab)}
                          className="px-2.5 py-1 text-[11px] font-medium text-[#0B1736] dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200/80 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right 4 Cols: Featured Dark Indigo Balance & Risk Monitor Card (Screenshot 1 inspired) */}
        <aside className="lg:col-span-4 v35-dark-panel rounded-3xl p-6 text-white flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-indigo-200/75 font-semibold">
                  Баланс &amp; Элэгдлийн хяналт
                </div>
                <h2 className="text-lg font-extrabold tracking-tight mt-0.5">
                  Эргэлтийн бус{' '}
                  <span className="font-editorial-italic text-indigo-200 font-medium">
                    хөрөнгө
                  </span>
                </h2>
              </div>
              <span className="text-xs font-mono text-emerald-300 font-semibold shrink-0">
                {balanceSheet.asOfDate}
              </span>
            </div>

            {/* Balance Pulse Waveform Visual */}
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-indigo-200/80">
                <span>2026 оны өртгийн хөдөлгөөн</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  +6.50Т ₮ (+4.82%)
                </span>
              </div>
              <svg
                viewBox="0 0 320 92"
                className="w-full h-24 overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="v35BalanceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Horizontal grid hairlines */}
                <line x1="0" y1="22" x2="320" y2="22" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
                <line x1="0" y1="52" x2="320" y2="52" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 4" />
                <line x1="0" y1="80" x2="320" y2="80" stroke="rgba(255,255,255,0.08)" />
                {/* Area */}
                <path
                  d="M8 66 C65 62, 105 42, 158 34 C205 26, 250 28, 312 16 L312 80 L8 80 Z"
                  fill="url(#v35BalanceGrad)"
                />
                {/* Curve */}
                <path
                  d="M8 66 C65 62, 105 42, 158 34 C205 26, 250 28, 312 16"
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                {/* Highlight Points */}
                <circle cx="8" cy="66" r="3.5" fill="#93C5FD" />
                <circle cx="158" cy="34" r="3.5" fill="#FCD34D" />
                <circle cx="312" cy="16" r="4.5" fill="#34D399" stroke="#0A1633" strokeWidth="2" />
              </svg>
              <div className="flex items-center justify-between text-[10.5px] font-mono text-indigo-200/75 tabular-nums">
                <span>Эхний: 134.86Т</span>
                <span>Нэмэлт: +6.58Т</span>
                <span>Эцсийн: {formatBillionMnt(balanceSheet.originalCostMnt)}Т</span>
              </div>
            </div>

            {/* 2x2 Dark Translucent Metric Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                <div className="text-[11px] text-indigo-200/75">Хуримтлагдсан элэгдэл</div>
                <div className="text-xl font-extrabold mt-1 tabular-nums text-white">
                  {depRatePct}%
                </div>
                <div className="text-[11px] font-mono text-indigo-200/80 mt-0.5 tabular-nums">
                  {formatBillionMnt(balanceSheet.accumulatedDepMnt)} тэрбум ₮
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                <div className="text-[11px] text-indigo-200/75">Үлдэгдэл өртөг</div>
                <div className="text-xl font-extrabold mt-1 tabular-nums text-emerald-300">
                  {formatBillionMnt(balanceSheet.netBookValueMnt)}Т
                </div>
                <div className="text-[11px] font-mono text-indigo-200/80 mt-0.5 tabular-nums">
                  Нийт дүнгийн {(100 - Number(depRatePct)).toFixed(1)}%
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                <div className="text-[11px] text-indigo-200/75">Үлдэх өртөггүй</div>
                <div className="text-xl font-extrabold mt-1 tabular-nums text-amber-300">
                  {formatExactMnt(zeroNbvStudy.totalQty)}
                </div>
                <div className="text-[11px] font-mono text-indigo-200/80 mt-0.5 tabular-nums">
                  {zeroNbvStudy.qtySharePct}% · 100% элэгдсэн
                </div>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                <div className="text-[11px] text-indigo-200/75">Актлах санал</div>
                <div className="text-xl font-extrabold mt-1 tabular-nums text-orange-300">
                  {formatInteger(zeroNbvStudy.writeOffQty)} ш
                </div>
                <div className="text-[11px] font-mono text-indigo-200/80 mt-0.5 tabular-nums">
                  5.28 тэрбум ₮
                </div>
              </div>
            </div>
          </div>

          {/* Dark Panel Action Shortcuts */}
          <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row lg:flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate('ai_assistant', 'voice')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1736] bg-white hover:bg-indigo-50 rounded-2xl transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[#C2410C]" />
              <span>AI Дуут яриа &amp; Туслах нээх</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assets')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-indigo-100 bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Нэгдсэн хөрөнгийн сан ({formatInteger(masterSummary.rowCount)})</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Lower 12-Col Split: Live Chat (8) + Coverage & Access Registry Donut (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <HomeLiveChat
            messages={chatMessages}
            subscriptionError={chatError}
            messengerConfig={messengerConfig}
            unreadChatCount={unreadChatCount}
            openIssueCount={openIssueCount}
            currentUser={currentUser}
            currentStaff={currentStaff}
            isAdmin={isAdmin}
            onMarkChatSeen={onMarkChatSeen}
            onSendMessage={onSendChatMessage}
            onToggleStatus={onToggleChatStatus}
            onDeleteMessage={onDeleteChatMessage}
            onSaveMessengerConfig={onSaveMessengerConfig}
          />
        </div>

        <aside className="lg:col-span-4 v35-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B1736] dark:text-slate-100 tracking-tight">
                Бүртгэл &amp;{' '}
                <span className="font-editorial-italic text-indigo-800 dark:text-indigo-300 font-medium">
                  хяналтын тойм
                </span>
              </h2>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                · Идэвхтэй
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Системийн зөвшөөрөл, хөрөнгийн хөдөлгөөн ба мэдэгдлүүд
            </p>

            {/* Multi-Segment SVG Donut Ring */}
            <div className="my-5 flex items-center justify-center">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg
                  width="128"
                  height="128"
                  viewBox="0 0 112 112"
                  aria-hidden="true"
                >
                  <circle
                    cx="56"
                    cy="56"
                    r="42"
                    fill="none"
                    stroke={isDark ? '#1E293B' : '#EEF2F6'}
                    strokeWidth="12"
                  />
                  {coverageSegments.items.map((seg) => (
                    <circle
                      key={seg.label}
                      cx="56"
                      cy="56"
                      r="42"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="12"
                      strokeDasharray={`${seg.dash} ${coverageSegments.circumference}`}
                      strokeDashoffset={seg.offset}
                      transform="rotate(-90 56 56)"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums leading-none">
                    {formatInteger(coverageSegments.total)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-1">
                    нийт бүртгэл
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {coverageSegments.items.map((seg) => (
                <button
                  key={seg.label}
                  type="button"
                  onClick={seg.onClick}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50/80 dark:bg-slate-800/70 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors text-xs cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200 font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    {seg.label}
                  </span>
                  <span className="font-mono font-bold text-[#0B1736] dark:text-slate-100 tabular-nums">
                    {formatInteger(
                      seg.label === 'Үйлдлийн бүртгэл'
                        ? activityCount
                        : seg.label === 'Зөвшөөрсөн ажилтан'
                        ? acceptanceCount
                        : seg.label === 'Актлах санал (ТӨ-12)'
                        ? writeOffCount
                        : transferCount
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onNavigate('access_registry', 'directory')}
              className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 cursor-pointer"
            >
              Ажилтны жагсаалт
            </button>
            <button
              type="button"
              onClick={() => onNavigate('access_registry', 'profile')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-xl transition-colors cursor-pointer"
            >
              <span>Миний бүртгэл</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </aside>
      </div>

      {/* Subtle Institutional Footer */}
      <footer className="px-2 pt-1 pb-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2.5">
          <img
            src={isDark ? DMP_IMAGES.logoWhite : DMP_IMAGES.logoColor}
            alt="Дарханы Төмөрлөгийн Үйлдвэр"
            className="h-5 w-auto object-contain opacity-85"
          />
          <span>
            {data.meta.companyName} · Үндсэн хөрөнгийн бүртгэл, тайлангийн систем
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('ai_assistant', 'decisions')}
            className="hover:text-[#0B1736] dark:hover:text-slate-200 font-medium cursor-pointer"
          >
            AI Шүүлт &amp; Үнэлгээ
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onNavigate('access_registry', 'logs')}
            className="hover:text-[#0B1736] dark:hover:text-slate-200 font-medium cursor-pointer"
          >
            Зөвшөөрлийн түүх
          </button>
        </div>
      </footer>
    </div>
  );
};
