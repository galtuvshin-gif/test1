import React, { useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Bot,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Download,
  FileCheck2,
  FolderDown,
  FolderUp,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Save,
  Search,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DMP_IMAGES, SLIDES_META } from '../data/defaultReportData';
import { InventorySession } from '../types/inventory';
import { ActivityNotification, StaffDirectoryProfile } from '../types/access';
import { useTheme } from '../hooks/useThemeMode';
import { HomeTargetModule } from './HomeMenu';
import { NotificationBell } from './NotificationCenter';
import { PWAInstallButton } from './PWAInstallPrompt';
import type { TransferSubTab } from './TransferWorkspace';
import type { WriteOffSubTab } from './WriteOffProposalWorkspace';
import type { ReceivingSubTab } from './ReceivingWorkspace';

export type AppModule =
  | 'home'
  | 'assets'
  | 'inventory'
  | 'receiving'
  | 'transfer'
  | 'writeoff_proposal'
  | 'ai_assistant'
  | 'access_registry';

export type InventorySubTab =
  | 'data'
  | 'variances'
  | 'writeoff'
  | 'print_summary'
  | 'preview'
  | 'guide';

export const MODULES: { id: HomeTargetModule; label: string; shortLabel: string }[] = [
  { id: 'assets', label: 'Бүх хөрөнгө', shortLabel: 'Хөрөнгө' },
  { id: 'inventory', label: 'Тооллогын бүртгэл', shortLabel: 'Тооллого' },
  { id: 'receiving', label: 'Хөрөнгө хүлээн авалт', shortLabel: 'Хүлээн авах' },
  { id: 'transfer', label: 'Үндсэн хөрөнгө шилжүүлэг', shortLabel: 'Шилжүүлэг' },
  { id: 'writeoff_proposal', label: 'Үндсэн хөрөнгө актлах санал', shortLabel: 'Актлах' },
  { id: 'ai_assistant', label: 'AI Туслах', shortLabel: 'AI' },
  { id: 'access_registry', label: 'Зөвшөөрлийн бүртгэл', shortLabel: 'Бүртгэл' },
];

const RECEIVING_SUB_TABS: { id: ReceivingSubTab; label: string; highlight?: boolean }[] = [
  { id: 'registry', label: 'Хүлээн авсан жагсаалт' },
  { id: 'bm1', label: 'НХМаягт БМ-1 (Хэвлэх)' },
  { id: 'act', label: 'Комиссын АКТ бэлтгэх', highlight: true },
];

const INVENTORY_SUB_TABS: { id: InventorySubTab; label: string; highlight?: boolean }[] = [
  { id: 'data', label: 'Тоо баримт бүртгэл' },
  { id: 'variances', label: 'Зөрүү & Дүгнэлт' },
  { id: 'writeoff', label: 'Актлах жагсаалт' },
  { id: 'print_summary', label: 'Нэгдсэн маягт (Хэвлэх)' },
  { id: 'preview', label: `PPT Танилцуулга (${SLIDES_META.length} слайд)`, highlight: true },
  { id: 'guide', label: 'Заавар' },
];

const TRANSFER_SUB_TABS: { id: TransferSubTab; label: string; highlight?: boolean }[] = [
  { id: 'registry', label: 'Шилжүүлгийн бүртгэл' },
  { id: 'act', label: 'Актын бэлэн загвар (Хэвлэх)' },
  { id: 'slides', label: 'PPT Танилцуулга (4 слайд)', highlight: true },
];

const WRITEOFF_SUB_TABS: { id: WriteOffSubTab; label: string; highlight?: boolean }[] = [
  { id: 'registry', label: 'Актлах бүртгэл' },
  { id: 'act', label: 'Актын бэлэн загвар (Хэвлэх)' },
  { id: 'slides', label: 'PPT Танилцуулга (4 слайд)', highlight: true },
];

function getModuleIcon(id: AppModule, className = 'w-4 h-4') {
  switch (id) {
    case 'home':
      return <LayoutGrid className={className} />;
    case 'assets':
      return <Database className={className} />;
    case 'inventory':
      return <ClipboardList className={className} />;
    case 'receiving':
      return <PackageCheck className={className} />;
    case 'transfer':
      return <ArrowRightLeft className={className} />;
    case 'writeoff_proposal':
      return <FileCheck2 className={className} />;
    case 'ai_assistant':
      return <Bot className={className} />;
    case 'access_registry':
      return <ShieldCheck className={className} />;
  }
}

interface AppSidebarProps {
  activeModule: AppModule;
  onSelectModule: (mod: AppModule) => void;
  visibleModules: { id: HomeTargetModule; label: string; shortLabel: string }[];
  onSignOut: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeModule,
  onSelectModule,
  visibleModules,
  onSignOut,
}) => {
  const [expanded, setExpanded] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const navItems: { id: AppModule; label: string; shortLabel: string }[] = [
    { id: 'home', label: 'Нүүр самбар', shortLabel: 'Нүүр' },
    ...visibleModules,
  ];

  return (
    <aside
      aria-label="Үндсэн цэс"
      className={`hidden lg:flex flex-col justify-between sticky top-4 h-[calc(100vh-2rem)] shrink-0 rounded-[24px] bg-gradient-to-b from-[#0A1633] via-[#0D1C42] to-[#112352] text-white shadow-[0_20px_44px_-14px_rgba(10,22,51,0.48)] border border-white/10 transition-[width] duration-200 ease-out print:hidden ${
        expanded ? 'w-[224px] px-3.5 py-4' : 'w-[76px] px-2.5 py-4 items-center'
      }`}
    >
      {/* Top Brand Mark */}
      <div className="space-y-5 w-full">
        <button
          type="button"
          onClick={() => onSelectModule('home')}
          title="ДТҮ · Нүүр самбар"
          className={`w-full flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/10 cursor-pointer ${
            expanded ? 'justify-start' : 'justify-center'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-white/95 flex items-center justify-center shrink-0 shadow-sm overflow-hidden p-1.5">
            <img
              src={DMP_IMAGES.logoColor}
              alt="ДТҮ"
              className="w-full h-full object-contain select-none"
            />
          </div>
          {expanded && (
            <div className="min-w-0 text-left">
              <div className="text-xs font-extrabold tracking-tight text-white truncate">
                ДТҮ Хөрөнгө
              </div>
              <div className="text-[10.5px] text-indigo-200/80 truncate">
                Тайлан &amp; Тооллого
              </div>
            </div>
          )}
        </button>

        {/* Primary Module Dock */}
        <nav className="space-y-1.5 w-full">
          {navItems.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`group relative w-full flex items-center gap-3 rounded-2xl transition-all duration-150 cursor-pointer ${
                  expanded ? 'px-3 py-2.5 justify-start' : 'h-11 justify-center'
                } ${
                  isActive
                    ? 'bg-white text-[#0B1736] shadow-[0_8px_20px_-6px_rgba(255,255,255,0.45)] font-bold'
                    : 'text-indigo-100/75 hover:text-white hover:bg-white/10'
                }`}
              >
                {getModuleIcon(
                  item.id,
                  `w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#0B1736]' : 'text-indigo-200/85 group-hover:text-white'
                  }`
                )}
                {expanded && (
                  <span className="text-xs truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Rail Actions */}
      <div className="space-y-1.5 pt-4 border-t border-white/10 w-full">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
          aria-label={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
          className={`w-full flex items-center gap-3 rounded-2xl text-indigo-200/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${
            expanded ? 'px-3 py-2.5 justify-start' : 'h-10 justify-center'
          }`}
        >
          {isDark ? (
            <Sun className="w-[18px] h-[18px] text-amber-300 shrink-0" />
          ) : (
            <Moon className="w-[18px] h-[18px] text-indigo-200 shrink-0" />
          )}
          {expanded && (
            <span className="text-xs">
              {isDark ? 'Өдрийн горим' : 'Шөнийн горим'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? 'Цэс хураах' : 'Цэс дэлгэх'}
          aria-label={expanded ? 'Цэс хураах' : 'Цэс дэлгэх'}
          className={`w-full flex items-center gap-3 rounded-2xl text-indigo-200/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer ${
            expanded ? 'px-3 py-2.5 justify-start' : 'h-10 justify-center'
          }`}
        >
          {expanded ? (
            <PanelLeftClose className="w-[18px] h-[18px] shrink-0" />
          ) : (
            <PanelLeftOpen className="w-[18px] h-[18px] shrink-0" />
          )}
          {expanded && <span className="text-xs">Цэс хураах</span>}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          title="Системээс гарах"
          aria-label="Системээс гарах"
          className={`w-full flex items-center gap-3 rounded-2xl text-indigo-200/80 hover:text-orange-200 hover:bg-white/10 transition-colors cursor-pointer ${
            expanded ? 'px-3 py-2.5 justify-start' : 'h-10 justify-center'
          }`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {expanded && <span className="text-xs">Системээс гарах</span>}
        </button>
      </div>
    </aside>
  );
};

interface AppHeaderProps {
  activeModule: AppModule;
  onSelectModule: (mod: AppModule) => void;
  visibleModules: { id: HomeTargetModule; label: string; shortLabel: string }[];
  authUser: User;
  ownProfile: StaffDirectoryProfile | null;
  canViewInventory: boolean;
  notifications: ActivityNotification[];
  unreadNotifCount: number;
  readNotifIds: Set<string>;
  onMarkAllRead: () => void;
  onMarkOneRead: (eventId: string) => void;
  onOpenRegistryTab: (tab: 'logs' | 'activity') => void;
  onOpenNewSessionModal: () => void;
  onSignOut: () => void;
  onGlobalAssetSearch: (query: string) => void;
  lastSavedLabel: string;
  onManualSave: () => void;
  isExporting: boolean;
  exportButtonLabel: string;
  onExportPptx: () => void;
  sessions: InventorySession[];
  activeSessionId: string;
  activeSessionLabel: string;
  onSelectSession: (id: string) => void;
  onDeleteCurrentSession: () => void;
  onDownloadBackup: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  inventoryTab: InventorySubTab;
  onSelectInventoryTab: (tab: InventorySubTab) => void;
  receivingTab: ReceivingSubTab;
  onSelectReceivingTab: (tab: ReceivingSubTab) => void;
  transferTab: TransferSubTab;
  onSelectTransferTab: (tab: TransferSubTab) => void;
  writeOffTab: WriteOffSubTab;
  onSelectWriteOffTab: (tab: WriteOffSubTab) => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeModule,
  onSelectModule,
  visibleModules,
  authUser,
  ownProfile,
  canViewInventory,
  notifications,
  unreadNotifCount,
  readNotifIds,
  onMarkAllRead,
  onMarkOneRead,
  onOpenRegistryTab,
  onOpenNewSessionModal,
  onSignOut,
  onGlobalAssetSearch,
  lastSavedLabel,
  onManualSave,
  isExporting,
  exportButtonLabel,
  onExportPptx,
  sessions,
  activeSessionId,
  activeSessionLabel,
  onSelectSession,
  onDeleteCurrentSession,
  onDownloadBackup,
  onImportBackup,
  inventoryTab,
  onSelectInventoryTab,
  receivingTab,
  onSelectReceivingTab,
  transferTab,
  onSelectTransferTab,
  writeOffTab,
  onSelectWriteOffTab,
}) => {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [quickQuery, setQuickQuery] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileSessionExpanded, setMobileSessionExpanded] = useState(false);
  const { isDark, setTheme, toggleTheme } = useTheme();

  const showCampaignStrip =
    activeModule === 'receiving' ||
    activeModule === 'transfer' ||
    activeModule === 'writeoff_proposal' ||
    (activeModule === 'inventory' && canViewInventory);

  const activeModuleTitle =
    activeModule === 'home'
      ? 'Удирдлагын самбар'
      : MODULES.find((m) => m.id === activeModule)?.label || 'Систем';

  const activeModuleShortTitle =
    activeModule === 'home'
      ? 'Нүүр'
      : MODULES.find((m) => m.id === activeModule)?.shortLabel || 'Систем';

  const displayName = ownProfile?.fullName || authUser.email || 'Ажилтан';
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const submitQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onGlobalAssetSearch(quickQuery.trim());
    setMobileSearchOpen(false);
  };

  // Bottom Navigation 4 primary items + 5th "More Menu" drawer trigger
  const primaryBottomItems: { id: AppModule; label: string }[] = [
    { id: 'home', label: 'Нүүр' },
    { id: 'assets', label: 'Хөрөнгө' },
    canViewInventory
      ? { id: 'inventory', label: 'Тооллого' }
      : { id: 'transfer', label: 'Шилжүүлэг' },
    { id: 'ai_assistant', label: 'AI Туслах' },
  ];

  const isMenuTabActive =
    mobileDrawerOpen ||
    activeModule === 'receiving' ||
    activeModule === 'writeoff_proposal' ||
    activeModule === 'access_registry' ||
    (canViewInventory && activeModule === 'transfer');

  const navigateFromDrawer = (mod: AppModule) => {
    onSelectModule(mod);
    setMobileDrawerOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-30 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-3 lg:pt-4 px-2 sm:px-5 lg:px-2 print:hidden">
        <div className="v35-card w-full min-w-0 rounded-2xl px-2.5 sm:px-4 lg:px-5 h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand (mobile) + Clean Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onSelectModule('home')}
              className="lg:hidden min-h-[40px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              aria-label="Нүүр хуудас"
            >
              <img
                src={isDark ? DMP_IMAGES.logoWhite : DMP_IMAGES.logoColor}
                alt="ДТҮ"
                className="h-5 sm:h-7 w-auto max-w-[44px] sm:max-w-none object-contain select-none"
              />
            </button>

            <div className="flex items-center gap-2 min-w-0 text-xs sm:text-[13px]">
              <button
                type="button"
                onClick={() => onSelectModule('home')}
                className="hidden sm:inline font-bold text-[#0B1736] dark:text-slate-100 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors shrink-0 cursor-pointer"
              >
                ДТҮ Хөрөнгө
              </button>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" />
              <span className="sm:hidden font-bold text-[#0B1736] dark:text-slate-100 truncate">
                {activeModuleShortTitle}
              </span>
              <span className="hidden sm:inline font-semibold text-[#0B1736] dark:text-slate-100 truncate">
                {activeModuleTitle}
              </span>
              <span aria-hidden="true" className="hidden xl:inline text-slate-300 dark:text-slate-600">
                ·
              </span>
              <span className="hidden xl:inline text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-[230px]">
                {activeSessionLabel}
              </span>
            </div>
          </div>

          {/* Center-Right Search + Controls */}
          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
            <form
              onSubmit={submitQuickSearch}
              className="hidden md:flex items-center gap-2 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-indigo-500/20 border border-slate-200/70 dark:border-slate-700/80 rounded-xl px-3 py-1.5 w-[210px] xl:w-[265px] transition-all"
            >
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Хөрөнгө, код, эзэмшигч хайх..."
                className="w-full bg-transparent text-xs text-[#0B1736] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
              />
              {quickQuery.trim() && (
                <button
                  type="submit"
                  className="text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-200 shrink-0 cursor-pointer"
                >
                  Олох
                </button>
              )}
            </form>

            {/* Mobile quick asset search toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className={`md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                mobileSearchOpen
                  ? 'bg-[#0B1736] dark:bg-indigo-600 text-white border-[#0B1736] dark:border-indigo-500'
                  : 'bg-white/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700'
              }`}
              title="Хөрөнгө хайх"
              aria-label="Хөрөнгө хайх"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Day / Night Mode Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              title={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
              aria-label={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600 shrink-0" />
              )}
              <span className="hidden xl:inline">
                {isDark ? 'Өдрийн' : 'Шөнийн'}
              </span>
            </button>

            <PWAInstallButton variant="compact" />

            <NotificationBell
              notifications={notifications}
              unreadCount={unreadNotifCount}
              readIds={readNotifIds}
              canViewInventory={canViewInventory}
              onMarkAllRead={onMarkAllRead}
              onMarkOneRead={onMarkOneRead}
              onOpenFullLog={() => onOpenRegistryTab('activity')}
            />

            {/* User Profile Button (Desktop / Tablet) */}
            <button
              type="button"
              onClick={() => onOpenRegistryTab('logs')}
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Ажилтны бүртгэл ба зөвшөөрлийн түүх"
            >
              <span className="w-7 h-7 rounded-lg bg-[#0B1736] dark:bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {initials || 'ДТ'}
              </span>
              <span className="text-left leading-tight">
                <span className="block text-xs font-bold text-[#0B1736] dark:text-slate-100 max-w-[135px] truncate">
                  {displayName}
                </span>
                {ownProfile?.department && (
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 max-w-[135px] truncate">
                    {ownProfile.department}
                  </span>
                )}
              </span>
            </button>

            {activeModule === 'home' ? (
              canViewInventory && (
                <button
                  type="button"
                  onClick={onOpenNewSessionModal}
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 text-orange-300" />
                  <span>Шинэ тооллого</span>
                </button>
              )
            ) : activeModule === 'access_registry' ||
              activeModule === 'assets' ||
              activeModule === 'ai_assistant' ||
              activeModule === 'receiving' ? (
              (activeModule === 'assets' || activeModule === 'receiving') && (
                <button
                  type="button"
                  onClick={onManualSave}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Одоогийн өгөгдлийг хадгалах"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{lastSavedLabel}</span>
                </button>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={onManualSave}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white/90 dark:bg-slate-800/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Одоогийн өгөгдлийг хадгалах"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{lastSavedLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={onExportPptx}
                  disabled={isExporting}
                  className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 rounded-xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-orange-300 shrink-0" />
                  <span>
                    {isExporting ? 'Бэлтгэж байна...' : exportButtonLabel}
                  </span>
                </button>
              </>
            )}

            {/* Desktop/Tablet Sign Out sits inside Sidebar on lg:, keep for sm..md */}
            <button
              type="button"
              onClick={onSignOut}
              className="hidden sm:inline-flex lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 rounded-xl transition-colors cursor-pointer"
              title="Системээс гарах"
              aria-label="Системээс гарах"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Quick Search Slide-Down */}
        {mobileSearchOpen && (
          <form
            onSubmit={submitQuickSearch}
            className="md:hidden mt-2 v35-card rounded-2xl p-2 flex items-center gap-2"
          >
            <Search className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
            <input
              type="text"
              autoFocus
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Хөрөнгө, код, эзэмшигч хайх..."
              className="flex-1 min-h-[40px] bg-transparent text-xs text-[#0B1736] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] px-3.5 rounded-xl bg-[#0B1736] dark:bg-indigo-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Хайх
            </button>
          </form>
        )}
      </header>

      {/* Period / Campaign Switcher & Sub-Navigation Strip */}
      {showCampaignStrip && (
        <div className="px-2 sm:px-5 lg:px-2 pt-2.5 sm:pt-3 print:hidden">
          <div className="v35-card w-full min-w-0 rounded-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 flex flex-col lg:flex-row lg:flex-wrap lg:items-center lg:justify-between gap-2 sm:gap-3">
            {/* Desktop / Tablet Full Controls + Collapsible Mobile Trigger & Mobile PPTX Button */}
            <div className="flex items-center justify-between gap-2 md:hidden w-full min-w-0">
              <button
                type="button"
                onClick={() => setMobileSessionExpanded((v) => !v)}
                className="min-h-[42px] flex-1 min-w-0 inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs text-[#0B1736] dark:text-slate-100 cursor-pointer"
              >
                <span className="truncate font-semibold min-w-0">
                  {canViewInventory ? 'Үе: ' : 'Бүртгэл: '}
                  <span className="font-mono font-normal text-slate-600 dark:text-slate-300">
                    {activeSessionLabel}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform ${
                    mobileSessionExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {activeModule === 'receiving' ? (
                <button
                  type="button"
                  onClick={onManualSave}
                  className="sm:hidden min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Хадгалах</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onExportPptx}
                  disabled={isExporting}
                  className="sm:hidden min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title={exportButtonLabel}
                >
                  <Download className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                  <span>{isExporting ? '...' : 'PPTX'}</span>
                </button>
              )}
            </div>

            <div
              className={`${
                mobileSessionExpanded ? 'flex' : 'hidden'
              } md:flex flex-wrap items-center gap-2 min-w-0`}
            >
              <button
                type="button"
                onClick={() => onSelectModule('home')}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                title="Нүүр цэс рүү буцах"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Нүүр
              </button>
              <span aria-hidden="true" className="hidden md:inline text-slate-300 dark:text-slate-600">
                |
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {canViewInventory ? 'Тооллогын үе:' : 'Бүртгэлийн үе:'}
              </span>
              <select
                value={activeSessionId}
                onChange={(e) => onSelectSession(e.target.value)}
                className="min-h-[40px] md:min-h-0 px-2.5 py-1 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl max-w-full sm:max-w-[260px]"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.periodType})
                  </option>
                ))}
              </select>

              {canViewInventory && (
                <button
                  type="button"
                  onClick={onOpenNewSessionModal}
                  className="min-h-[40px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200/80 dark:border-orange-800/70 rounded-xl cursor-pointer"
                  title="Шинэ жилийн эсвэл завсрын тооллогын үе нэмэх"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Шинэ тооллого
                </button>
              )}

              {canViewInventory && sessions.length > 1 && (
                <button
                  type="button"
                  onClick={onDeleteCurrentSession}
                  className="min-h-[40px] min-w-[40px] md:min-h-0 md:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg cursor-pointer"
                  title="Сонгосон тооллогын үеийг устгах"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="flex items-center gap-1 sm:pl-2 sm:border-l sm:border-slate-200 dark:sm:border-slate-700">
                <button
                  type="button"
                  onClick={onDownloadBackup}
                  className="min-h-[40px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  title="Датаг файл болгон хадгалах (JSON)"
                >
                  <FolderDown className="w-3.5 h-3.5" />
                  Нөөцлөх
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="min-h-[40px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  title="Хадгалсан JSON файлаас сэргээх"
                >
                  <FolderUp className="w-3.5 h-3.5" />
                  Сэргээх
                </button>
              </div>
            </div>

            {/* Horizontal Sub-Navigation Tabs */}
            <div className="w-full lg:w-auto min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
              {activeModule === 'receiving' &&
                RECEIVING_SUB_TABS.map((item) => {
                  const isActive = receivingTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectReceivingTab(item.id)}
                      className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? item.highlight
                            ? 'bg-[#0B1736] dark:bg-indigo-600 text-white font-semibold shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-[#0B1736] dark:text-white font-semibold border border-slate-200 dark:border-slate-700 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

              {activeModule === 'inventory' &&
                INVENTORY_SUB_TABS.map((item) => {
                  const isActive = inventoryTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectInventoryTab(item.id)}
                      className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? item.highlight
                            ? 'bg-[#0B1736] dark:bg-indigo-600 text-white font-semibold shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-[#0B1736] dark:text-white font-semibold border border-slate-200 dark:border-slate-700 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

              {activeModule === 'transfer' &&
                TRANSFER_SUB_TABS.map((item) => {
                  const isActive = transferTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTransferTab(item.id)}
                      className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? item.highlight
                            ? 'bg-[#0B1736] dark:bg-indigo-600 text-white font-semibold shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-[#0B1736] dark:text-white font-semibold border border-slate-200 dark:border-slate-700 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}

              {activeModule === 'writeoff_proposal' &&
                WRITEOFF_SUB_TABS.map((item) => {
                  const isActive = writeOffTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectWriteOffTab(item.id)}
                      className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 text-xs rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? item.highlight
                            ? 'bg-[#0B1736] dark:bg-indigo-600 text-white font-semibold shadow-xs'
                            : 'bg-white dark:bg-slate-800 text-[#0B1736] dark:text-white font-semibold border border-slate-200 dark:border-slate-700 shadow-xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1736] dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        onChange={onImportBackup}
        className="sr-only"
      />

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Гар утасны үндсэн цэс"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 shadow-[0_-8px_24px_-10px_rgba(15,23,42,0.12)] dark:shadow-[0_-8px_24px_-10px_rgba(0,0,0,0.45)] pb-[env(safe-area-inset-bottom)] print:hidden"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {primaryBottomItems.map((item) => {
            const isActive = activeModule === item.id && !mobileDrawerOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onSelectModule(item.id);
                }}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0B1736] dark:text-white font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0B1736] dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span className="absolute top-1 w-6 h-0.5 rounded-full bg-[#C2410C] dark:bg-orange-400" />
                )}
                {getModuleIcon(
                  item.id,
                  `w-5 h-5 shrink-0 ${
                    isActive
                      ? 'text-[#0B1736] dark:text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`
                )}
                <span className="text-[10.5px] leading-none tracking-tight truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileDrawerOpen((v) => !v)}
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors cursor-pointer ${
              isMenuTabActive
                ? 'text-[#0B1736] dark:text-white font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-[#0B1736] dark:hover:text-slate-200'
            }`}
          >
            {isMenuTabActive && (
              <span className="absolute top-1 w-6 h-0.5 rounded-full bg-[#C2410C] dark:bg-orange-400" />
            )}
            <Menu
              className={`w-5 h-5 shrink-0 ${
                isMenuTabActive
                  ? 'text-[#0B1736] dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            />
            <span className="text-[10.5px] leading-none tracking-tight">
              Цэс
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer ("Цэс") */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/55 dark:bg-black/70 backdrop-blur-xs flex items-end print:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl border-t border-slate-200 dark:border-slate-800 overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            {/* Staff Identity Card */}
            <div className="px-5 pt-2 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onOpenRegistryTab('logs');
                }}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
              >
                <span className="w-10 h-10 rounded-2xl bg-[#0B1736] dark:bg-indigo-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {initials || 'ДТ'}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B1736] dark:text-slate-100 truncate">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {ownProfile?.department || authUser.email}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl cursor-pointer"
                aria-label="Хаах"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Day / Night Mode Segmented Switcher */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
                  Харагдах горим
                </p>
                <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      !isDark
                        ? 'bg-white text-[#0B1736] shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Өдрийн горим</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isDark
                        ? 'bg-[#0B1736] text-white shadow-xs border border-indigo-400/30'
                        : 'text-slate-600 hover:text-[#0B1736]'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>Шөнийн горим</span>
                  </button>
                </div>
              </div>

              {/* Install App Banner inside Menu */}
              <PWAInstallButton
                variant="banner"
                onBeforeOpen={() => setMobileDrawerOpen(false)}
              />

              {/* Full Module Navigation Grid */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
                  Системийн бүх модулиуд
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {visibleModules.map((mod) => {
                    const active = activeModule === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => navigateFromDrawer(mod.id)}
                        className={`min-h-[52px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0B1736] dark:bg-indigo-600 text-white border-[#0B1736] dark:border-indigo-500 shadow-sm'
                            : 'bg-slate-50/90 dark:bg-slate-800/80 text-[#0B1736] dark:text-slate-100 border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span
                          className={`shrink-0 ${
                            active
                              ? 'text-orange-300'
                              : 'text-[#0B1736] dark:text-indigo-300'
                          }`}
                        >
                          {getModuleIcon(mod.id, 'w-4 h-4')}
                        </span>
                        <span className="text-xs font-semibold leading-tight">
                          {mod.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Save, Session & Backup Utilities */}
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Тооллогын үе:</span>
                  <span className="font-mono text-[#0B1736] dark:text-slate-100 font-semibold truncate max-w-[200px]">
                    {activeSessionLabel}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onManualSave();
                      setMobileDrawerOpen(false);
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>{lastSavedLabel}</span>
                  </button>
                  {canViewInventory && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        onOpenNewSessionModal();
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800/70 rounded-xl cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Шинэ тооллого</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onDownloadBackup();
                      setMobileDrawerOpen(false);
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer"
                  >
                    <FolderDown className="w-3.5 h-3.5" />
                    <span>JSON Нөөцлөх</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      importInputRef.current?.click();
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer"
                  >
                    <FolderUp className="w-3.5 h-3.5" />
                    <span>Сэргээх</span>
                  </button>
                </div>
              </div>

              {/* Sign Out */}
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  onSignOut();
                }}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950/80 border border-red-200 dark:border-red-900/60 rounded-2xl transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Системээс гарах</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

