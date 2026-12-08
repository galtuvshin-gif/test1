import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Home, Lock } from 'lucide-react';
import { SLIDES_META } from './data/defaultReportData';
import { MasterAssetItem } from './types/inventory';
import { recordActivityNotification } from './services/accessRegistry';
import { useAppRealtimeState } from './hooks/useAppRealtimeState';
import { useInventorySessions } from './hooks/useInventorySessions';
import { useSlideDeck } from './hooks/useSlideDeck';
import { AccessNoticeGate } from './components/AccessNoticeGate';
import {
  AppHeader,
  AppModule,
  AppSidebar,
  InventorySubTab,
  MODULES,
} from './components/AppHeader';
import { HomeMenu, HomeTargetModule } from './components/HomeMenu';
import { NewSessionModal } from './components/NewSessionModal';
import { NotificationToastStack } from './components/NotificationCenter';
import { OfflineIndicator } from './components/PWAInstallPrompt';
import type { TransferSubTab } from './components/TransferWorkspace';
import type { WriteOffSubTab } from './components/WriteOffProposalWorkspace';
import type { ReceivingSubTab } from './components/ReceivingWorkspace';
import type { RegistrySubTab } from './components/AccessRegistryView';
import type { AiWorkspaceSubTab } from './components/AiAssistantWorkspace';

const InventorySlideDeckView = lazy(() =>
  import('./components/InventorySlideDeckView').then((m) => ({
    default: m.InventorySlideDeckView,
  }))
);

const DataEditor = lazy(() =>
  import('./components/DataEditor').then((m) => ({ default: m.DataEditor }))
);
const VarianceEditor = lazy(() =>
  import('./components/VarianceEditor').then((m) => ({
    default: m.VarianceEditor,
  }))
);
const WriteOffEditor = lazy(() =>
  import('./components/WriteOffEditor').then((m) => ({
    default: m.WriteOffEditor,
  }))
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const TransferWorkspace = lazy(() =>
  import('./components/TransferWorkspace').then((m) => ({
    default: m.TransferWorkspace,
  }))
);
const ReceivingWorkspace = lazy(() =>
  import('./components/ReceivingWorkspace').then((m) => ({
    default: m.ReceivingWorkspace,
  }))
);
const WriteOffProposalWorkspace = lazy(() =>
  import('./components/WriteOffProposalWorkspace').then((m) => ({
    default: m.WriteOffProposalWorkspace,
  }))
);
const InventorySummaryPrintView = lazy(() =>
  import('./components/PrintableActs').then((m) => ({
    default: m.InventorySummaryPrintView,
  }))
);
const AccessRegistryView = lazy(() =>
  import('./components/AccessRegistryView').then((m) => ({
    default: m.AccessRegistryView,
  }))
);
const AssetDatabaseView = lazy(() =>
  import('./components/AssetDatabaseView').then((m) => ({
    default: m.AssetDatabaseView,
  }))
);
const AiAssistantWorkspace = lazy(() =>
  import('./components/AiAssistantWorkspace').then((m) => ({
    default: m.AiAssistantWorkspace,
  }))
);

const WorkspaceFallback: React.FC = () => (
  <div className="flex-1 flex items-center justify-center p-12 text-xs font-medium text-slate-500 dark:text-slate-400">
    Хэсгийг ачаалж байна...
  </div>
);

export default function App() {
  const realtime = useAppRealtimeState();
  const sessionStore = useInventorySessions({
    authUser: realtime.authUser,
    ownProfile: realtime.ownProfile,
    hasAcceptedNotice: realtime.hasAcceptedNotice,
    canSyncCloud: realtime.canViewInventory,
  });

  const [activeModule, setActiveModule] = useState<AppModule>('home');
  const [inventoryTab, setInventoryTab] = useState<InventorySubTab>('data');
  const [receivingTab, setReceivingTab] = useState<ReceivingSubTab>('registry');
  const [transferTab, setTransferTab] = useState<TransferSubTab>('registry');
  const [writeOffTab, setWriteOffTab] = useState<WriteOffSubTab>('registry');
  const [registryTab, setRegistryTab] = useState<RegistrySubTab>('logs');
  const [aiTab, setAiTab] = useState<AiWorkspaceSubTab>('chat');
  const [jumpWriteOffActId, setJumpWriteOffActId] = useState<string | null>(null);
  const [globalAssetSearch, setGlobalAssetSearch] = useState<string | undefined>(undefined);
  const [assetDeptFilter, setAssetDeptFilter] = useState<string | undefined>(undefined);
  const [pendingAssetForTransfer, setPendingAssetForTransfer] =
    useState<MasterAssetItem | null>(null);
  const [pendingAssetForWriteOff, setPendingAssetForWriteOff] =
    useState<MasterAssetItem | null>(null);

  const [showNewSessionModal, setShowNewSessionModal] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const exportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const inventoryDeck = useSlideDeck({
    totalSlides: SLIDES_META.length,
    isActive:
      activeModule === 'inventory' &&
      realtime.canViewInventory &&
      inventoryTab === 'preview',
    allowFShortcut: true,
  });

  const visibleModules = useMemo(
    () =>
      realtime.canViewInventory
        ? MODULES
        : MODULES.filter((m) => m.id !== 'inventory'),
    [realtime.canViewInventory]
  );

  const departmentSuggestions = useMemo(
    () => sessionStore.data.departments.map((d) => d.name),
    [sessionStore.data.departments]
  );

  const exportButtonLabel =
    activeModule === 'inventory'
      ? 'Тооллогын PPTX'
      : activeModule === 'transfer'
      ? 'Шилжүүлгийн PPTX'
      : 'Актлах PPTX';

  const handleExportPptx = async () => {
    if (isExporting) return;
    if (activeModule === 'inventory' && !realtime.canViewInventory) return;
    if (exportTimerRef.current) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    setIsExporting(true);
    setExportStatus('idle');
    try {
      if (activeModule === 'inventory') {
        const { exportInventoryPptx } = await import('./utils/exportPptx');
        await exportInventoryPptx(sessionStore.data);
      } else if (activeModule === 'transfer') {
        const { exportTransferPptx } = await import('./utils/exportModulePptx');
        await exportTransferPptx(sessionStore.data);
      } else {
        const { exportWriteOffProposalPptx } = await import(
          './utils/exportModulePptx'
        );
        await exportWriteOffProposalPptx(sessionStore.data);
      }
      setExportStatus('success');
      if (realtime.authUser) {
        void recordActivityNotification({
          user: realtime.authUser,
          profile: realtime.ownProfile,
          module:
            activeModule === 'transfer'
              ? 'Шилжүүлэг'
              : activeModule === 'writeoff_proposal'
              ? 'Актлах санал'
              : 'Тооллого',
          action: 'export',
          summary: `${exportButtonLabel} танилцуулга татсан`,
          sessionName: sessionStore.activeSession.name,
        }).catch((err) => console.error('Activity log error:', err));
      }
      exportTimerRef.current = window.setTimeout(() => {
        setExportStatus('idle');
      }, 3500);
    } catch (err) {
      console.error('PPTX export failed:', err);
      setExportStatus('error');
      exportTimerRef.current = window.setTimeout(() => {
        setExportStatus('idle');
      }, 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleNavigateFromHome = (module: HomeTargetModule, subTab?: string) => {
    if (module === 'inventory' && !realtime.canViewInventory) return;
    setActiveModule(module);
    if (module === 'inventory' && subTab) {
      setInventoryTab(subTab as InventorySubTab);
    } else if (module === 'receiving' && subTab) {
      setReceivingTab(subTab as ReceivingSubTab);
    } else if (module === 'transfer' && subTab) {
      setTransferTab(subTab as TransferSubTab);
    } else if (module === 'writeoff_proposal' && subTab) {
      setWriteOffTab(subTab as WriteOffSubTab);
    } else if (module === 'ai_assistant' && subTab) {
      setAiTab(subTab as AiWorkspaceSubTab);
    } else if (module === 'access_registry' && subTab) {
      setRegistryTab(subTab as RegistrySubTab);
    }
  };

  const handleGlobalAssetSearch = (query: string) => {
    setGlobalAssetSearch(query);
    setAssetDeptFilter('ALL');
    setActiveModule('assets');
  };

  const handleOpenDepartmentAssets = (deptName: string) => {
    setAssetDeptFilter(deptName);
    setGlobalAssetSearch('');
    setActiveModule('assets');
  };

  const handleSignOut = async () => {
    await realtime.handleSignOut();
    setActiveModule('home');
  };

  const startTransferFromAsset = (asset: MasterAssetItem) => {
    setPendingAssetForTransfer(asset);
    setActiveModule('transfer');
    setTransferTab('registry');
  };

  const startWriteOffFromAsset = (asset: MasterAssetItem) => {
    setPendingAssetForWriteOff(asset);
    setActiveModule('writeoff_proposal');
    setWriteOffTab('registry');
  };

  if (!realtime.hasAcceptedNotice || !realtime.authUser) {
    return (
      <AccessNoticeGate
        companyName={sessionStore.data.meta.companyName}
        orderNumber={sessionStore.data.meta.orderNumber}
        departmentSuggestions={departmentSuggestions}
        authReady={realtime.authReady}
        authUser={realtime.authUser}
        existingProfile={realtime.ownProfile}
        existingPrivate={realtime.ownPrivate}
        profileLoading={realtime.profileLoading}
        onAccept={realtime.handleAcceptNotice}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row lg:gap-4 lg:px-4 text-[#0F172A] dark:text-slate-100 print:block print:p-0">
      <AppSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        visibleModules={visibleModules}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex-1 min-w-0 flex flex-col print:block">
        <AppHeader
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          visibleModules={visibleModules}
          authUser={realtime.authUser}
          ownProfile={realtime.ownProfile}
          canViewInventory={realtime.canViewInventory}
          notifications={realtime.visibleActivityNotifications}
          unreadNotifCount={realtime.unreadNotifCount}
          readNotifIds={realtime.readNotifIds}
          onMarkAllRead={realtime.markAllNotifsRead}
          onMarkOneRead={realtime.markNotifRead}
          onOpenRegistryTab={(tab) => {
            setActiveModule('access_registry');
            setRegistryTab(tab);
          }}
          onOpenNewSessionModal={() => setShowNewSessionModal(true)}
          onSignOut={() => void handleSignOut()}
          onGlobalAssetSearch={handleGlobalAssetSearch}
          lastSavedLabel={sessionStore.lastSavedLabel}
          onManualSave={sessionStore.handleManualSave}
          isExporting={isExporting}
          exportButtonLabel={exportButtonLabel}
          onExportPptx={handleExportPptx}
          sessions={sessionStore.sessions}
          activeSessionId={sessionStore.activeSessionId}
          activeSessionLabel={`${sessionStore.activeSession.name} (${sessionStore.activeSession.periodType})`}
          onSelectSession={sessionStore.setActiveSessionId}
          onDeleteCurrentSession={sessionStore.deleteCurrentSession}
          onDownloadBackup={sessionStore.handleDownloadJsonBackup}
          onImportBackup={sessionStore.handleImportJsonBackup}
          inventoryTab={inventoryTab}
          onSelectInventoryTab={setInventoryTab}
          receivingTab={receivingTab}
          onSelectReceivingTab={setReceivingTab}
          transferTab={transferTab}
          onSelectTransferTab={setTransferTab}
          writeOffTab={writeOffTab}
          onSelectWriteOffTab={setWriteOffTab}
        />

        {sessionStore.storageWarning && (
          <div className="mx-3 sm:mx-5 lg:mx-2 mt-3 rounded-2xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/70 px-6 py-2 text-xs text-amber-800 dark:text-amber-200 text-center print:hidden">
            Хэт олон зураг хадгалсан тул хөтчийн санах ой дүүрсэн байна. &quot;Нөөцлөх&quot; товчоор файлаар хадгалж авна уу.
          </div>
        )}

        {sessionStore.backupMessage && (
          <div className="fixed bottom-[80px] lg:bottom-5 left-3 sm:left-5 z-50 px-4 py-2.5 rounded-2xl shadow-xl border bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B1736] dark:text-slate-100 print:hidden">
            {sessionStore.backupMessage}
          </div>
        )}

        {exportStatus !== 'idle' && (
          <div className="fixed bottom-[80px] lg:bottom-5 left-3 sm:left-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-slate-200 dark:border-slate-700 text-[#0B1736] dark:text-slate-100 print:hidden">
            {exportStatus === 'success' ? (
              <>
                <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Microsoft PowerPoint (.pptx) файл амжилттай татагдлаа.</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>Файл үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.</span>
              </>
            )}
          </div>
        )}

        {showNewSessionModal && (
          <NewSessionModal
            onClose={() => setShowNewSessionModal(false)}
            onCreate={sessionStore.createSession}
          />
        )}

        <main className="flex-1 min-w-0 w-full flex flex-col pb-24 lg:pb-6 print:block print:p-0">
          {activeModule === 'home' && (
            <HomeMenu
              data={sessionStore.data}
              activeSessionLabel={`${sessionStore.activeSession.name} (${sessionStore.activeSession.periodType})`}
              currentUser={realtime.authUser}
              currentStaff={realtime.ownProfile}
              currentEmail={realtime.authUser.email}
              isAdmin={realtime.isAdmin}
              canViewInventory={realtime.canViewInventory}
              acceptanceCount={realtime.acceptanceLogs.length}
              activityCount={realtime.visibleActivityNotifications.length}
              chatMessages={realtime.chatMessages}
              chatError={realtime.chatError}
              messengerConfig={realtime.messengerConfig}
              unreadChatCount={realtime.unreadChatCount}
              openIssueCount={realtime.openIssueCount}
              onMarkChatSeen={realtime.markChatSeen}
              onSendChatMessage={realtime.handleSendChatMessage}
              onToggleChatStatus={realtime.handleToggleChatStatus}
              onDeleteChatMessage={realtime.handleDeleteChatMessage}
              onSaveMessengerConfig={realtime.handleSaveMessengerConfig}
              onNavigate={handleNavigateFromHome}
              onOpenDepartmentAssets={handleOpenDepartmentAssets}
            />
          )}

          {activeModule === 'assets' && (
            <Suspense fallback={<WorkspaceFallback />}>
              <AssetDatabaseView
                data={sessionStore.data}
                canViewInventory={realtime.canViewInventory}
                externalSearchQuery={globalAssetSearch}
                externalDeptFilter={assetDeptFilter}
                onChange={sessionStore.updateCurrentData}
                onStartTransferFromAsset={startTransferFromAsset}
                onStartWriteOffFromAsset={startWriteOffFromAsset}
              />
            </Suspense>
          )}

          {activeModule === 'ai_assistant' && (
            <Suspense fallback={<WorkspaceFallback />}>
              <AiAssistantWorkspace
                data={sessionStore.data}
                initialTab={aiTab}
                onChange={sessionStore.updateCurrentData}
                onStartTransferFromAsset={startTransferFromAsset}
                onStartWriteOffFromAsset={startWriteOffFromAsset}
              />
            </Suspense>
          )}

          {activeModule === 'access_registry' && (
            <Suspense fallback={<WorkspaceFallback />}>
              <AccessRegistryView
                companyName={sessionStore.data.meta.companyName}
                orderNumber={sessionStore.data.meta.orderNumber}
                departmentSuggestions={departmentSuggestions}
                authUser={realtime.authUser}
                isAdmin={realtime.isAdmin}
                directory={realtime.directoryList}
                privateContacts={realtime.privateContactList}
                acceptanceLogs={realtime.acceptanceLogs}
                activityNotifications={realtime.visibleActivityNotifications}
                initialTab={registryTab}
              />
            </Suspense>
          )}

          {activeModule === 'inventory' && !realtime.canViewInventory && (
            <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
              <div className="max-w-md w-full v35-card rounded-3xl p-5 sm:p-7 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/70 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-[#C2410C] dark:text-orange-400" />
                </div>
                <h2 className="text-base font-bold text-[#0B1736] dark:text-slate-100">
                  Тооллогын хэсэгт хандах эрх хязгаарлагдсан
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Энэ хэсгийг зөвхөн Нягтлан бодогч, Нярав эсвэл админаас тусгай зөвшөөрөл олгогдсон ажилтан харах боломжтой.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveModule('home')}
                  className="w-full sm:w-auto justify-center min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-xl cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>Нүүр цэс рүү буцах</span>
                </button>
              </div>
            </div>
          )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'data' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <DataEditor
              data={sessionStore.data}
              onChange={sessionStore.updateCurrentData}
              onReset={sessionStore.handleResetData}
            />
          </Suspense>
        )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'variances' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <VarianceEditor
              data={sessionStore.data}
              onChange={sessionStore.updateCurrentData}
            />
          </Suspense>
        )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'writeoff' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <WriteOffEditor
              data={sessionStore.data}
              onChange={sessionStore.updateCurrentData}
              onOpenAct={(itemId) => {
                setJumpWriteOffActId(itemId);
                setActiveModule('writeoff_proposal');
                setWriteOffTab('act');
              }}
            />
          </Suspense>
        )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'print_summary' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <InventorySummaryPrintView data={sessionStore.data} />
          </Suspense>
        )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'preview' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <InventorySlideDeckView
              data={sessionStore.data}
              onChange={sessionStore.updateCurrentData}
              slideIndex={inventoryDeck.slideIndex}
              direction={inventoryDeck.direction}
              animationKey={inventoryDeck.animationKey}
              isFullscreen={inventoryDeck.isFullscreen}
              isAutoPlaying={inventoryDeck.isAutoPlaying}
              onSelectSlide={inventoryDeck.goToSlide}
              onPrev={inventoryDeck.goPrev}
              onNext={inventoryDeck.goNext}
              onReplay={inventoryDeck.replayAnimation}
              onToggleAutoPlay={inventoryDeck.toggleAutoPlay}
              onOpenFullscreen={() => inventoryDeck.setIsFullscreen(true)}
              onCloseFullscreen={() => inventoryDeck.setIsFullscreen(false)}
            />
          </Suspense>
        )}

        {activeModule === 'inventory' && realtime.canViewInventory && inventoryTab === 'guide' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <GuideView
              onGoPreview={() => setInventoryTab('preview')}
              onGoEdit={() => setInventoryTab('data')}
              onExportPptx={handleExportPptx}
            />
          </Suspense>
        )}

        {activeModule === 'receiving' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <ReceivingWorkspace
              data={sessionStore.data}
              subTab={receivingTab}
              onSubTabChange={setReceivingTab}
              onChange={sessionStore.updateCurrentData}
            />
          </Suspense>
        )}

        {activeModule === 'transfer' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <TransferWorkspace
              data={sessionStore.data}
              subTab={transferTab}
              onSubTabChange={setTransferTab}
              onChange={sessionStore.updateCurrentData}
              pendingAssetForCreate={pendingAssetForTransfer}
              onConsumePendingAsset={() => setPendingAssetForTransfer(null)}
            />
          </Suspense>
        )}

        {activeModule === 'writeoff_proposal' && (
          <Suspense fallback={<WorkspaceFallback />}>
            <WriteOffProposalWorkspace
              data={sessionStore.data}
              subTab={writeOffTab}
              onSubTabChange={setWriteOffTab}
              onChange={sessionStore.updateCurrentData}
              initialActId={jumpWriteOffActId}
              pendingAssetForCreate={pendingAssetForWriteOff}
              onConsumePendingAsset={() => setPendingAssetForWriteOff(null)}
            />
          </Suspense>
        )}
      </main>
      </div>

      <NotificationToastStack
        toasts={realtime.visibleToasts}
        onDismiss={realtime.dismissToast}
        onOpenLog={(eventId) => {
          realtime.markNotifRead(eventId);
          realtime.dismissToast(eventId);
          setActiveModule('access_registry');
          setRegistryTab('activity');
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
