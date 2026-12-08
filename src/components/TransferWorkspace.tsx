import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Camera,
  Copy,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AssetTransferItem,
  InventoryReportData,
  MasterAssetItem,
  TransferFormType,
  TransferStatus,
} from '../types/inventory';
import { formatInteger, formatMntMillions } from '../data/defaultReportData';
import { getDepartmentIdentity } from '../utils/departmentTheme';
import {
  getNormalizedAssetPhotos,
  withSyncedPhotoFields,
} from '../utils/imageUtils';
import {
  TRANSFER_SLIDES_META,
  TransferSlideCanvas,
} from './TransferSlideCanvas';
import { SlideDeckShell } from './SlideDeckShell';
import { useSlideDeck } from '../hooks/useSlideDeck';
import { TransferActTemplate } from './PrintableActs';
import {
  TRANSFER_FORM_OPTIONS,
  TRANSFER_STATUS_OPTIONS,
  TransferRegistrationModal,
} from './AssetRegistrationModals';
import { useTheme } from '../hooks/useThemeMode';

export type TransferSubTab = 'registry' | 'act' | 'slides';

interface TransferWorkspaceProps {
  data: InventoryReportData;
  subTab: TransferSubTab;
  onSubTabChange: (tab: TransferSubTab) => void;
  onChange: (next: InventoryReportData) => void;
  pendingAssetForCreate?: MasterAssetItem | null;
  onConsumePendingAsset?: () => void;
}

export const TransferWorkspace: React.FC<TransferWorkspaceProps> = ({
  data,
  subTab,
  onSubTabChange,
  onChange,
  pendingAssetForCreate,
  onConsumePendingAsset,
}) => {
  const { isDark } = useTheme();
  const netColor = isDark ? '#38BDF8' : '#0B2240';
  const depColor = isDark ? '#FB923C' : '#EA580C';
  const gridStroke = isDark ? '#334155' : '#E2E8F0';
  const tickFill = isDark ? '#94A3B8' : '#64748B';
  const yTickFill = isDark ? '#E2E8F0' : '#0B2240';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
    color: isDark ? '#F1F5F9' : '#0F172A',
    borderRadius: '8px',
    fontSize: '12px',
  };
  const {
    slideIndex,
    direction,
    animationKey,
    isFullscreen,
    setIsFullscreen,
    isAutoPlaying,
    toggleAutoPlay,
    goPrev,
    goNext,
    goToSlide,
    replayAnimation,
  } = useSlideDeck({
    totalSlides: TRANSFER_SLIDES_META.length,
    isActive: subTab === 'slides',
  });
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [formFilter, setFormFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedActId, setSelectedActId] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    item: AssetTransferItem;
  } | null>(null);

  const transfers = data.transfers || [];

  const makeBlankTransfer = (): AssetTransferItem => {
    const nextNum = transfers.length + 1;
    const year = data.meta.fiscalYear || '2026';
    return {
      id: `tr-${Date.now()}`,
      formType: 'ҮХ-4 Дотоод шилжүүлэг',
      transferDocNo: `${year}/${nextNum}`,
      transferDate: `${year} оны 11 сарын 28-ны өдөр`,
      assetCode: `ГҮ-503-0${nextNum + 10}`,
      registrationNo: `1-003ШШ${nextNum + 10}`,
      manufacturerCountry: 'Хятад',
      commissionedDate: '2019/05/15',
      dossierNo: `201900${nextNum + 10}`,
      lastDepDate: `${year}/10/31`,
      assetName: '',
      fromDepartment: data.departments[0]?.name || 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
      toDepartment: data.departments[1]?.name || 'Цувимал үйлдвэрлэх цех (ЦҮЦ)',
      fromDeptHead: 'Цехийн дарга',
      toDeptHead: 'Цехийн дарга',
      fromCustodian: '',
      toCustodian: '',
      fromAccountant: 'С.Халиун',
      toAccountant: 'С.Халиун',
      quantity: 1,
      originalCostMnt: 0,
      accumulatedDepMnt: 0,
      netBookValueMnt: 0,
      reason: 'Үйлдвэрлэлийн хэрэгцээ шаардлагын дагуу шилжүүлэв.',
      conditionNote: 'Хэвийн ажиллагаатай, иж бүрдэл бүрэн.',
      status: 'Хянагдаж буй',
    };
  };

  const openCreateModal = () => {
    setModalState({
      isOpen: true,
      mode: 'create',
      item: makeBlankTransfer(),
    });
  };

  useEffect(() => {
    if (!pendingAssetForCreate) return;
    const base = makeBlankTransfer();
    setModalState({
      isOpen: true,
      mode: 'create',
      item: {
        ...base,
        assetCode: pendingAssetForCreate.assetId,
        registrationNo: pendingAssetForCreate.assetCode,
        dossierNo: pendingAssetForCreate.assetCode,
        commissionedDate: pendingAssetForCreate.commissionedDate,
        lastDepDate: '2026/10/31',
        assetName: pendingAssetForCreate.name,
        fromDepartment: pendingAssetForCreate.departmentName,
        fromCustodian: pendingAssetForCreate.custodian,
        quantity: pendingAssetForCreate.bookQty,
        originalCostMnt: Number(
          (pendingAssetForCreate.originalCostMnt / 1_000_000).toFixed(4)
        ),
        accumulatedDepMnt: Number(
          (pendingAssetForCreate.accumulatedDepMnt / 1_000_000).toFixed(4)
        ),
        netBookValueMnt: Number(
          (pendingAssetForCreate.netBookValueMnt / 1_000_000).toFixed(4)
        ),
        ...withSyncedPhotoFields({}, getNormalizedAssetPhotos(pendingAssetForCreate)),
      },
    });
    onConsumePendingAsset?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAssetForCreate]);

  const openEditModal = (item: AssetTransferItem) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      item: { ...item },
    });
  };

  const duplicateItem = (source: AssetTransferItem) => {
    const nextNum = transfers.length + 1;
    const year = data.meta.fiscalYear || '2026';
    const cloned: AssetTransferItem = {
      ...source,
      id: `tr-${Date.now()}`,
      transferDocNo: `${year}/${nextNum}`,
      assetName: `${source.assetName} (хуулбар)`,
      status: 'Хянагдаж буй',
    };
    setModalState({
      isOpen: true,
      mode: 'create',
      item: cloned,
    });
  };

  const handleSaveModal = (saved: AssetTransferItem, openPrintAfter: boolean) => {
    if (!modalState) return;
    if (modalState.mode === 'create') {
      onChange({ ...data, transfers: [saved, ...transfers] });
    } else {
      onChange({
        ...data,
        transfers: transfers.map((t) => (t.id === saved.id ? saved : t)),
      });
    }
    setModalState(null);
    if (openPrintAfter) {
      setSelectedActId(saved.id);
      onSubTabChange('act');
    }
  };

  const removeItem = (id: string) => {
    onChange({
      ...data,
      transfers: transfers.filter((t) => t.id !== id),
    });
  };

  const updateStatusQuick = (id: string, status: TransferStatus) => {
    onChange({
      ...data,
      transfers: transfers.map((t) => (t.id === id ? { ...t, status } : t)),
    });
  };

  const totalQty = transfers.reduce((s, t) => s + t.quantity, 0);
  const totalOrig = transfers.reduce((s, t) => s + t.originalCostMnt, 0);
  const totalDep = transfers.reduce((s, t) => s + t.accumulatedDepMnt, 0);
  const totalNet = transfers.reduce((s, t) => s + t.netBookValueMnt, 0);

  const filteredTransfers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transfers.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      const ft: TransferFormType = t.formType || 'ҮХ-4 Дотоод шилжүүлэг';
      if (formFilter !== 'ALL' && ft !== formFilter) return false;
      if (!q) return true;
      return (
        t.transferDocNo.toLowerCase().includes(q) ||
        t.assetCode.toLowerCase().includes(q) ||
        t.assetName.toLowerCase().includes(q) ||
        t.fromDepartment.toLowerCase().includes(q) ||
        t.toDepartment.toLowerCase().includes(q) ||
        t.fromCustodian.toLowerCase().includes(q) ||
        t.toCustodian.toLowerCase().includes(q)
      );
    });
  }, [transfers, statusFilter, formFilter, searchQuery]);

  const chartData = useMemo(
    () =>
      transfers.map((t) => ({
        code: `${t.transferDocNo} (${getDepartmentIdentity(t.fromDepartment).code}→${getDepartmentIdentity(t.toDepartment).code})`,
        assetName: t.assetName,
        original: t.originalCostMnt,
        net: t.netBookValueMnt,
        dep: t.accumulatedDepMnt,
      })),
    [transfers]
  );

  if (subTab === 'act') {
    return <TransferActTemplate data={data} initialSelectedId={selectedActId} />;
  }

  if (subTab === 'slides') {
    return (
      <SlideDeckShell
        slidesMeta={TRANSFER_SLIDES_META}
        railTitle={`Шилжүүлэг · ${TRANSFER_SLIDES_META.length} слайд`}
        slideIndex={slideIndex}
        totalSlides={TRANSFER_SLIDES_META.length}
        isFullscreen={isFullscreen}
        isAutoPlaying={isAutoPlaying}
        onSelectSlide={goToSlide}
        onPrev={goPrev}
        onNext={goNext}
        onReplay={replayAnimation}
        onToggleAutoPlay={toggleAutoPlay}
        onOpenFullscreen={() => setIsFullscreen(true)}
        onCloseFullscreen={() => setIsFullscreen(false)}
        fullscreenFooterLeft={<span>{data.transferMeta.docTitle}</span>}
        renderCanvas={(fullscreenMode) => (
          <TransferSlideCanvas
            data={data}
            slideIndex={slideIndex}
            direction={direction}
            animationKey={animationKey}
            isFullscreen={fullscreenMode}
          />
        )}
      />
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-700">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0B2240] dark:text-slate-100">
            Үндсэн хөрөнгө шилжүүлгийн бүртгэл ба Баримтжуулалт
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            НХМаягт ҮХ-4, ҮХ-1, ҮХ-2 бүртгэлийг хөтөлж, А4 акт шууд хэвлэх болон танилцуулга бэлтгэнэ.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 min-h-[42px] py-2.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-orange-300" />
          Шинэ шилжүүлэг бүртгэх
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Нийт шилжүүлгийн баримт</p>
          <p className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 font-mono tabular-nums mt-1">
            {transfers.length} баримт ({formatInteger(totalQty)} ш)
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Нийт анхны өртөг</p>
          <p className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 font-mono tabular-nums mt-1">
            {formatMntMillions(totalOrig)} сая ₮
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Хуримтлагдсан элэгдэл</p>
          <p className="text-base sm:text-xl font-bold text-slate-700 dark:text-slate-200 font-mono tabular-nums mt-1">
            {formatMntMillions(totalDep)} сая ₮
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Шилжсэн үлдэгдэл өртөг</p>
          <p className="text-base sm:text-xl font-bold text-[#C2410C] dark:text-orange-400 font-mono tabular-nums mt-1">
            {formatMntMillions(totalNet)} сая ₮
          </p>
        </div>
      </div>

      {/* Search, Filter & Clean Registry Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-0 w-full md:max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Баримт №, хөрөнгийн код, нэр, цехээр хайх..."
              className="w-full pl-9 pr-3 min-h-[40px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
            <select
              value={formFilter}
              onChange={(e) => setFormFilter(e.target.value)}
              className="w-full sm:w-auto px-2.5 min-h-[40px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
            >
              <option value="ALL">Бүх маягт ({transfers.length})</option>
              {TRANSFER_FORM_OPTIONS.map((ft) => (
                <option key={ft.value} value={ft.value}>
                  {ft.value}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar">
              {[
                { id: 'ALL', label: `Бүгд` },
                ...TRANSFER_STATUS_OPTIONS.map((st) => ({ id: st, label: st })),
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`px-2.5 min-h-[34px] py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === opt.id
                      ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-700">
          {filteredTransfers.length === 0 ? (
            <div className="py-10 px-4 text-center text-slate-500 dark:text-slate-400 text-xs space-y-3">
              <p>Хайлт эсвэл шүүлтүүрт тохирох шилжүүлгийн бүртгэл олдсонгүй.</p>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-orange-300" />
                Шинэ шилжүүлэг бүртгэх
              </button>
            </div>
          ) : (
            filteredTransfers.map((item) => {
              const fromTheme = getDepartmentIdentity(item.fromDepartment);
              const toTheme = getDepartmentIdentity(item.toDepartment);
              const photos = getNormalizedAssetPhotos(item);
              const photoCount = photos.length;
              return (
                <div key={item.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="shrink-0 w-12 h-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center relative cursor-pointer"
                      aria-label="Зураг болон мэдээлэл засах"
                    >
                      {photos[0] ? (
                        <>
                          <img
                            src={photos[0]}
                            alt={item.assetName}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-mono font-bold bg-[#0B2240]/85 text-white rounded-xs">
                            {photoCount}
                          </span>
                        </>
                      ) : (
                        <Camera className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-mono font-bold text-[#C2410C] dark:text-orange-400">
                          № {item.transferDocNo}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">·</span>
                        <span className="font-medium text-[#0B2240] dark:text-slate-200">
                          {item.formType || 'ҮХ-4 Дотоод шилжүүлэг'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="font-bold text-[13px] text-[#0B2240] dark:text-slate-100 text-left leading-snug mt-0.5 cursor-pointer"
                      >
                        {item.assetName}
                      </button>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.assetCode} · {item.transferDate}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-[11px]">
                    <div className="min-w-0">
                      <span className="text-slate-500 dark:text-slate-400 block">Шилжилт</span>
                      <span className="font-bold text-[#0B2240] dark:text-slate-100">
                        {fromTheme.code} → {toTheme.code}
                      </span>
                      <span className="block text-slate-500 dark:text-slate-400 truncate">
                        {item.fromCustodian || '—'} → {item.toCustodian || '—'}
                      </span>
                    </div>
                    <div className="text-right font-mono">
                      <span className="text-slate-500 dark:text-slate-400 block font-sans">Үлдэгдэл / Тоо</span>
                      <span className="font-bold text-[#0B2240] dark:text-slate-100">
                        {formatMntMillions(item.netBookValueMnt)} сая ₮
                      </span>
                      <span className="block text-slate-500 dark:text-slate-400">
                        {formatInteger(item.quantity)} ш
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        updateStatusQuick(item.id, e.target.value as TransferStatus)
                      }
                      className="flex-1 min-w-0 px-2.5 min-h-[40px] py-1 text-[11px] font-semibold bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md cursor-pointer"
                    >
                      {TRANSFER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md cursor-pointer"
                        title="Засах"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedActId(item.id);
                          onSubTabChange('act');
                        }}
                        className="inline-flex items-center gap-1 px-3 min-h-[40px] text-[11px] font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-orange-300" />
                        Акт
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md cursor-pointer"
                        title="Устгах"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold">
                <th className="py-3 px-4 w-16">Зураг</th>
                <th className="py-3 px-3">Баримт · Маягт</th>
                <th className="py-3 px-3">Хөрөнгийн код ба Нэр</th>
                <th className="py-3 px-3">Хаанаас → Хаашаа</th>
                <th className="py-3 px-3 text-right">Анхны / Үлдэх (сая ₮)</th>
                <th className="py-3 px-3">Төлөв</th>
                <th className="py-3 px-4 text-right">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
                    <p>Хайлт эсвэл шүүлтүүрт тохирох шилжүүлгийн бүртгэл олдсонгүй.</p>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-orange-300" />
                      Шинэ шилжүүлэг бүртгэх
                    </button>
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((item) => {
                  const fromTheme = getDepartmentIdentity(item.fromDepartment);
                  const toTheme = getDepartmentIdentity(item.toDepartment);
                  const photos = getNormalizedAssetPhotos(item);
                  const photoCount = photos.length;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors align-top"
                    >
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Зураг болон мэдээлэл засах"
                          className="w-12 h-10 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center relative cursor-pointer"
                        >
                          {photos[0] ? (
                            <img
                              src={photos[0]}
                              alt={item.assetName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Camera className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                          )}
                        </button>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1 text-center">
                          {photoCount} зураг
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#C2410C] dark:text-orange-400">
                          № {item.transferDocNo}
                        </p>
                        <p className="text-[11px] font-medium text-[#0B2240] dark:text-slate-200 mt-0.5">
                          {item.formType || 'ҮХ-4 Дотоод шилжүүлэг'}
                        </p>
                        <p className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.transferDate}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[260px]">
                        <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {item.assetCode}
                          {item.registrationNo ? ` · ${item.registrationNo}` : ''}
                        </p>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="font-semibold text-[#0B2240] dark:text-slate-100 hover:text-[#C2410C] dark:hover:text-orange-400 text-left mt-0.5 cursor-pointer"
                        >
                          {item.assetName}
                        </button>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {item.reason}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[220px]">
                        <p className="text-[#0B2240] dark:text-slate-100 font-medium">
                          {fromTheme.code} → {toTheme.code}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                          {item.fromCustodian || '—'} → {item.toCustodian || '—'}
                        </p>
                        <p className="text-[10.5px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                          {item.fromDepartment}
                        </p>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="text-slate-600 dark:text-slate-400">
                          {formatMntMillions(item.originalCostMnt)}
                        </p>
                        <p className="font-bold text-[#0B2240] dark:text-slate-100 mt-0.5">
                          {formatMntMillions(item.netBookValueMnt)} сая ₮
                        </p>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatInteger(item.quantity)} ш
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <select
                          value={item.status}
                          onChange={(e) =>
                            updateStatusQuick(item.id, e.target.value as TransferStatus)
                          }
                          className="px-2 py-1 text-[11px] font-medium bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded cursor-pointer"
                        >
                          {TRANSFER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Дэлгэрэнгүй засах"
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateItem(item)}
                            title="Хувилан шинээр бүртгэх"
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedActId(item.id);
                              onSubTabChange('act');
                            }}
                            title="А4 акт хэвлэх"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded cursor-pointer"
                          >
                            <Printer className="w-3 h-3 text-orange-300" />
                            Акт
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            title="Устгах"
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transfer Metadata */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
          Шилжүүлгийн тайлангийн ерөнхий мэдээлэл
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Тайлангийн гарчиг
            </label>
            <input
              type="text"
              value={data.transferMeta.docTitle}
              onChange={(e) =>
                onChange({
                  ...data,
                  transferMeta: { ...data.transferMeta, docTitle: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Үндэслэл / Тушаал шийдвэр
            </label>
            <input
              type="text"
              value={data.transferMeta.orderRef}
              onChange={(e) =>
                onChange({
                  ...data,
                  transferMeta: { ...data.transferMeta, orderRef: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Бэлтгэсэн огноо
            </label>
            <input
              type="text"
              value={data.transferMeta.preparedDate}
              onChange={(e) =>
                onChange({
                  ...data,
                  transferMeta: { ...data.transferMeta, preparedDate: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Нэгдсэн тайлбар / Тэмдэглэл
            </label>
            <textarea
              rows={2}
              value={data.transferMeta.summaryNote}
              onChange={(e) =>
                onChange({
                  ...data,
                  transferMeta: { ...data.transferMeta, summaryNote: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
        </div>
      </section>

      {/* Recharts Cost Breakdown by Transfer */}
      {chartData.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                Шилжүүлэг тус бүрийн үлдэгдэл ба элэгдлийн харьцаа (сая ₮)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Анхны өртгийг цэвэр үлдэгдэл болон хуримтлагдсан элэгдлээр харуулав.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#0B2240] dark:text-sky-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0B2240] dark:bg-sky-400" />
                Үлдэгдэл өртөг
              </span>
              <span className="flex items-center gap-1.5 text-[#C2410C] dark:text-orange-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EA580C] dark:bg-orange-400" />
                Элэгдэл
              </span>
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                <XAxis type="number" tick={{ fontSize: 11, fill: tickFill }} />
                <YAxis
                  type="category"
                  dataKey="code"
                  width={185}
                  tick={{ fontSize: 11, fill: yTickFill, fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                  formatter={(value: unknown, name: unknown) => [
                    `${formatMntMillions(Number(value) || 0)} сая ₮`,
                    name === 'net' ? 'Үлдэгдэл өртөг' : 'Хуримтлагдсан элэгдэл',
                  ]}
                />
                <Bar dataKey="net" stackId="t" fill={netColor} barSize={18} />
                <Bar dataKey="dep" stackId="t" fill={depColor} radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Modal Wizard for Create / Edit */}
      {modalState && (
        <TransferRegistrationModal
          isOpen={modalState.isOpen}
          mode={modalState.mode}
          initialItem={modalState.item}
          data={data}
          onClose={() => setModalState(null)}
          onSave={handleSaveModal}
        />
      )}
    </div>
  );
};
