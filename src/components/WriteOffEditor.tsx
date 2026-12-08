import React, { useEffect, useMemo, useState } from 'react';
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
  InventoryReportData,
  MasterAssetItem,
  WriteOffAssetItem,
} from '../types/inventory';
import {
  formatExactMntFromMillions,
  formatInteger,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { getMasterAssetCategory } from '../data/masterAssets2026';
import { getDepartmentIdentity } from '../utils/departmentTheme';
import {
  getNormalizedAssetPhotos,
  withSyncedPhotoFields,
} from '../utils/imageUtils';
import {
  mapMasterCategoryToWriteOffType,
  WRITEOFF_DISPOSAL_OPTIONS,
  WriteOffRegistrationModal,
} from './AssetRegistrationModals';

interface WriteOffEditorProps {
  data: InventoryReportData;
  onChange: (next: InventoryReportData) => void;
  hideHeader?: boolean;
  onOpenAct?: (itemId: string) => void;
  pendingAssetForCreate?: MasterAssetItem | null;
  onConsumePendingAsset?: () => void;
}

export const WriteOffEditor: React.FC<WriteOffEditorProps> = ({
  data,
  onChange,
  hideHeader = false,
  onOpenAct,
  pendingAssetForCreate,
  onConsumePendingAsset,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    item: WriteOffAssetItem;
  } | null>(null);

  const items = data.writeOffAssets || [];

  const makeBlankWriteOff = (): WriteOffAssetItem => {
    const nextIndex = items.length + 1;
    const year = data.meta.fiscalYear || '2026';
    return {
      id: `wo-${Date.now()}`,
      docNumber: `${year}/${String(nextIndex).padStart(2, '0')}`,
      docDate: `${year} оны 11 сарын 28-ны өдөр`,
      accountName: 'Машин, тоног төхөөрөмж (1503)',
      inventoryCode: `ГҮ-503-0${nextIndex + 10}`,
      stateRegCode: `ТӨ-1503-00${nextIndex + 100}`,
      registrationNo: `1-003ШС${nextIndex + 30}`,
      manufacturerCountry: 'Хятад',
      commissionedYear: '2012/06/01',
      unit: 'ширхэг',
      name: '',
      department: data.departments[0]?.name || 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
      quantity: 1,
      originalCostMnt: 0,
      accumulatedDepMnt: 0,
      netBookValueMnt: 0,
      assetCategoryType: 'Тоног төхөөрөмж',
      disposalMethod: 'Шууд актлах / Устгах',
      technicalStatus: '100% элэгдсэн · Засвар авахгүй',
      departmentLeader: 'Цехийн дарга',
      custodianName: '',
      engineerName: 'Хариуцсан инженер',
      reason: 'Ашиглалтын шаардлага хангахгүй, элэгдлийн хугацаа дууссан.',
      attachmentsNote: 'Фото зураг (2 талаас, бар кодтой), техникийн үзлэгийн дүгнэлт',
    };
  };

  const openCreateModal = () => {
    setModalState({
      isOpen: true,
      mode: 'create',
      item: makeBlankWriteOff(),
    });
  };

  useEffect(() => {
    if (!pendingAssetForCreate) return;
    const base = makeBlankWriteOff();
    const resolvedCategory = getMasterAssetCategory(pendingAssetForCreate);
    setModalState({
      isOpen: true,
      mode: 'create',
      item: {
        ...base,
        accountName: `${resolvedCategory} (${pendingAssetForCreate.accountCode.split(' ')[0]})`,
        inventoryCode: pendingAssetForCreate.assetId,
        registrationNo: pendingAssetForCreate.assetCode,
        stateRegCode: pendingAssetForCreate.stateFinCode,
        commissionedYear: pendingAssetForCreate.commissionedDate,
        unit: pendingAssetForCreate.unit.toLowerCase(),
        name: pendingAssetForCreate.name,
        department: pendingAssetForCreate.departmentName,
        custodianName: pendingAssetForCreate.custodian,
        quantity: pendingAssetForCreate.bookQty,
        originalCostMnt: Number(
          (pendingAssetForCreate.originalCostMnt / 1_000_000).toFixed(8)
        ),
        accumulatedDepMnt: Number(
          (pendingAssetForCreate.accumulatedDepMnt / 1_000_000).toFixed(8)
        ),
        netBookValueMnt: Number(
          (pendingAssetForCreate.netBookValueMnt / 1_000_000).toFixed(8)
        ),
        assetCategoryType: mapMasterCategoryToWriteOffType(
          resolvedCategory,
          pendingAssetForCreate.name
        ),
        reason: pendingAssetForCreate.note
          ? `2026.10.31-ний хөрөнгийн жагсаалтад "${pendingAssetForCreate.note}" гэж тэмдэглэгдсэн.`
          : base.reason,
        ...withSyncedPhotoFields({}, getNormalizedAssetPhotos(pendingAssetForCreate)),
      },
    });
    onConsumePendingAsset?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAssetForCreate]);

  const openEditModal = (item: WriteOffAssetItem) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      item: { ...item },
    });
  };

  const duplicateItem = (source: WriteOffAssetItem) => {
    const nextIndex = items.length + 1;
    const year = data.meta.fiscalYear || '2026';
    setModalState({
      isOpen: true,
      mode: 'create',
      item: {
        ...source,
        id: `wo-${Date.now()}`,
        docNumber: `${year}/${String(nextIndex).padStart(2, '0')}`,
        name: `${source.name} (хуулбар)`,
      },
    });
  };

  const handleSaveModal = (saved: WriteOffAssetItem, openPrintAfter: boolean) => {
    if (!modalState) return;
    if (modalState.mode === 'create') {
      onChange({ ...data, writeOffAssets: [saved, ...items] });
    } else {
      onChange({
        ...data,
        writeOffAssets: items.map((i) => (i.id === saved.id ? saved : i)),
      });
    }
    setModalState(null);
    if (openPrintAfter && onOpenAct) {
      onOpenAct(saved.id);
    }
  };

  const removeItem = (id: string) => {
    onChange({
      ...data,
      writeOffAssets: items.filter((item) => item.id !== id),
    });
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (
        methodFilter !== 'ALL' &&
        (item.disposalMethod || 'Шууд актлах / Устгах') !== methodFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (item.docNumber || '').toLowerCase().includes(q) ||
        item.inventoryCode.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q) ||
        (item.custodianName || '').toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, methodFilter]);

  const totalQty = items.reduce((s, item) => s + item.quantity, 0);
  const totalOriginal = items.reduce((s, item) => s + item.originalCostMnt, 0);
  const totalNet = items.reduce((s, item) => s + item.netBookValueMnt, 0);
  const withPhotosCount = items.filter(
    (item) => getNormalizedAssetPhotos(item).length > 0
  ).length;

  return (
    <div className={hideHeader ? 'w-full min-w-0 space-y-5 sm:space-y-6' : 'w-full min-w-0 max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-5 sm:space-y-6'}>
      {!hideHeader && (
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#0B2240] dark:text-slate-100">
              Актлах саналтай хөрөнгийн жагсаалт ба Фото баримт (Слайд 08)
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              Өмч хамгаалах байнгын зөвлөлд танилцуулах актлах хөрөнгийн мэдээллийг цэгцтэй бүртгэж, А4 санал ба НХМаягт ҮХ-3 бэлтгэнэ.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 min-h-[42px] py-2.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-orange-300" />
            Актлах хөрөнгө бүртгэх
          </button>
        </div>
      )}

      {/* Live Totals Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 flex-1">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Жагсаалтын нэр төрөл</p>
            <p className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 font-mono tabular-nums mt-1">
              {items.length} төрөл ({formatInteger(totalQty)} ш)
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Нийт анхны өртөг</p>
            <p className="text-xs sm:text-lg font-bold text-[#0B2240] dark:text-slate-100 font-mono tabular-nums mt-1 break-words">
              {formatExactMntFromMillions(totalOriginal)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {formatSmartMntMillions(totalOriginal)} сая ₮
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Үлдэгдэл өртөг</p>
            <p className="text-xs sm:text-lg font-bold text-[#C2410C] dark:text-orange-400 font-mono tabular-nums mt-1 break-words">
              {formatExactMntFromMillions(totalNet)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {formatSmartMntMillions(totalNet)} сая ₮
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 sm:p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Зураг хавсаргасан</p>
            <p className="text-base sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums mt-1">
              {withPhotosCount} / {items.length}
            </p>
          </div>
        </div>
        {hideHeader && (
          <button
            type="button"
            onClick={openCreateModal}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 min-h-[42px] py-2.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-orange-300" />
            Актлах хөрөнгө бүртгэх
          </button>
        )}
      </div>

      <datalist id="steel-plant-departments">
        {data.departments.map((d) => (
          <option key={d.id} value={d.name} />
        ))}
      </datalist>

      {/* Clean Searchable Registry Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Санал №, хөрөнгийн код, нэр, цехээр хайх..."
              className="w-full pl-9 pr-3 min-h-[40px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full sm:w-auto px-3 min-h-[40px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="ALL">Бүх шийдвэрийн санал ({items.length})</option>
            {WRITEOFF_DISPOSAL_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-700">
          {filteredItems.length === 0 ? (
            <div className="py-10 px-4 text-center text-slate-500 dark:text-slate-400 text-xs space-y-3">
              <p>Актлах саналтай хөрөнгийн бүртгэл одоогоор хоосон байна.</p>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 min-h-[40px] py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-orange-300" />
                Шинэ хөрөнгө бүртгэх
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
              const deptTheme = getDepartmentIdentity(item.department);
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
                            alt={item.name}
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
                          № {item.docNumber || '—'}
                        </span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-200 rounded">
                          {deptTheme.code}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {item.inventoryCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="font-bold text-[13px] text-[#0B2240] dark:text-slate-100 text-left leading-snug mt-0.5 cursor-pointer"
                      >
                        {item.name}
                      </button>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {item.reason}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-[11px]">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Анхны өртөг</span>
                      <span className="font-mono font-bold text-[#0B2240] dark:text-slate-100">
                        {formatExactMntFromMillions(item.originalCostMnt)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 dark:text-slate-400 block">Үлдэгдэл өртөг</span>
                      <span className="font-mono font-bold text-[#C2410C] dark:text-orange-400">
                        {formatExactMntFromMillions(item.netBookValueMnt)}
                      </span>
                    </div>
                    <div className="truncate text-slate-600 dark:text-slate-300">
                      {item.custodianName || 'Эд хариуцагчгүй'}
                    </div>
                    <div className="text-right font-mono text-slate-600 dark:text-slate-300">
                      {formatInteger(item.quantity)} {item.unit || 'ш'} · {item.commissionedYear}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#0B2240] dark:text-slate-200 truncate">
                      {item.disposalMethod || 'Шууд актлах / Устгах'}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md cursor-pointer"
                        title="Засах"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {onOpenAct && (
                        <button
                          type="button"
                          onClick={() => onOpenAct(item.id)}
                          className="inline-flex items-center gap-1 px-3 min-h-[40px] text-[11px] font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-orange-300" />
                          Акт
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 rounded-md cursor-pointer"
                        title="Хасах"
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
                <th className="py-3 px-3">Санал № · Код</th>
                <th className="py-3 px-3">Хөрөнгийн нэр & Шалтгаан</th>
                <th className="py-3 px-3">Цех / Хариуцагч</th>
                <th className="py-3 px-3 text-right">Анхны / Үлдэх өртөг</th>
                <th className="py-3 px-3">Санал · Ангилал</th>
                <th className="py-3 px-4 text-right">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400 space-y-3">
                    <p>Актлах саналтай хөрөнгийн бүртгэл одоогоор хоосон байна.</p>
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-orange-300" />
                      Шинэ хөрөнгө бүртгэх
                    </button>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const deptTheme = getDepartmentIdentity(item.department);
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
                          className="w-12 h-10 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center cursor-pointer"
                        >
                          {photos[0] ? (
                            <img
                              src={photos[0]}
                              alt={item.name}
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
                          № {item.docNumber || '—'}
                        </p>
                        <p className="font-mono text-[11px] text-[#0B2240] dark:text-slate-200 mt-0.5">
                          {item.inventoryCode}
                        </p>
                        <p className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.registrationNo || item.stateRegCode || '—'}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[270px]">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="font-semibold text-[#0B2240] dark:text-slate-100 hover:text-[#C2410C] dark:hover:text-orange-400 text-left cursor-pointer"
                        >
                          {item.name}
                        </button>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {item.reason}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[190px]">
                        <p className="font-semibold text-[#0B2240] dark:text-slate-100">{deptTheme.code}</p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {item.custodianName || 'Эд хариуцагчгүй'}
                        </p>
                        <p className="text-[10.5px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">
                          {item.commissionedYear} · {formatInteger(item.quantity)} {item.unit || 'ш'}
                        </p>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="font-semibold text-[#0B2240] dark:text-slate-100">
                          {formatExactMntFromMillions(item.originalCostMnt)}
                        </p>
                        <p className="text-[11px] font-bold text-[#C2410C] dark:text-orange-400 mt-0.5">
                          Үлд: {formatExactMntFromMillions(item.netBookValueMnt)}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[200px]">
                        <p className="font-semibold text-[#0B2240] dark:text-slate-100">
                          {item.disposalMethod || 'Шууд актлах / Устгах'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.assetCategoryType || 'Тоног төхөөрөмж'}
                        </p>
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
                          {onOpenAct && (
                            <button
                              type="button"
                              onClick={() => onOpenAct(item.id)}
                              title="А4 акт / ҮХ-3 хэвлэх"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded cursor-pointer"
                            >
                              <Printer className="w-3 h-3 text-orange-300" />
                              Акт
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            title="Жагсаалтаас хасах"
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

      {modalState && (
        <WriteOffRegistrationModal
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
