import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Camera,
  Download,
  FileCheck2,
  FileSpreadsheet,
  ImagePlus,
  Layers,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  ScanLine,
  Scale,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  InventoryReportData,
  MasterAssetItem,
  MasterAssetUnit,
} from '../types/inventory';
import {
  buildWriteOffLookupIndex,
  computeMasterAssetSummary,
  DEFAULT_ASSET_CATEGORY,
  findMatchingWriteOffInIndex,
  formatExactMnt,
  getMasterAssetCategory,
  mapLocationToDepartmentName,
  MASTER_ASSETS_2026_10_31,
  MASTER_ASSETS_AS_OF,
  PRESET_ASSET_CATEGORIES,
} from '../data/masterAssets2026';
import { formatInteger } from '../data/defaultReportData';
import { getDepartmentIdentity } from '../utils/departmentTheme';
import {
  compressImageFiles,
  getNormalizedAssetPhotos,
  withSyncedPhotoFields,
} from '../utils/imageUtils';
import { exportMasterAssetsExcel } from '../utils/exportExcel';
import { semanticSearchAssets } from '../services/aiService';
import { AssetDecisionBadgeModal } from './AssetDecisionBadgeModal';
import { MultiPhotoGalleryUploader } from './MultiPhotoGalleryUploader';
import { QrAssetScannerModal } from './QrAssetScannerModal';
import { QrAssetLabelModal } from './QrAssetLabelModal';

type StatusFilter =
  | 'ALL'
  | 'WITH_PHOTOS'
  | 'REMAINING'
  | 'DEPRECIATED'
  | 'WRITEOFF'
  | 'NEW_2026';

interface AssetDatabaseViewProps {
  data: InventoryReportData;
  canViewInventory: boolean;
  externalSearchQuery?: string;
  externalDeptFilter?: string;
  onChange: (next: InventoryReportData) => void;
  onStartTransferFromAsset: (asset: MasterAssetItem) => void;
  onStartWriteOffFromAsset: (asset: MasterAssetItem) => void;
}

const UNIT_OPTIONS: MasterAssetUnit[] = ['Ширхэг', 'Ком', 'Метр'];

export const AssetDatabaseView: React.FC<AssetDatabaseViewProps> = ({
  data,
  externalSearchQuery,
  externalDeptFilter,
  onChange,
  onStartTransferFromAsset,
  onStartWriteOffFromAsset,
}) => {
  const writeOffAssets = useMemo(() => data.writeOffAssets || [], [data.writeOffAssets]);
  const assets = data.masterAssets || MASTER_ASSETS_2026_10_31;
  const asOfDate = data.masterAssetsAsOfDate || MASTER_ASSETS_AS_OF;

  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState(externalDeptFilter || 'ALL');
  const [custodianFilter, setCustodianFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [pageSize, setPageSize] = useState<number>(60);
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
      setPage(1);
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    if (externalDeptFilter !== undefined && externalDeptFilter !== '') {
      setDeptFilter(externalDeptFilter);
      setPage(1);
    }
  }, [externalDeptFilter]);

  const [semanticMatches, setSemanticMatches] = useState<Map<string, number> | null>(
    null
  );
  const [semanticQueryImage, setSemanticQueryImage] = useState<string | null>(null);
  const [semanticLoading, setSemanticLoading] = useState<boolean>(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const semanticImageInputRef = useRef<HTMLInputElement>(null);

  const [decisionModalAsset, setDecisionModalAsset] =
    useState<MasterAssetItem | null>(null);
  const [qrLabelAsset, setQrLabelAsset] = useState<MasterAssetItem | null>(null);
  const [scannerOpen, setScannerOpen] = useState<boolean>(false);

  const [editingModal, setEditingModal] = useState<{
    mode: 'create' | 'edit';
    draft: MasterAssetItem;
    customCategoryMode: boolean;
  } | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editPhotoError, setEditPhotoError] = useState<string | null>(null);

  const [photoModalAssetId, setPhotoModalAssetId] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const activePhotoAsset = useMemo(
    () => (photoModalAssetId ? assets.find((a) => a.id === photoModalAssetId) || null : null),
    [assets, photoModalAssetId]
  );

  const handleSetAssetPhotos = (assetId: string, nextPhotos: string[]) => {
    const nextAssets = assets.map((a) =>
      a.id === assetId ? withSyncedPhotoFields(a, nextPhotos) : a
    );
    onChange({
      ...data,
      masterAssets: nextAssets,
    });
  };

  const categoryBuckets = useMemo(() => {
    const map = new Map<string, { count: number; totalCostMnt: number }>();
    for (const preset of PRESET_ASSET_CATEGORIES) {
      map.set(preset, { count: 0, totalCostMnt: 0 });
    }
    for (const a of assets) {
      const cat = getMasterAssetCategory(a);
      const prev = map.get(cat) || { count: 0, totalCostMnt: 0 };
      map.set(cat, {
        count: prev.count + 1,
        totalCostMnt: prev.totalCostMnt + a.originalCostMnt,
      });
    }
    return Array.from(map.entries()).sort((a, b) => {
      if (a[1].count > 0 && b[1].count === 0) return -1;
      if (a[1].count === 0 && b[1].count > 0) return 1;
      if (a[1].count !== b[1].count) return b[1].count - a[1].count;
      return 0;
    });
  }, [assets]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(PRESET_ASSET_CATEGORIES);
    for (const a of assets) {
      set.add(getMasterAssetCategory(a));
    }
    return Array.from(set);
  }, [assets]);

  const categoryAssets = useMemo(() => {
    if (categoryFilter === 'ALL') return assets;
    return assets.filter((a) => getMasterAssetCategory(a) === categoryFilter);
  }, [assets, categoryFilter]);

  const writeOffMatchByAssetId = useMemo(() => {
    const map = new Map<string, (typeof writeOffAssets)[number]>();
    if (!writeOffAssets.length) return map;
    const index = buildWriteOffLookupIndex(writeOffAssets);
    for (const a of assets) {
      const match = findMatchingWriteOffInIndex(a, index);
      if (match) map.set(a.id, match);
    }
    return map;
  }, [assets, writeOffAssets]);

  const summary = useMemo(
    () => computeMasterAssetSummary(categoryAssets, writeOffAssets),
    [categoryAssets, writeOffAssets]
  );

  const departmentsList = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of categoryAssets) {
      map.set(a.departmentName, (map.get(a.departmentName) || 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [categoryAssets]);

  const custodiansList = useMemo(() => {
    const set = new Set<string>();
    for (const a of categoryAssets) {
      if (a.custodian) set.add(a.custodian);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'mn'));
  }, [categoryAssets]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = categoryAssets.filter((a) => {
      if (deptFilter !== 'ALL' && a.departmentName !== deptFilter) return false;
      if (custodianFilter !== 'ALL' && a.custodian !== custodianFilter) return false;
      if (statusFilter === 'WITH_PHOTOS' && getNormalizedAssetPhotos(a).length === 0) return false;
      if (statusFilter === 'REMAINING' && a.netBookValueMnt <= 0.01) return false;
      if (statusFilter === 'DEPRECIATED' && a.netBookValueMnt > 0.01) return false;
      if (statusFilter === 'WRITEOFF' && !writeOffMatchByAssetId.has(a.id)) return false;
      if (
        statusFilter === 'NEW_2026' &&
        a.stateFinCode !== 'шинэ хөрөнгө' &&
        !a.commissionedDate.startsWith('2026/')
      ) {
        return false;
      }
      if (semanticMatches) {
        return semanticMatches.has(a.id);
      }
      if (!q) return true;
      const woMatch = writeOffMatchByAssetId.get(a.id);
      const nonWriteOffNote =
        a.note && !a.note.toLowerCase().includes('актлах') ? a.note : '';
      return (
        getMasterAssetCategory(a).toLowerCase().includes(q) ||
        a.accountCode.toLowerCase().includes(q) ||
        a.assetId.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q) ||
        a.stateFinCode.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.custodian.toLowerCase().includes(q) ||
        a.locationRaw.toLowerCase().includes(q) ||
        a.departmentName.toLowerCase().includes(q) ||
        nonWriteOffNote.toLowerCase().includes(q) ||
        (woMatch ? `актлах саналтай ${woMatch.docNumber}`.includes(q) : false)
      );
    });
    if (semanticMatches) {
      return [...list].sort(
        (a, b) => (semanticMatches.get(b.id) ?? 0) - (semanticMatches.get(a.id) ?? 0)
      );
    }
    return list;
  }, [
    categoryAssets,
    deptFilter,
    custodianFilter,
    statusFilter,
    searchQuery,
    writeOffMatchByAssetId,
    semanticMatches,
  ]);

  const handleRunSemanticSearch = async (overrideImageDataUrl?: string | null) => {
    const imgToUse =
      overrideImageDataUrl !== undefined ? overrideImageDataUrl : semanticQueryImage;
    if (!searchQuery.trim() && !imgToUse) {
      setSemanticError('Ухаалаг хайлт хийхийн тулд тайлбар бичнэ үү эсвэл зураг оруулна уу.');
      return;
    }
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const res = await semanticSearchAssets({
        queryText: searchQuery.trim(),
        queryImageDataUrl: imgToUse || undefined,
        assets: categoryAssets,
        topK: 30,
      });
      const map = new Map<string, number>();
      for (const m of res.results) {
        map.set(m.id, m.score);
      }
      setSemanticMatches(map);
      setPage(1);
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : 'Ухаалаг хайлт гүйцэтгэхэд алдаа гарлаа.'
      );
    } finally {
      setSemanticLoading(false);
    }
  };

  const handlePickSemanticImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSemanticError(null);
    try {
      const compressed = await compressImageFiles([file]);
      if (compressed[0]) {
        setSemanticQueryImage(compressed[0]);
        await handleRunSemanticSearch(compressed[0]);
      }
    } catch (err) {
      setSemanticError(
        err instanceof Error ? err.message : 'Зураг уншихад алдаа гарлаа.'
      );
    }
  };

  const clearSemanticSearch = () => {
    setSemanticMatches(null);
    setSemanticQueryImage(null);
    setSemanticError(null);
    setPage(1);
  };

  const filteredSummary = useMemo(
    () => computeMasterAssetSummary(filteredAssets, writeOffAssets),
    [filteredAssets, writeOffAssets]
  );

  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAssets.slice(start, start + pageSize);
  }, [filteredAssets, safePage, pageSize]);

  const handleOpenCreate = (presetCategory?: string) => {
    const maxRow = assets.reduce((m, a) => Math.max(m, a.rowNo), 0);
    const initialCategory =
      presetCategory ||
      (categoryFilter !== 'ALL' ? categoryFilter : DEFAULT_ASSET_CATEGORY);
    setEditingModal({
      mode: 'create',
      customCategoryMode: !availableCategories.includes(initialCategory),
      draft: {
        id: `asset-${Date.now()}`,
        rowNo: maxRow + 1,
        category: initialCategory,
        locationRaw: '200 Гангийн үйлдвэр - Удирдлага',
        departmentName: 'Гангийн үйлдвэрийн удирдлага (ГҮ-Уд)',
        accountCode:
          initialCategory === DEFAULT_ASSET_CATEGORY
            ? '20060102000 0000000001'
            : '',
        assetId: '',
        assetCode: '',
        stateFinCode: 'шинэ хөрөнгө',
        name: '',
        commissionedDate: '2026/10/31',
        custodian: '',
        unit: 'Ширхэг',
        bookQty: 1,
        countedQty: 1,
        originalCostMnt: 0,
        accumulatedDepMnt: 0,
        netBookValueMnt: 0,
        note: '',
      },
    });
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModal) return;
    const d = editingModal.draft;
    if (!d.name.trim() || !d.assetId.trim()) return;

    const normalizedCategory = (d.category || '').trim() || DEFAULT_ASSET_CATEGORY;
    const normalized: MasterAssetItem = {
      ...d,
      category: normalizedCategory,
      accountCode: d.accountCode.trim() || '—',
      locationRaw: d.locationRaw.trim(),
      departmentName: mapLocationToDepartmentName(d.locationRaw.trim() || d.departmentName),
      assetId: d.assetId.trim(),
      assetCode: d.assetCode.trim(),
      stateFinCode: d.stateFinCode.trim() || 'шинэ хөрөнгө',
      name: d.name.trim(),
      custodian: d.custodian.trim(),
      netBookValueMnt: Math.max(
        0,
        Number((d.originalCostMnt - d.accumulatedDepMnt).toFixed(2))
      ),
      note: d.note?.trim() || undefined,
    };

    const nextAssets =
      editingModal.mode === 'create'
        ? [...assets, normalized]
        : assets.map((a) => (a.id === normalized.id ? normalized : a));

    onChange({
      ...data,
      masterAssets: nextAssets,
    });
    setEditingModal(null);
  };

  const handleDeleteRow = (id: string) => {
    onChange({
      ...data,
      masterAssets: assets.filter((a) => a.id !== id),
    });
  };

  const handleDownloadCsv = () => {
    const headers = [
      '№',
      'Категори',
      'Байршил',
      'Нэгж',
      'Данс',
      'Хөрөнгө ID',
      'Хөрөнгө код',
      'Санхүүгийн шинэ код',
      'Хөрөнгө Нэр',
      'Аш.ор огноо',
      'Эд хариуцагч',
      'Хэмжих нэгж',
      'Баазад байгаа тоо',
      'Тооллого тоо',
      'Дүн (₮)',
      'Элэгдэл (₮)',
      'Одоогийн өртөг (₮)',
      'Тэмдэглэл',
    ];
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvRows = [
      headers.map(escapeCell).join(','),
      ...filteredAssets.map((a) => {
        const woMatch = writeOffMatchByAssetId.get(a.id);
        const cleanNote =
          a.note && !a.note.toLowerCase().includes('актлах') ? a.note : '';
        const statusText = woMatch
          ? `Актлах саналтай (№${woMatch.docNumber})`
          : cleanNote;
        return [
          a.rowNo,
          getMasterAssetCategory(a),
          a.locationRaw,
          a.departmentName,
          a.accountCode,
          a.assetId,
          a.assetCode,
          a.stateFinCode,
          a.name,
          a.commissionedDate,
          a.custodian,
          a.unit,
          a.bookQty,
          a.countedQty,
          a.originalCostMnt.toFixed(2),
          a.accumulatedDepMnt.toFixed(2),
          a.netBookValueMnt.toFixed(2),
          statusText,
        ]
          .map(escapeCell)
          .join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DMP_Buh_Horongo_2026_10_31.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 max-w-[1440px] w-full mx-auto px-2.5 sm:px-5 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#0B2240] dark:bg-indigo-600 text-white rounded-md">
              БҮХ ХӨРӨНГӨ · {formatInteger(assets.length)} МӨР
            </span>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-orange-50 dark:bg-orange-950/40 text-[#C2410C] dark:text-orange-300 border border-orange-200 dark:border-orange-900/60 rounded-md">
              {asOfDate}-ны байдлаар
            </span>
            <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md">
              {categoryBuckets.length} категори
            </span>
          </div>
          <h1 className="text-base sm:text-xl font-extrabold text-[#0B2240] dark:text-slate-100 mt-2 leading-snug">
            Үндсэн хөрөнгийн нэгдсэн бүртгэл — Бүх хөрөнгө ({asOfDate})
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 hidden sm:block">
            Бүх ангиллын үндсэн хөрөнгийг нэг дор хадгалж, тусдаа категориор шүүж хайх, шинэ категори нэмэх болон шууд шилжүүлэг (ҮХ-4), актлах санал (ҮХ-3) үүсгэх боломжтой.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3 min-h-[42px] py-2 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200 dark:border-orange-800/70 rounded-md cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>QR / Код уншуулах</span>
          </button>
          <button
            type="button"
            onClick={() => void exportMasterAssetsExcel(filteredAssets, writeOffMatchByAssetId)}
            className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3 min-h-[42px] py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/70 rounded-md cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3 min-h-[42px] py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV татах</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenCreate()}
            className="flex-1 sm:flex-none justify-center inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-orange-300" />
            <span>Шинэ хөрөнгө</span>
          </button>
        </div>
      </div>

      {/* Dedicated Category Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
            <span className="text-xs font-bold text-[#0B2240] dark:text-slate-100">
              Хөрөнгийн категориор шүүж хайх:
            </span>
          </div>
          {categoryFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('ALL');
                setPage(1);
              }}
              className="text-[11px] font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
            >
              Бүх категори харах
            </button>
          )}
        </div>

        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar sm:overflow-visible items-center gap-2 pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('ALL');
              setDeptFilter('ALL');
              setCustodianFilter('ALL');
              setPage(1);
            }}
            className={`px-3 min-h-[38px] py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              categoryFilter === 'ALL'
                ? 'bg-[#0B2240] dark:bg-indigo-600 text-white border-[#0B2240] dark:border-indigo-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            Бүх хөрөнгө ({formatInteger(assets.length)})
          </button>

          {categoryBuckets.map(([cat, stats]) => {
            const active = categoryFilter === cat;
            const hasItems = stats.count > 0;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategoryFilter(cat);
                  setDeptFilter('ALL');
                  setCustodianFilter('ALL');
                  setPage(1);
                }}
                className={`px-3 min-h-[38px] py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#C2410C] dark:bg-orange-600 text-white border-[#C2410C] dark:border-orange-600'
                    : hasItems
                    ? 'bg-slate-50 dark:bg-slate-800 text-[#0B2240] dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-orange-50/70 dark:hover:bg-slate-700'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-[#0B2240] dark:hover:text-slate-100'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    active ? 'text-orange-100' : 'text-slate-400 dark:text-slate-400'
                  }`}
                >
                  {hasItems
                    ? `${formatInteger(stats.count)} · ${formatExactMnt(stats.totalCostMnt)} ₮`
                    : '0 ш'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {categoryFilter === 'ALL' ? 'Нийт бүртгэлийн мөр' : `${categoryFilter} · мөр`}
          </p>
          <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100 mt-1">
            {formatInteger(summary.rowCount)} нэр төрөл
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {formatInteger(summary.remainingValueCount)} үлдэгдэлтэй ·{' '}
            {formatInteger(summary.fullyDepreciatedCount)} бүрэн элэгдсэн
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Нийт тоо хэмжээ</p>
          <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100 mt-1">
            {formatExactMnt(summary.totalQty)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {formatInteger(summary.unitCountDiscrete)} ш/ком ·{' '}
            {formatExactMnt(summary.meterCableLength)} м кабель
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Анхны өртөг (Дүн)</p>
          <p className="text-sm sm:text-lg xl:text-xl font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100 mt-1 break-all sm:break-normal">
            {formatExactMnt(summary.totalOriginalCostMnt)} ₮
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
            {categoryFilter === 'ALL' ? 'Бүх категорийн нийлбэр' : categoryFilter}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Хуримтлагдсан элэгдэл</p>
          <p className="text-sm sm:text-lg xl:text-xl font-extrabold font-mono tabular-nums text-slate-700 dark:text-slate-200 mt-1 break-all sm:break-normal">
            {formatExactMnt(summary.totalAccumulatedDepMnt)} ₮
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            Нийт элэгдэл:{' '}
            {summary.totalOriginalCostMnt > 0
              ? ((summary.totalAccumulatedDepMnt / summary.totalOriginalCostMnt) * 100).toFixed(1)
              : '0.0'}
            %
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 sm:p-4 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Одоогийн өртөг (Үлдэгдэл)</p>
          <p className="text-base sm:text-lg xl:text-xl font-extrabold font-mono tabular-nums text-[#C2410C] dark:text-orange-400 mt-1">
            {formatExactMnt(summary.totalNetBookValueMnt)} ₮
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {formatInteger(summary.flaggedWriteOffCount)} актлах ·{' '}
            {formatInteger(summary.newAsset2026Count)} ширхэг 2026 он
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-3">
          <div className="md:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-1.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (semanticMatches) setSemanticMatches(null);
                  setPage(1);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    void handleRunSemanticSearch();
                  }
                }}
                placeholder="Нэр, утга санаа, ID, код, эд хариуцагч..."
                className="w-full pl-9 pr-3 min-h-[40px] py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
            </div>
            <button
              type="button"
              disabled={semanticLoading}
              onClick={() => void handleRunSemanticSearch()}
              title="Утга санаа болон зургаар ухаалаг AI хайлт хийх"
              className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {semanticLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5 text-orange-300" />
              )}
              <span>Ухаалаг хайлт</span>
            </button>
            <button
              type="button"
              disabled={semanticLoading}
              onClick={() => semanticImageInputRef.current?.click()}
              title="Төхөөрөмжийн зургаар төстэй хөрөнгө хайх"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center p-2 text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md shrink-0 cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              ref={semanticImageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handlePickSemanticImage(e)}
              className="sr-only"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setDeptFilter('ALL');
                setCustodianFilter('ALL');
                setSemanticMatches(null);
                setPage(1);
              }}
              className="w-full px-3 min-h-[40px] py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950"
            >
              <option value="ALL">Бүх категори ({assets.length})</option>
              {categoryBuckets.map(([cat, stats]) => (
                <option key={cat} value={cat}>
                  {cat} ({stats.count})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 md:contents gap-2">
            <div className="md:col-span-2">
              <select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 min-h-[40px] py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                <option value="ALL">Бүх нэгж ({categoryAssets.length})</option>
                {departmentsList.map(([dept, count]) => (
                  <option key={dept} value={dept}>
                    {dept} ({count})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={custodianFilter}
                onChange={(e) => {
                  setCustodianFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 min-h-[40px] py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                <option value="ALL">Эд хариуцагч ({custodiansList.length})</option>
                {custodiansList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {(semanticMatches || semanticQueryImage || semanticError) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-md text-xs">
            {semanticError ? (
              <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{semanticError}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 text-[#0B2240] dark:text-slate-100">
                {semanticQueryImage && (
                  <img
                    src={semanticQueryImage}
                    alt="Хайлтын зураг"
                    className="w-7 h-7 rounded object-cover border border-slate-300 dark:border-slate-700"
                  />
                )}
                <span>
                  Ухаалаг хайлтын илэрц: <strong>{filteredAssets.length}</strong> төстэй хөрөнгө эрэмбэлэгдлээ.
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={clearSemanticSearch}
              className="text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
            >
              Ухаалаг хайлт цэвэрлэх
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar sm:overflow-visible items-center gap-1.5 pb-1 sm:pb-0">
            {(
              [
                { id: 'ALL', label: `Бүгд (${categoryAssets.length})` },
                {
                  id: 'WITH_PHOTOS',
                  label: `Зурагтай (${summary.withPhotosCount})`,
                },
                {
                  id: 'REMAINING',
                  label: `Үлдэгдэл өртөгтэй (${summary.remainingValueCount})`,
                },
                {
                  id: 'DEPRECIATED',
                  label: `100% элэгдсэн (${summary.fullyDepreciatedCount})`,
                },
                {
                  id: 'WRITEOFF',
                  label: `Актлах саналтай (${summary.flaggedWriteOffCount})`,
                },
                {
                  id: 'NEW_2026',
                  label: `2026 шинэ (${summary.newAsset2026Count})`,
                },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 min-h-[36px] py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-[#0B2240] dark:bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
            Шүүгдсэн: <strong className="text-[#0B2240] dark:text-slate-100">{filteredAssets.length}</strong> мөр ·{' '}
            <span>{formatExactMnt(filteredSummary.totalOriginalCostMnt)} ₮</span>
          </div>
        </div>
      </div>

      {/* Asset Ledger Cards (Mobile) + Table (Desktop) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
          {visibleRows.length === 0 ? (
            <div className="py-10 px-4 text-center text-slate-500 dark:text-slate-400 text-xs space-y-2.5">
              <p>
                {categoryFilter !== 'ALL'
                  ? `“${categoryFilter}” ангилалд тохирох хөрөнгө одоогоор бүртгэгдээгүй байна.`
                  : 'Хайлтын нөхцөлд тохирох хөрөнгө олдсонгүй.'}
              </p>
              {categoryFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => handleOpenCreate(categoryFilter)}
                  className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-orange-300" />
                  <span>“{categoryFilter}” ангилалд хөрөнгө нэмэх</span>
                </button>
              )}
            </div>
          ) : (
            visibleRows.map((item) => {
              const deptTheme = getDepartmentIdentity(item.departmentName);
              const hasResidual = item.netBookValueMnt > 0.01;
              const itemPhotos = getNormalizedAssetPhotos(item);
              const primaryPhoto = itemPhotos[0];
              const photoCount = itemPhotos.length;
              const woMatch = writeOffMatchByAssetId.get(item.id);
              const semanticScore = semanticMatches?.get(item.id);
              const customNote =
                item.note && !item.note.toLowerCase().includes('актлах')
                  ? item.note
                  : null;
              return (
                <div key={item.id} className="p-3.5 space-y-2.5 bg-white dark:bg-slate-900">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoError(null);
                        setPhotoModalAssetId(item.id);
                      }}
                      className="shrink-0 cursor-pointer"
                      aria-label="Хөрөнгийн зураг харах эсвэл нэмэх"
                    >
                      {primaryPhoto ? (
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                          <img
                            src={primaryPhoto}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-mono font-bold bg-[#0B2240]/85 text-white rounded-xs">
                            {photoCount}
                          </span>
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                          <Camera className="w-4 h-4" />
                          <span className="text-[9px] font-semibold mt-0.5">Зураг</span>
                        </div>
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10.5px] font-mono text-slate-400 dark:text-slate-500">
                          #{item.rowNo}
                        </span>
                        <span
                          className="inline-block px-1.5 py-0.5 text-[10px] font-bold rounded border"
                          style={{
                            backgroundColor: `#${deptTheme.tintHex}`,
                            color: `#${deptTheme.textHex}`,
                            borderColor: `#${deptTheme.borderHex}`,
                          }}
                        >
                          {deptTheme.code}
                        </span>
                        <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded">
                          {getMasterAssetCategory(item)}
                        </span>
                      </div>

                      <h3 className="text-[13px] font-bold text-[#0B2240] dark:text-slate-100 leading-snug mt-1">
                        {item.name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-semibold text-[#0B2240] dark:text-sky-300">{item.assetId}</span>
                        <span>Код: {item.assetCode}</span>
                      </div>
                    </div>
                  </div>

                  {(semanticScore !== undefined || woMatch || customNote) && (
                    <div className="flex flex-wrap gap-1.5">
                      {semanticScore !== undefined && (
                        <span className="px-1.5 py-0.5 text-[10.5px] font-mono font-semibold rounded bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-sky-300 border border-slate-300 dark:border-slate-700">
                          Тохирол: {Math.round(semanticScore * 100)}%
                        </span>
                      )}
                      {woMatch && (
                        <span className="px-1.5 py-0.5 text-[10.5px] font-semibold rounded bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                          Актлах саналтай · №{woMatch.docNumber}
                        </span>
                      )}
                      {customNote && (
                        <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                          {customNote}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-[11px]">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Анхны өртөг</span>
                      <span className="font-mono font-bold text-[#0B2240] dark:text-slate-100">
                        {formatExactMnt(item.originalCostMnt)} ₮
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-500 dark:text-slate-400 block">Үлдэгдэл өртөг</span>
                      <span
                        className={`font-mono font-bold ${
                          hasResidual ? 'text-[#C2410C] dark:text-orange-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {hasResidual ? `${formatExactMnt(item.netBookValueMnt)} ₮` : '—'}
                      </span>
                    </div>
                    <div className="truncate text-slate-600 dark:text-slate-400">
                      <span className="text-slate-400 dark:text-slate-500">Эд хариуцагч: </span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{item.custodian || '—'}</span>
                    </div>
                    <div className="text-right font-mono text-slate-600 dark:text-slate-400">
                      {item.bookQty % 1 === 0 ? item.bookQty : item.bookQty.toFixed(2)} {item.unit} · {item.commissionedDate}
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setQrLabelAsset(item)}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-[#0B2240] dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-md cursor-pointer"
                      title="QR шошго хэвлэх"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDecisionModalAsset(item)}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md cursor-pointer"
                      title="AI актлах & ангилал үнэлгээ"
                    >
                      <Scale className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartTransferFromAsset(item)}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/50 rounded-md cursor-pointer"
                      title="Шилжүүлэх (ҮХ-4)"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartWriteOffFromAsset(item)}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-[#0F766E] dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 rounded-md cursor-pointer"
                      title="Актлах санал (ҮХ-3)"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const resolvedCat = getMasterAssetCategory(item);
                        setEditingModal({
                          mode: 'edit',
                          customCategoryMode: !availableCategories.includes(resolvedCat),
                          draft: { ...item, category: resolvedCat },
                        });
                      }}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md cursor-pointer"
                      title="Засах"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(item.id)}
                      className="min-h-[40px] flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md cursor-pointer"
                      title="Устгах"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
          <div className="p-3 bg-slate-100 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
            <span className="font-bold text-[#0B2240] dark:text-slate-100">
              {filteredAssets.length === assets.length
                ? 'НИЙТ ДАНСНЫ ДҮН'
                : `ШҮҮГДСЭН (${filteredAssets.length})`}
            </span>
            <div className="text-right font-mono tabular-nums">
              <div className="font-bold text-[#0B2240] dark:text-slate-100">
                {formatExactMnt(filteredSummary.totalOriginalCostMnt)} ₮
              </div>
              <div className="text-[11px] text-[#C2410C] dark:text-orange-400 font-semibold">
                Үлд: {formatExactMnt(filteredSummary.totalNetBookValueMnt)} ₮
              </div>
            </div>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0B2240] dark:bg-slate-950 text-white">
                <th className="py-2.5 px-3 font-semibold w-10">№</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Зураг</th>
                <th className="py-2.5 px-3 font-semibold min-w-[180px]">Байршил / Нэгж</th>
                <th className="py-2.5 px-3 font-semibold min-w-[170px]">Хөрөнгө ID / Код</th>
                <th className="py-2.5 px-3 font-semibold min-w-[230px]">Хөрөнгө Нэр</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Аш.ор огноо</th>
                <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Эд хариуцагч</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Тоо / Нэгж</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Дүн (₮)</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Элэгдэл (₮)</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Одоогийн өртөг</th>
                <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Үйлдэл</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2.5">
                    <p>
                      {categoryFilter !== 'ALL'
                        ? `“${categoryFilter}” ангилалд тохирох хөрөнгө одоогоор бүртгэгдээгүй байна.`
                        : 'Хайлтын нөхцөлд тохирох хөрөнгө олдсонгүй.'}
                    </p>
                    {categoryFilter !== 'ALL' && (
                      <button
                        type="button"
                        onClick={() => handleOpenCreate(categoryFilter)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 hover:bg-[#132F54] dark:hover:bg-indigo-500 rounded-md cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-orange-300" />
                        <span>“{categoryFilter}” ангилалд хөрөнгө нэмэх</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                visibleRows.map((item) => {
                  const deptTheme = getDepartmentIdentity(item.departmentName);
                  const hasResidual = item.netBookValueMnt > 0.01;
                  const itemPhotos = getNormalizedAssetPhotos(item);
                  const primaryPhoto = itemPhotos[0];
                  const photoCount = itemPhotos.length;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors align-top"
                    >
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.rowNo}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoError(null);
                            setPhotoModalAssetId(item.id);
                          }}
                          title={
                            photoCount > 0
                              ? `${photoCount} зураг хавсаргасан — харах / нэмэх`
                              : 'Энэ хөрөнгөнд зураг нэмэх'
                          }
                          className="group cursor-pointer text-left"
                        >
                          {primaryPhoto ? (
                            <div className="relative w-12 h-9 rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 group-hover:border-[#C2410C] dark:group-hover:border-orange-400 transition-colors">
                              <img
                                src={primaryPhoto}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute bottom-0.5 right-0.5 px-1 text-[9px] font-mono font-bold bg-[#0B2240]/85 text-white rounded-xs">
                                {photoCount}
                              </span>
                            </div>
                          ) : (
                            <div className="w-12 h-9 rounded-md border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 group-hover:border-[#C2410C] dark:group-hover:border-orange-400 group-hover:bg-orange-50/60 dark:group-hover:bg-orange-950/30 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 group-hover:text-[#C2410C] dark:group-hover:text-orange-400 transition-colors">
                              <Camera className="w-3.5 h-3.5" />
                              <span className="text-[9px] font-semibold leading-none mt-0.5">
                                Зураг
                              </span>
                            </div>
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className="inline-block px-1.5 py-0.5 text-[10.5px] font-bold rounded-md mb-1 border"
                          style={{
                            backgroundColor: `#${deptTheme.tintHex}`,
                            color: `#${deptTheme.textHex}`,
                            borderColor: `#${deptTheme.borderHex}`,
                          }}
                        >
                          {deptTheme.code}
                        </span>
                        <p className="text-[11.5px] font-medium text-slate-800 dark:text-slate-200 leading-snug">
                          {item.locationRaw}
                        </p>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] space-y-0.5">
                        <p className="font-bold text-[#0B2240] dark:text-sky-300">{item.assetId}</p>
                        <p className="text-slate-600 dark:text-slate-400">Код: {item.assetCode}</p>
                        <p
                          className={`text-[10.5px] ${
                            item.stateFinCode === 'шинэ хөрөнгө'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.stateFinCode}
                        </p>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap items-center gap-1 mb-1">
                          <span className="inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md">
                            {getMasterAssetCategory(item)}
                          </span>
                          {item.accountCode && (
                            <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                              {item.accountCode.split(' ')[0]}
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-[#0B2240] dark:text-slate-100 leading-snug">
                          {item.name}
                        </p>
                        {(() => {
                          const woMatch = writeOffMatchByAssetId.get(item.id);
                          const semanticScore = semanticMatches?.get(item.id);
                          const customNote =
                            item.note && !item.note.toLowerCase().includes('актлах')
                              ? item.note
                              : null;
                          return (
                            <>
                              {semanticScore !== undefined && (
                                <span className="inline-block mt-1 mr-1 px-1.5 py-0.5 text-[10.5px] font-mono tabular-nums font-semibold rounded-md bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-sky-300 border border-slate-300 dark:border-slate-700">
                                  Тохирол: {Math.round(semanticScore * 100)}%
                                </span>
                              )}
                              {woMatch && (
                                <span className="inline-block mt-1 mr-1 px-1.5 py-0.5 text-[10.5px] font-semibold rounded-md bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                                  Актлах саналтай · №{woMatch.docNumber}
                                </span>
                              )}
                              {customNote && (
                                <span className="inline-block mt-1 px-1.5 py-0.5 text-[10.5px] font-semibold rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                                  {customNote}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {item.commissionedDate}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {item.custodian}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-[#0B2240] dark:text-slate-100">
                          {item.bookQty % 1 === 0 ? item.bookQty : item.bookQty.toFixed(2)}
                        </span>{' '}
                        <span className="text-slate-500 dark:text-slate-400 text-[11px]">{item.unit}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0B2240] dark:text-slate-100 whitespace-nowrap">
                        {formatExactMnt(item.originalCostMnt)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatExactMnt(item.accumulatedDepMnt)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                          hasResidual ? 'text-[#C2410C] dark:text-orange-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {hasResidual ? formatExactMnt(item.netBookValueMnt) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setQrLabelAsset(item)}
                            className="p-1.5 text-[#0B2240] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-md cursor-pointer"
                            title="QR шошго хэвлэх"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDecisionModalAsset(item)}
                            className="p-1.5 text-[#0B2240] dark:text-sky-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                            title="AI актлах & ангилал үнэлгээ"
                          >
                            <Scale className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartTransferFromAsset(item)}
                            className="p-1.5 text-[#C2410C] dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-md cursor-pointer"
                            title="Энэ хөрөнгийг шилжүүлэх (ҮХ-4)"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartWriteOffFromAsset(item)}
                            className="p-1.5 text-[#0F766E] dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 rounded-md cursor-pointer"
                            title="Энэ хөрөнгөөр актлах санал үүсгэх (ҮХ-3)"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const resolvedCat = getMasterAssetCategory(item);
                              setEditingModal({
                                mode: 'edit',
                                customCategoryMode: !availableCategories.includes(resolvedCat),
                                draft: { ...item, category: resolvedCat },
                              });
                            }}
                            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
                            title="Засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(item.id)}
                            className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md cursor-pointer"
                            title="Устгах"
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
            <tfoot>
              <tr className="bg-slate-100 dark:bg-slate-800 border-t-2 border-slate-300 dark:border-slate-700 font-bold text-[#0B2240] dark:text-slate-100">
                <td colSpan={7} className="py-3 px-3 text-right">
                  {filteredAssets.length === assets.length
                    ? 'НИЙТ ДАНСНЫ ДҮН:'
                    : `ШҮҮГДСЭН ДҮН (${filteredAssets.length} мөр):`}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatExactMnt(filteredSummary.totalQty)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatExactMnt(filteredSummary.totalOriginalCostMnt)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                  {formatExactMnt(filteredSummary.totalAccumulatedDepMnt)}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#C2410C] dark:text-orange-400 whitespace-nowrap">
                  {formatExactMnt(filteredSummary.totalNetBookValueMnt)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="px-3.5 sm:px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <span>Хуудсанд:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2.5 min-h-[38px] py-1 border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 text-xs font-mono"
            >
              <option value={30}>30</option>
              <option value={60}>60</option>
              <option value={120}>120</option>
              <option value={500}>Бүгд ({filteredAssets.length})</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 min-h-[38px] py-1 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md disabled:opacity-40 cursor-pointer font-medium"
            >
              Өмнөх
            </button>
            <span className="font-mono tabular-nums text-[#0B2240] dark:text-slate-100 font-semibold">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 min-h-[38px] py-1 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md disabled:opacity-40 cursor-pointer font-medium"
            >
              Дараах
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Asset Modal */}
      {editingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/80 flex items-center justify-center p-2.5 sm:p-4">
          <form
            onSubmit={handleSaveDraft}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-w-2xl w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
                {editingModal.mode === 'create'
                  ? 'Үндсэн хөрөнгийн баазад шинэ хөрөнгө нэмэх'
                  : `Хөрөнгийн мэдээлэл засах (#${editingModal.draft.rowNo})`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingModal(null)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">
                    Хөрөнгийн категори *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingModal({
                        ...editingModal,
                        customCategoryMode: !editingModal.customCategoryMode,
                      })
                    }
                    className="text-[11px] font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
                  >
                    {editingModal.customCategoryMode ? 'Жагсаалтаас сонгох' : '+ Шинэ категори бичих'}
                  </button>
                </div>
                {editingModal.customCategoryMode ? (
                  <input
                    type="text"
                    required
                    placeholder="Ж: Барилга, Машин механизм, Цахилгаан тоног төхөөрөмж..."
                    value={editingModal.draft.category || ''}
                    onChange={(e) =>
                      setEditingModal({
                        ...editingModal,
                        draft: { ...editingModal.draft, category: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
                  />
                ) : (
                  <select
                    value={editingModal.draft.category || DEFAULT_ASSET_CATEGORY}
                    onChange={(e) =>
                      setEditingModal({
                        ...editingModal,
                        draft: { ...editingModal.draft, category: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Дансны дугаар
                </label>
                <input
                  type="text"
                  placeholder="Ж: 20060102000 0000000001"
                  value={editingModal.draft.accountCode}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, accountCode: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Байршил (Код + Нэгж) *
                </label>
                <input
                  type="text"
                  required
                  value={editingModal.draft.locationRaw}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, locationRaw: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгө ID *
                </label>
                <input
                  type="text"
                  required
                  value={editingModal.draft.assetId}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, assetId: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгийн нэр *
                </label>
                <input
                  type="text"
                  required
                  value={editingModal.draft.name}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, name: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгийн код
                </label>
                <input
                  type="text"
                  value={editingModal.draft.assetCode}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, assetCode: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Төрийн өмчийн шинэ код
                </label>
                <input
                  type="text"
                  value={editingModal.draft.stateFinCode}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, stateFinCode: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Эд хариуцагч
                </label>
                <input
                  type="text"
                  value={editingModal.draft.custodian}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, custodian: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Ашиглалтад орсон огноо
                </label>
                <input
                  type="text"
                  value={editingModal.draft.commissionedDate}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: {
                        ...editingModal.draft,
                        commissionedDate: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>

              <div className="grid grid-cols-3 gap-2 md:col-span-2">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Хэмжих нэгж
                  </label>
                  <select
                    value={editingModal.draft.unit}
                    onChange={(e) =>
                      setEditingModal({
                        ...editingModal,
                        draft: {
                          ...editingModal.draft,
                          unit: e.target.value as MasterAssetUnit,
                        },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
                  >
                    {UNIT_OPTIONS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Баазад тоо
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingModal.draft.bookQty}
                    onChange={(e) =>
                      setEditingModal({
                        ...editingModal,
                        draft: {
                          ...editingModal.draft,
                          bookQty: Math.max(0, parseFloat(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Тооллогоор
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingModal.draft.countedQty}
                    onChange={(e) =>
                      setEditingModal({
                        ...editingModal,
                        draft: {
                          ...editingModal.draft,
                          countedQty: Math.max(0, parseFloat(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Анхны өртөг (₮)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editingModal.draft.originalCostMnt}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: {
                        ...editingModal.draft,
                        originalCostMnt: Math.max(0, parseFloat(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хуримтлагдсан элэгдэл (₮)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editingModal.draft.accumulatedDepMnt}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: {
                        ...editingModal.draft,
                        accumulatedDepMnt: Math.max(0, parseFloat(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md font-mono"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Тэмдэглэл (ж: Актлах саналтай, МТА-д өгсөн)
                </label>
                <input
                  type="text"
                  value={editingModal.draft.note || ''}
                  onChange={(e) =>
                    setEditingModal({
                      ...editingModal,
                      draft: { ...editingModal.draft, note: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 rounded-md"
                />
              </div>

              <div className="md:col-span-2 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                {editPhotoError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">{editPhotoError}</p>
                )}
                <MultiPhotoGalleryUploader
                  photos={getNormalizedAssetPhotos(editingModal.draft)}
                  onChange={(nextPhotos) =>
                    setEditingModal((prev) =>
                      prev
                        ? {
                            ...prev,
                            draft: withSyncedPhotoFields(prev.draft, nextPhotos),
                          }
                        : null
                    )
                  }
                  showActBadges
                  title="Хөрөнгийн фото зургууд"
                  subtitle="Хэдэн ч зураг зэрэг чирж эсвэл сонгож оруулах боломжтой (эхний 2 зураг А4 баримтад орно)"
                  onError={setEditPhotoError}
                  onBusyChange={setEditBusy}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setEditPhotoError(null);
                  setEditingModal(null);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                Болих
              </button>
              <button
                type="submit"
                disabled={editBusy}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 hover:bg-[#132F54] dark:hover:bg-indigo-500 rounded-md cursor-pointer disabled:opacity-50"
              >
                Хадгалах
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Photo Upload & Preview Modal */}
      {activePhotoAsset && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 flex items-center justify-center p-2.5 sm:p-4"
          onClick={() => setPhotoModalAssetId(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-4xl w-full p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#0B2240] dark:bg-indigo-600 text-white rounded-md">
                    {activePhotoAsset.assetId}
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B2240] dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md">
                    {getMasterAssetCategory(activePhotoAsset)}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100 mt-1.5">
                  {activePhotoAsset.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activePhotoAsset.departmentName} · Эд хариуцагч: {activePhotoAsset.custodian || '—'} · Код: {activePhotoAsset.assetCode || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalAssetId(null)}
                className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {photoError && (
              <div className="px-3 py-2 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md text-xs font-medium text-red-700 dark:text-red-300">
                {photoError}
              </div>
            )}

            <MultiPhotoGalleryUploader
              photos={getNormalizedAssetPhotos(activePhotoAsset)}
              onChange={(nextPhotos) =>
                handleSetAssetPhotos(activePhotoAsset.id, nextPhotos)
              }
              showActBadges
              onError={setPhotoError}
              onBusyChange={setPhotoBusy}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Зургууд автоматаар хадгалагдах ба дарааллыг сум дарж сольж болно.
              </span>
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => setPhotoModalAssetId(null)}
                className="px-4 py-2 font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 hover:bg-[#132F54] dark:hover:bg-indigo-500 rounded-md cursor-pointer disabled:opacity-50"
              >
                Хаах
              </button>
            </div>
          </div>
        </div>
      )}

      {decisionModalAsset && (
        <AssetDecisionBadgeModal
          asset={decisionModalAsset}
          onClose={() => setDecisionModalAsset(null)}
          onApplyCategory={(assetId, nextCategory) => {
            onChange({
              ...data,
              masterAssets: assets.map((a) =>
                a.id === assetId ? { ...a, category: nextCategory } : a
              ),
            });
          }}
          onStartTransfer={onStartTransferFromAsset}
          onStartWriteOff={onStartWriteOffFromAsset}
        />
      )}

      {scannerOpen && (
        <QrAssetScannerModal
          assets={assets}
          onClose={() => setScannerOpen(false)}
          onUpdateAsset={(updated) => {
            onChange({
              ...data,
              masterAssets: assets.map((a) =>
                a.id === updated.id ? updated : a
              ),
            });
          }}
          onStartTransfer={onStartTransferFromAsset}
          onStartWriteOff={onStartWriteOffFromAsset}
        />
      )}

      {qrLabelAsset && (
        <QrAssetLabelModal
          asset={qrLabelAsset}
          onClose={() => setQrLabelAsset(null)}
        />
      )}
    </div>
  );
};
