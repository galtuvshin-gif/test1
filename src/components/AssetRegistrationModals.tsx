import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  ImagePlus,
  Printer,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AssetTransferItem,
  InventoryReportData,
  MasterAssetItem,
  TransferFormType,
  TransferStatus,
  WriteOffAssetCategoryType,
  WriteOffAssetItem,
  WriteOffDisposalMethod,
} from '../types/inventory';
import {
  formatExactMntFromMillions,
  formatMntMillions,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import {
  formatExactMnt,
  getMasterAssetCategory,
  MASTER_ASSETS_2026_10_31,
} from '../data/masterAssets2026';
import {
  compressImageFile,
  getNormalizedAssetPhotos,
  withSyncedPhotoFields,
} from '../utils/imageUtils';
import { MultiPhotoGalleryUploader } from './MultiPhotoGalleryUploader';

export const TRANSFER_FORM_OPTIONS: {
  value: TransferFormType;
  label: string;
  hint: string;
}[] = [
  {
    value: 'ҮХ-4 Дотоод шилжүүлэг',
    label: 'НХМаягт ҮХ-4 · ГҮ дотоод шилжүүлэг',
    hint: 'Гангийн үйлдвэрийн цех, албад хооронд шилжүүлэх дагалдах хуудас',
  },
  {
    value: 'ҮХ-4 Салбар / Уурхай шилжүүлэг',
    label: 'НХМаягт ҮХ-4 · Салбар / Уурхай / Төв компани',
    hint: 'Төв компани, Төмөртолгой, Төмөртэй уурхай руу шилжүүлэх хувилбар',
  },
  {
    value: 'ҮХ-1 Хүлээн авах, шилжүүлэх',
    label: 'НХМаягт ҮХ-1 · Хүлээн авах, шилжүүлэх баримт',
    hint: 'Шинэ болон бусад нэгжээс ашиглалтад хүлээн авах албан баримт',
  },
  {
    value: 'ҮХ-2 Өргөтгөл, их засвар',
    label: 'НХМаягт ҮХ-2 · Өргөтгөл, сайжруулалт, их засвар',
    hint: 'Их засвар, капиталчлагдах зардлыг хүлээн авах баримт',
  },
];

export const TRANSFER_STATUS_OPTIONS: TransferStatus[] = [
  'Батлагдсан',
  'Хүлээлгэн өгсөн',
  'Хянагдаж буй',
];

export const WRITEOFF_DISPOSAL_OPTIONS: WriteOffDisposalMethod[] = [
  'Шууд актлах / Устгах',
  'Худалдан борлуулах',
  'Сэлбэг, эд анги болгон ашиглах',
  'Хоёрдогч түүхий эд (хаягдал төмөр) болгох',
];

export const WRITEOFF_CATEGORY_OPTIONS: {
  value: WriteOffAssetCategoryType;
  engineerNote: string;
}[] = [
  {
    value: 'Тоног төхөөрөмж',
    engineerNote: 'Тухайн тоног төхөөрөмж хариуцсан инженер гарын үсэг зурна',
  },
  {
    value: 'Үйлдвэрийн тоног төхөөрөмж',
    engineerNote: 'Цехийн тоног төхөөрөмж хариуцсан инженер гарын үсэг зурна',
  },
  {
    value: 'Оффисын тоног төхөөрөмж',
    engineerNote: 'МТХ эсвэл хариуцсан инженер гарын үсэг зурна',
  },
  {
    value: 'Компьютер, дагалдах хэрэгсэл',
    engineerNote: 'МТХ-ны компьютер, сүлжээний инженер гарын үсэг зурна',
  },
  {
    value: 'Тээврийн хэрэгсэл, машин механизм',
    engineerNote: 'ТЗМХ-ийн хариуцсан хүн гарын үсэг зурна',
  },
  {
    value: 'Тээврийн хэрэгсэл',
    engineerNote: 'АТА / ТЗМХ-ийн инженер гарын үсэг зурна',
  },
  {
    value: 'Машин, механизм',
    engineerNote: 'ТЗМХ-ийн хариуцсан инженер гарын үсэг зурна',
  },
  {
    value: 'Барилга байгууламж',
    engineerNote: 'Барилгын инженер гарын үсэг зурна',
  },
  {
    value: 'Барилга',
    engineerNote: 'Барилгын инженер гарын үсэг зурна',
  },
  {
    value: 'Байгууламж',
    engineerNote: 'Барилга, байгууламжийн инженер гарын үсэг зурна',
  },
  {
    value: 'Нийтийн эзэмшил',
    engineerNote: 'ҮШСЦ / Барилгын инженер гарын үсэг зурна',
  },
  {
    value: 'Газар',
    engineerNote: 'Өмч, газрын харилцааны хариуцсан ажилтан гарын үсэг зурна',
  },
  {
    value: 'Дэд бүтэц, шугам сүлжээ',
    engineerNote: 'ҮШСЦ / ЦА-ны хариуцсан инженер гарын үсэг зурна',
  },
  {
    value: 'Тавилга, эд хогшил',
    engineerNote: 'Инженерийн гарын үсэг шаардлагагүй',
  },
  {
    value: 'Бусад хөрөнгө',
    engineerNote: 'Хариуцсан мэргэжилтэн гарын үсэг зурна',
  },
];

export function mapMasterCategoryToWriteOffType(
  category: string,
  assetName: string
): WriteOffAssetCategoryType {
  const c = category.trim();
  if (c === 'Тээврийн хэрэгсэл') return 'Тээврийн хэрэгсэл';
  if (c === 'Машин, механизм') return 'Машин, механизм';
  if (c === 'Барилга') return 'Барилга';
  if (c === 'Байгууламж') return 'Байгууламж';
  if (c === 'Барилга, байгууламж' || c === 'Барилга байгууламж') return 'Барилга байгууламж';
  if (c === 'Нийтийн эзэмшил') return 'Нийтийн эзэмшил';
  if (c === 'Газар') return 'Газар';
  if (c === 'Дэд бүтэц, шугам сүлжээ') return 'Дэд бүтэц, шугам сүлжээ';
  if (c === 'Тавилга, эд хогшил' || c === 'Тавилга эд хогшил') return 'Тавилга, эд хогшил';
  if (c === 'Үйлдвэрийн тоног төхөөрөмж' || c === 'Машин, тоног төхөөрөмж') {
    return 'Үйлдвэрийн тоног төхөөрөмж';
  }
  if (c === 'Компьютер, дагалдах хэрэгсэл') return 'Компьютер, дагалдах хэрэгсэл';
  if (c === 'Бусад хөрөнгө') return 'Бусад хөрөнгө';

  const lowerName = assetName.toLowerCase();
  if (
    lowerName.includes('компьютер') ||
    lowerName.includes('принтер') ||
    lowerName.includes('дэлгэц') ||
    lowerName.includes('процессор') ||
    lowerName.includes('зөөврийн') ||
    lowerName.includes('таблет') ||
    lowerName.includes('скайнер')
  ) {
    return 'Компьютер, дагалдах хэрэгсэл';
  }
  return c === 'Оффисын тоног төхөөрөмж' ? 'Оффисын тоног төхөөрөмж' : 'Тоног төхөөрөмж';
}

export const PhotoDropSlot: React.FC<{
  title: string;
  hint: string;
  value?: string;
  busy: boolean;
  onChange: (dataUrl: string | undefined) => void;
  onError: (msg: string) => void;
  onBusyChange: (b: boolean) => void;
}> = ({ title, hint, value, busy, onChange, onError, onBusyChange }) => {
  const [dragging, setDragging] = useState(false);

  const processFile = async (file: File | undefined) => {
    if (!file) return;
    onBusyChange(true);
    try {
      const compressed = await compressImageFile(file);
      onChange(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Зураг хавсаргахад алдаа гарлаа.');
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#0B2240] dark:text-slate-100">{title}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
          >
            Арилгах
          </button>
        )}
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          void processFile(f);
        }}
        className={`relative aspect-[16/10] w-full rounded-lg border border-dashed flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-colors ${
          dragging
            ? 'border-[#C2410C] dark:border-orange-400 bg-orange-50/70 dark:bg-orange-950/30'
            : value
            ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70'
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100/80 dark:hover:bg-slate-800'
        }`}
      >
        {value ? (
          <>
            <img src={value} alt={title} className="w-full h-full object-cover" />
            <span className="absolute bottom-2 right-2 px-2 py-1 text-[11px] font-semibold bg-white/95 dark:bg-slate-900/95 text-[#0B2240] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded shadow-xs flex items-center gap-1">
              <ImagePlus className="w-3 h-3 text-[#C2410C] dark:text-orange-400" />
              Зураг солих
            </span>
          </>
        ) : (
          <div className="text-center px-4 py-3 text-slate-500 dark:text-slate-400">
            {busy ? (
              <p className="text-xs font-semibold text-[#0B2240] dark:text-slate-100">Зураг боловсруулж байна...</p>
            ) : (
              <>
                <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-2 text-[#C2410C] dark:text-orange-400">
                  <Upload className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-[#0B2240] dark:text-slate-100">
                  Зураг чирж оруулах эсвэл сонгох
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{hint}</p>
              </>
            )}
          </div>
        )}
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            void processFile(f);
          }}
          className="sr-only"
        />
      </label>
    </div>
  );
};

const MasterAssetQuickPicker: React.FC<{
  assets: MasterAssetItem[];
  onPick: (asset: MasterAssetItem) => void;
}> = ({ assets, onPick }) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [open, setOpen] = useState(false);

  const categories = React.useMemo(() => {
    const set = new Set<string>();
    for (const a of assets) set.add(getMasterAssetCategory(a));
    return Array.from(set);
  }, [assets]);

  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const byCategory =
      categoryFilter === 'ALL'
        ? assets
        : assets.filter((a) => getMasterAssetCategory(a) === categoryFilter);
    const list = q
      ? byCategory.filter(
          (a) =>
            a.assetId.toLowerCase().includes(q) ||
            a.assetCode.toLowerCase().includes(q) ||
            a.name.toLowerCase().includes(q) ||
            a.custodian.toLowerCase().includes(q) ||
            a.departmentName.toLowerCase().includes(q) ||
            getMasterAssetCategory(a).toLowerCase().includes(q)
        )
      : byCategory;
    return list.slice(0, 14);
  }, [assets, query, categoryFilter]);

  return (
    <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#0B2240] dark:text-slate-100">
          <Database className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
          <span className="font-bold">
            2026.10.31 бүх хөрөнгийн жагсаалтаас сонгож бөглөх ({assets.length}):
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] font-semibold text-[#C2410C] dark:text-orange-400 hover:underline cursor-pointer"
        >
          {open ? 'Хаах' : 'Жагсаалт нээх'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-7 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Хөрөнгө ID, код, нэр, категори эсвэл эд хариуцагчаар хайх..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
          />
        </div>
        <div className="sm:col-span-5">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setOpen(true);
            }}
            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
          >
            <option value="ALL">Бүх категори ({assets.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {open && (
        <div className="max-h-44 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md divide-y divide-slate-100 dark:divide-slate-800">
          {matches.length === 0 ? (
            <p className="p-3 text-xs text-slate-500 dark:text-slate-400 text-center">
              Тохирох хөрөнгө олдсонгүй.
            </p>
          ) : (
            matches.map((a) => {
              const photos = getNormalizedAssetPhotos(a);
              const thumb = photos[0];
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    onPick(a);
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-orange-50/70 dark:hover:bg-orange-950/30 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {thumb && (
                      <div className="relative w-9 h-7 rounded border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
                        <img
                          src={thumb}
                          alt={a.name}
                          className="w-full h-full object-cover"
                        />
                        {photos.length > 1 && (
                          <span className="absolute bottom-0 right-0 px-1 text-[8px] font-mono font-bold bg-[#0B2240]/85 text-white">
                            {photos.length}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B2240] dark:text-slate-100 truncate">
                        <span className="font-mono text-[#C2410C] dark:text-orange-400 mr-1.5">
                          {a.assetId}
                        </span>
                        {a.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {getMasterAssetCategory(a)} · {a.departmentName} · Хариуцагч: {a.custodian}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                    {formatExactMnt(a.originalCostMnt)} ₮
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

interface TransferRegistrationModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialItem: AssetTransferItem;
  data: InventoryReportData;
  onClose: () => void;
  onSave: (item: AssetTransferItem, openPrintAfter: boolean) => void;
}

export const TransferRegistrationModal: React.FC<TransferRegistrationModalProps> = ({
  isOpen,
  mode,
  initialItem,
  data,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<AssetTransferItem>(initialItem);
  const [inputUnit, setInputUnit] = useState<'million' | 'mnt'>('million');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    setDraft(initialItem);
    setErrorMsg(null);
  }, [initialItem, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeForm: TransferFormType = draft.formType || 'ҮХ-4 Дотоод шилжүүлэг';
  const formInfo = TRANSFER_FORM_OPTIONS.find((f) => f.value === activeForm);
  const isOverhaul = activeForm === 'ҮХ-2 Өргөтгөл, их засвар';
  const isBranch = activeForm === 'ҮХ-4 Салбар / Уурхай шилжүүлэг';

  const setField = <K extends keyof AssetTransferItem>(
    field: K,
    value: AssetTransferItem[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const toDisplayAmount = (millions: number) =>
    inputUnit === 'million' ? millions : Math.round(millions * 1_000_000);

  const handleAmountChange = (
    field: 'originalCostMnt' | 'accumulatedDepMnt' | 'netBookValueMnt',
    rawValue: string
  ) => {
    const parsed = Math.max(0, parseFloat(rawValue) || 0);
    const inMillions = inputUnit === 'million' ? parsed : parsed / 1_000_000;
    setDraft((prev) => {
      const next = { ...prev, [field]: Number(inMillions.toFixed(3)) };
      if (field === 'originalCostMnt' || field === 'accumulatedDepMnt') {
        next.netBookValueMnt = Number(
          Math.max(0, next.originalCostMnt - next.accumulatedDepMnt).toFixed(3)
        );
      }
      return next;
    });
  };

  const applyFromMasterAsset = (asset: MasterAssetItem) => {
    const assetPhotos = getNormalizedAssetPhotos(asset);
    setDraft((prev) => {
      const next = {
        ...prev,
        assetCode: asset.assetId,
        registrationNo: asset.assetCode,
        dossierNo: asset.assetCode,
        commissionedDate: asset.commissionedDate,
        lastDepDate: '2026/10/31',
        assetName: asset.name,
        fromDepartment: asset.departmentName,
        fromCustodian: asset.custodian,
        quantity: asset.bookQty,
        originalCostMnt: Number((asset.originalCostMnt / 1_000_000).toFixed(4)),
        accumulatedDepMnt: Number((asset.accumulatedDepMnt / 1_000_000).toFixed(4)),
        netBookValueMnt: Number((asset.netBookValueMnt / 1_000_000).toFixed(4)),
      };
      return assetPhotos.length > 0
        ? withSyncedPhotoFields(next, assetPhotos)
        : next;
    });
  };

  const applyFromVariance = (varianceId: string) => {
    const v = data.variances.find((x) => x.id === varianceId);
    if (!v) return;
    setDraft((prev) => ({
      ...prev,
      assetCode: v.assetCode,
      assetName: v.assetName,
      fromDepartment: v.department,
      quantity: v.quantity,
      originalCostMnt: v.amountMnt,
      netBookValueMnt: Math.max(0, v.amountMnt - prev.accumulatedDepMnt),
      reason: v.finding || prev.reason,
    }));
  };

  const submit = (openPrintAfter: boolean) => {
    if (!draft.assetName.trim()) {
      setErrorMsg('Үндсэн хөрөнгийн нэрийг заавал оруулна уу.');
      return;
    }
    if (!draft.assetCode.trim()) {
      setErrorMsg('Хөрөнгийн кодыг заавал оруулна уу.');
      return;
    }
    if (!draft.fromDepartment.trim() || !draft.toDepartment.trim()) {
      setErrorMsg('Хүлээлгэн өгөх болон хүлээн авах нэгжийг заавал бөглөнө үү.');
      return;
    }
    onSave(draft, openPrintAfter);
  };

  const depPercent =
    draft.originalCostMnt > 0
      ? Math.min(100, Math.round((draft.accumulatedDepMnt / draft.originalCostMnt) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 dark:bg-slate-950/80 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-[#F8FAFC] dark:bg-slate-800/80">
          <div>
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
              {mode === 'create'
                ? 'Шинэ хөрөнгийн шилжүүлэг / баримт бүртгэх'
                : `Шилжүүлгийн бүртгэл засах · ${draft.transferDocNo}`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Бүртгэсэн мэдээлэл А4 маягт (ҮХ-4, ҮХ-1, ҮХ-2) болон танилцуулгын слайд руу шууд орно.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="px-3.5 py-2.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs font-medium text-red-700 dark:text-red-300 flex items-center justify-between">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-2.5">
              <MasterAssetQuickPicker
                assets={data.masterAssets || MASTER_ASSETS_2026_10_31}
                onPick={applyFromMasterAsset}
              />
              {data.variances.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <Sparkles className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
                    <span className="font-semibold">Тооллогын зөрүүнээс хурдан татах:</span>
                  </div>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyFromVariance(e.target.value);
                    }}
                    className="px-2.5 py-1 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md max-w-xs"
                  >
                    <option value="">-- Зөрүүний бүртгэлээс сонгох --</option>
                    {data.variances.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.assetCode} · {v.assetName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Section 1: Form Type & Asset Identity */}
          <section className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide">
                1. Маягтын төрөл ба Хөрөнгийн үндсэн бүртгэл
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{formInfo?.hint}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Баримтын маягтын төрөл *
                </label>
                <select
                  value={activeForm}
                  onChange={(e) => setField('formType', e.target.value as TransferFormType)}
                  className="w-full px-3 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  {TRANSFER_FORM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Баримтын дугаар *
                </label>
                <input
                  type="text"
                  value={draft.transferDocNo}
                  onChange={(e) => setField('transferDocNo', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Баримтын огноо
                </label>
                <input
                  type="text"
                  value={draft.transferDate}
                  onChange={(e) => setField('transferDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хөрөнгийн код *
                </label>
                <input
                  type="text"
                  value={draft.assetCode}
                  onChange={(e) => setField('assetCode', e.target.value)}
                  placeholder="Ж: ГҮ-503-0641"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-8">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Үндсэн хөрөнгийн нэр *
                </label>
                <input
                  type="text"
                  value={draft.assetName}
                  onChange={(e) => setField('assetName', e.target.value)}
                  placeholder="Хөрөнгийн албан ёсны бүтэн нэр"
                  className="w-full px-3 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Бүртгэлийн дугаар
                </label>
                <input
                  type="text"
                  value={draft.registrationNo || ''}
                  onChange={(e) => setField('registrationNo', e.target.value)}
                  placeholder="Ж: 1-003ШШ82"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Үйлдвэрлэсэн улс
                </label>
                <input
                  type="text"
                  value={draft.manufacturerCountry || ''}
                  onChange={(e) => setField('manufacturerCountry', e.target.value)}
                  placeholder="Хятад, ОХУ, Япон..."
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ашиглалтад орсон огноо
                </label>
                <input
                  type="text"
                  value={draft.commissionedDate || ''}
                  onChange={(e) => setField('commissionedDate', e.target.value)}
                  placeholder="2018/06/30"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хувийн хэргийн №
                </label>
                <input
                  type="text"
                  value={draft.dossierNo || ''}
                  onChange={(e) => setField('dossierNo', e.target.value)}
                  placeholder="19752232"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Parties & Cost Calculator */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide">
                2. Хүлээлгэн өгөх / Хүлээн авах тал ба Балансын дүн
              </h3>
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setInputUnit('million')}
                  className={`px-2.5 py-1 text-[11px] rounded cursor-pointer ${
                    inputUnit === 'million'
                      ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Сая ₮-өөр оруулах
                </button>
                <button
                  type="button"
                  onClick={() => setInputUnit('mnt')}
                  className={`px-2.5 py-1 text-[11px] rounded cursor-pointer ${
                    inputUnit === 'mnt'
                      ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Бүтэн ₮-өөр оруулах
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/70 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold text-[#C2410C] dark:text-orange-400 uppercase">
                  Хүлээлгэн өгсөн (Гарах тал)
                </p>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Цех, алба, нэгж *
                  </label>
                  <input
                    type="text"
                    list="modal-departments-list"
                    value={draft.fromDepartment}
                    onChange={(e) => setField('fromDepartment', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Нэгжийн дарга
                    </label>
                    <input
                      type="text"
                      value={draft.fromDeptHead || ''}
                      onChange={(e) => setField('fromDeptHead', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Эд хариуцагч
                    </label>
                    <input
                      type="text"
                      value={draft.fromCustodian}
                      onChange={(e) => setField('fromCustodian', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold text-[#0B2240] dark:text-sky-300 uppercase">
                  Хүлээн авсан (Орох тал)
                </p>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Цех, алба, нэгж *
                  </label>
                  <input
                    type="text"
                    list="modal-departments-list"
                    value={draft.toDepartment}
                    onChange={(e) => setField('toDepartment', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Нэгжийн дарга
                    </label>
                    <input
                      type="text"
                      value={draft.toDeptHead || ''}
                      onChange={(e) => setField('toDeptHead', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Эд хариуцагч
                    </label>
                    <input
                      type="text"
                      value={draft.toCustodian}
                      onChange={(e) => setField('toCustodian', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
                {isBranch && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Хүлээн авагч нягтлан
                      </label>
                      <input
                        type="text"
                        value={draft.toAccountant || ''}
                        onChange={(e) => setField('toAccountant', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Хүлээн авагч нярав
                      </label>
                      <input
                        type="text"
                        value={draft.toStorekeeper || ''}
                        onChange={(e) => setField('toStorekeeper', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Тоо ширхэг
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.quantity}
                  onChange={(e) =>
                    setField('quantity', Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Анхны өртөг ({inputUnit === 'million' ? 'сая ₮' : '₮'})
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.1' : '1000'}
                  value={toDisplayAmount(draft.originalCostMnt)}
                  onChange={(e) => handleAmountChange('originalCostMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Элэгдэл ({inputUnit === 'million' ? 'сая ₮' : '₮'}) · {depPercent}%
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.1' : '1000'}
                  value={toDisplayAmount(draft.accumulatedDepMnt)}
                  onChange={(e) => handleAmountChange('accumulatedDepMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Үлдэх өртөг ({formatMntMillions(draft.netBookValueMnt)} сая ₮)
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.1' : '1000'}
                  value={toDisplayAmount(draft.netBookValueMnt)}
                  onChange={(e) => handleAmountChange('netBookValueMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums font-bold text-[#0B2240] dark:text-sky-300 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Төлөв
                </label>
                <select
                  value={draft.status}
                  onChange={(e) => setField('status', e.target.value as TransferStatus)}
                  className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  {TRANSFER_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isOverhaul && (
              <div className="bg-orange-50/50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900 rounded-lg p-3.5 space-y-3">
                <p className="text-xs font-bold text-[#9A3412] dark:text-orange-300">
                  НХМаягт ҮХ-2 · Их засвар, өргөтгөл, сайжруулалтын үзүүлэлт
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Засвар эхэлсэн огноо
                    </label>
                    <input
                      type="text"
                      value={draft.repairStartDate || ''}
                      onChange={(e) => setField('repairStartDate', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Засвар дууссан огноо
                    </label>
                    <input
                      type="text"
                      value={draft.repairEndDate || ''}
                      onChange={(e) => setField('repairEndDate', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Хоног
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={draft.repairDays || 0}
                      onChange={(e) =>
                        setField('repairDays', Math.max(0, parseInt(e.target.value, 10) || 0))
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Уртассан хугацаа
                    </label>
                    <input
                      type="text"
                      value={draft.extendedUsefulLife || ''}
                      onChange={(e) => setField('extendedUsefulLife', e.target.value)}
                      placeholder="5 жил"
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Их засвар төлөвлөгөө (сая ₮)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={draft.plannedOverhaulCost || 0}
                      onChange={(e) =>
                        setField(
                          'plannedOverhaulCost',
                          Math.max(0, parseFloat(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Их засвар гүйцэтгэл (сая ₮)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={draft.actualOverhaulCost || 0}
                      onChange={(e) =>
                        setField(
                          'actualOverhaulCost',
                          Math.max(0, parseFloat(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Сайжруулалт (сая ₮)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={draft.actualImprovementCost || 0}
                      onChange={(e) =>
                        setField(
                          'actualImprovementCost',
                          Math.max(0, parseFloat(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Өргөтгөл (сая ₮)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={draft.actualUpgradeCost || 0}
                      onChange={(e) =>
                        setField(
                          'actualUpgradeCost',
                          Math.max(0, parseFloat(e.target.value) || 0)
                        )
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Section 3: Reasoning & Dual Photos */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide border-b border-slate-200 dark:border-slate-800 pb-2">
              3. Үндэслэл, байдлын тодорхойлолт ба Фото зураг
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Шилжүүлэх үндэслэл / Тэмдэглэл
                </label>
                <textarea
                  rows={2}
                  value={draft.reason}
                  onChange={(e) => setField('reason', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хөрөнгийн байдлын тодорхойлолт
                </label>
                <textarea
                  rows={2}
                  value={draft.conditionNote || ''}
                  onChange={(e) => setField('conditionNote', e.target.value)}
                  placeholder="Ж: Хэвийн ажиллагаатай, иж бүрдэл бүрэн."
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="pt-1">
              <MultiPhotoGalleryUploader
                photos={getNormalizedAssetPhotos(draft)}
                onChange={(nextPhotos) =>
                  setDraft((prev) => withSyncedPhotoFields(prev, nextPhotos))
                }
                showActBadges
                title="Фото зураг (Хэдэн ч зураг нэмэх боломжтой)"
                subtitle="Эхний 2 зураг А4 баримтын үндсэн зургийн хайрцагт орно"
                onError={setErrorMsg}
                onBusyChange={setPhotoBusy}
              />
            </div>
          </section>
        </div>

        {/* Shared department datalist */}
        <datalist id="modal-departments-list">
          {data.departments.map((d) => (
            <option key={d.id} value={d.name} />
          ))}
          <option value="Төв компани" />
          <option value="Төмөртолгой уурхай" />
          <option value="Төмөртэй уурхай" />
          <option value="Төв агуулах" />
        </datalist>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Болих
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => submit(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
              Хадгалаад Акт хэвлэх
            </button>
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => submit(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 hover:bg-[#132F54] dark:hover:bg-indigo-500 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 text-orange-300" />
              Бүртгэж хадгалах
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface WriteOffRegistrationModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialItem: WriteOffAssetItem;
  data: InventoryReportData;
  onClose: () => void;
  onSave: (item: WriteOffAssetItem, openPrintAfter: boolean) => void;
}

export const WriteOffRegistrationModal: React.FC<WriteOffRegistrationModalProps> = ({
  isOpen,
  mode,
  initialItem,
  data,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<WriteOffAssetItem>(initialItem);
  const [inputUnit, setInputUnit] = useState<'million' | 'mnt'>('million');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    setDraft(initialItem);
    setErrorMsg(null);
  }, [initialItem, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const setField = <K extends keyof WriteOffAssetItem>(
    field: K,
    value: WriteOffAssetItem[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const depMnt =
    draft.accumulatedDepMnt ??
    Number(Math.max(0, draft.originalCostMnt - draft.netBookValueMnt).toFixed(8));

  const toDisplayAmount = (millions: number) =>
    inputUnit === 'million'
      ? Number(millions.toFixed(6))
      : Math.round(millions * 1_000_000 * 100) / 100;

  const handleAmountChange = (
    field: 'originalCostMnt' | 'accumulatedDepMnt' | 'netBookValueMnt',
    rawValue: string
  ) => {
    const parsed = Math.max(0, parseFloat(rawValue) || 0);
    const inMillions = Number((inputUnit === 'million' ? parsed : parsed / 1_000_000).toFixed(8));
    setDraft((prev) => {
      const next: WriteOffAssetItem = { ...prev, [field]: inMillions };
      if (field === 'originalCostMnt' || field === 'accumulatedDepMnt') {
        const orig = next.originalCostMnt;
        const dep = next.accumulatedDepMnt ?? depMnt;
        next.accumulatedDepMnt = dep;
        next.netBookValueMnt = Number(Math.max(0, orig - dep).toFixed(8));
      }
      return next;
    });
  };

  const applyFromMasterAsset = (asset: MasterAssetItem) => {
    const resolvedCategory = getMasterAssetCategory(asset);
    const assetPhotos = getNormalizedAssetPhotos(asset);
    setDraft((prev) => {
      const next = {
        ...prev,
        accountName: `${resolvedCategory} (${asset.accountCode.split(' ')[0]})`,
        inventoryCode: asset.assetId,
        registrationNo: asset.assetCode,
        stateRegCode: asset.stateFinCode,
        commissionedYear: asset.commissionedDate,
        unit: asset.unit.toLowerCase(),
        name: asset.name,
        department: asset.departmentName,
        custodianName: asset.custodian,
        quantity: asset.bookQty,
        originalCostMnt: Number((asset.originalCostMnt / 1_000_000).toFixed(8)),
        accumulatedDepMnt: Number((asset.accumulatedDepMnt / 1_000_000).toFixed(8)),
        netBookValueMnt: Number((asset.netBookValueMnt / 1_000_000).toFixed(8)),
        assetCategoryType: mapMasterCategoryToWriteOffType(resolvedCategory, asset.name),
        reason: asset.note
          ? `2026.10.31-ний хөрөнгийн жагсаалтад "${asset.note}" гэж тэмдэглэгдсэн.`
          : prev.reason,
      };
      return assetPhotos.length > 0
        ? withSyncedPhotoFields(next, assetPhotos)
        : next;
    });
  };

  const applyFromVariance = (varianceId: string) => {
    const v = data.variances.find((x) => x.id === varianceId);
    if (!v) return;
    setDraft((prev) => ({
      ...prev,
      inventoryCode: v.assetCode,
      name: v.assetName,
      department: v.department,
      quantity: v.quantity,
      originalCostMnt: v.amountMnt,
      accumulatedDepMnt: v.amountMnt,
      netBookValueMnt: 0,
      reason: v.finding || prev.reason,
    }));
  };

  const categoryInfo = WRITEOFF_CATEGORY_OPTIONS.find(
    (c) => c.value === (draft.assetCategoryType || 'Тоног төхөөрөмж')
  );

  const methodChoices: string[] =
    draft.disposalMethod && !WRITEOFF_DISPOSAL_OPTIONS.includes(draft.disposalMethod)
      ? [draft.disposalMethod, ...WRITEOFF_DISPOSAL_OPTIONS]
      : WRITEOFF_DISPOSAL_OPTIONS;

  const submit = (openPrintAfter: boolean) => {
    if (!draft.name.trim()) {
      setErrorMsg('Үндсэн хөрөнгийн нэрийг заавал оруулна уу.');
      return;
    }
    if (!draft.inventoryCode.trim()) {
      setErrorMsg('Хөрөнгийн кодыг заавал оруулна уу.');
      return;
    }
    if (!draft.department.trim()) {
      setErrorMsg('Санал гаргасан цех / албыг заавал бөглөнө үү.');
      return;
    }
    onSave(draft, openPrintAfter);
  };

  const depPct =
    draft.originalCostMnt > 0
      ? Math.min(100, Math.round((depMnt / draft.originalCostMnt) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 dark:bg-slate-950/80 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-[#F8FAFC] dark:bg-slate-800/80">
          <div>
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
              {mode === 'create'
                ? 'Актлах саналтай хөрөнгө шинээр бүртгэх'
                : `Актлах хөрөнгийн бүртгэл засах · ${draft.docNumber || draft.inventoryCode}`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Бүртгэл хадгалмагц А4 Актлах санал, НХМаягт ҮХ-3 болон 11-р танилцуулгын слайд автоматаар шинэчлэгдэнэ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="px-3.5 py-2.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-lg text-xs font-medium text-red-700 dark:text-red-300 flex items-center justify-between">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {mode === 'create' && (
            <div className="space-y-2.5">
              <MasterAssetQuickPicker
                assets={data.masterAssets || MASTER_ASSETS_2026_10_31}
                onPick={applyFromMasterAsset}
              />
              {data.variances.length > 0 && (
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <Sparkles className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
                    <span className="font-semibold">Тооллогын зөрүүнээс хурдан татах:</span>
                  </div>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) applyFromVariance(e.target.value);
                    }}
                    className="px-2.5 py-1 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md max-w-xs"
                  >
                    <option value="">-- Зөрүүний бүртгэлээс сонгох --</option>
                    {data.variances.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.assetCode} · {v.assetName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Section 1: Codes, Name & Department */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide border-b border-slate-200 dark:border-slate-800 pb-2">
              1. Баримтын мэдээлэл ба Хөрөнгийн код
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Санал №
                </label>
                <input
                  type="text"
                  value={draft.docNumber || ''}
                  onChange={(e) => setField('docNumber', e.target.value)}
                  placeholder="2026/05"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Баримтын огноо
                </label>
                <input
                  type="text"
                  value={draft.docDate || ''}
                  onChange={(e) => setField('docDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Үндсэн хөрөнгийн нэр *
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хөрөнгийн код *
                </label>
                <input
                  type="text"
                  value={draft.inventoryCode}
                  onChange={(e) => setField('inventoryCode', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ТӨ-д бүртгэлтэй код
                </label>
                <input
                  type="text"
                  value={draft.stateRegCode || ''}
                  onChange={(e) => setField('stateRegCode', e.target.value)}
                  placeholder="ТӨ-1503-..."
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Бүртгэлийн дугаар
                </label>
                <input
                  type="text"
                  value={draft.registrationNo || ''}
                  onChange={(e) => setField('registrationNo', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Дансны нэр
                </label>
                <input
                  type="text"
                  value={draft.accountName || ''}
                  onChange={(e) => setField('accountName', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>

              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Санал гаргасан цех / алба *
                </label>
                <input
                  type="text"
                  list="steel-plant-departments"
                  value={draft.department}
                  onChange={(e) => setField('department', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Үйлдвэрлэсэн улс
                </label>
                <input
                  type="text"
                  value={draft.manufacturerCountry || ''}
                  onChange={(e) => setField('manufacturerCountry', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Аш.ор огноо
                </label>
                <input
                  type="text"
                  value={draft.commissionedYear}
                  onChange={(e) => setField('commissionedYear', e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хэмжих нэгж
                </label>
                <input
                  type="text"
                  value={draft.unit || 'ширхэг'}
                  onChange={(e) => setField('unit', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Financial & Proposal Details */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide">
                2. Балансын дүн ба Хөрөнгийн төрөл
              </h3>
              <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setInputUnit('million')}
                  className={`px-2.5 py-1 text-[11px] rounded cursor-pointer ${
                    inputUnit === 'million'
                      ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Сая ₮-өөр
                </button>
                <button
                  type="button"
                  onClick={() => setInputUnit('mnt')}
                  className={`px-2.5 py-1 text-[11px] rounded cursor-pointer ${
                    inputUnit === 'mnt'
                      ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Бүтэн ₮-өөр
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 bg-slate-50 dark:bg-slate-800/70 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Тоо ширхэг
                </label>
                <input
                  type="number"
                  min={1}
                  value={draft.quantity}
                  onChange={(e) =>
                    setField('quantity', Math.max(1, parseInt(e.target.value, 10) || 1))
                  }
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Анхны өртөг ({inputUnit === 'million' ? 'сая ₮' : '₮'})
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.001' : '0.01'}
                  value={toDisplayAmount(draft.originalCostMnt)}
                  onChange={(e) => handleAmountChange('originalCostMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 text-right mt-1">
                  {formatExactMntFromMillions(draft.originalCostMnt)}
                </p>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хуримтлагдсан элэгдэл · {depPct}%
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.001' : '0.01'}
                  value={toDisplayAmount(depMnt)}
                  onChange={(e) => handleAmountChange('accumulatedDepMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 text-right mt-1">
                  {formatExactMntFromMillions(depMnt)}
                </p>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Одоогийн өртөг ({formatSmartMntMillions(draft.netBookValueMnt)} сая ₮)
                </label>
                <input
                  type="number"
                  min={0}
                  step={inputUnit === 'million' ? '0.001' : '0.01'}
                  value={toDisplayAmount(draft.netBookValueMnt)}
                  onChange={(e) => handleAmountChange('netBookValueMnt', e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono text-right tabular-nums font-bold text-[#0B2240] dark:text-sky-300 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                />
                <p className="text-[10px] font-mono text-[#C2410C] dark:text-orange-400 text-right mt-1">
                  {formatExactMntFromMillions(draft.netBookValueMnt)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хөрөнгийн төрөл (Хянах инженерийн заалт)
                </label>
                <select
                  value={draft.assetCategoryType || 'Тоног төхөөрөмж'}
                  onChange={(e) =>
                    setField('assetCategoryType', e.target.value as WriteOffAssetCategoryType)
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  {WRITEOFF_CATEGORY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.value}
                    </option>
                  ))}
                </select>
                {categoryInfo && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{categoryInfo.engineerNote}</p>
                )}
              </div>
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Санал (Цаашид шийдвэрлэх хэлбэр)
                </label>
                <select
                  value={draft.disposalMethod || 'Шууд актлах / Устгах'}
                  onChange={(e) =>
                    setField('disposalMethod', e.target.value as WriteOffDisposalMethod)
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                >
                  {methodChoices.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Цех, хэлтсийн дарга
                </label>
                <input
                  type="text"
                  value={draft.departmentLeader || ''}
                  onChange={(e) => setField('departmentLeader', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Эд хариуцагч
                </label>
                <input
                  type="text"
                  value={draft.custodianName || ''}
                  onChange={(e) => setField('custodianName', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хариуцсан инженер
                </label>
                <input
                  type="text"
                  value={draft.engineerName || ''}
                  onChange={(e) => setField('engineerName', e.target.value)}
                  placeholder={
                    draft.assetCategoryType === 'Тавилга, эд хогшил'
                      ? 'Шаардлагагүй'
                      : 'Инженерийн нэр'
                  }
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Technical Reason & Dual Photos */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-[#0B2240] dark:text-slate-100 uppercase tracking-wide border-b border-slate-200 dark:border-slate-800 pb-2">
              3. Техникийн үндэслэл ба Фото зураг
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-7">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Хөрөнгийн шинж чанар, ашиглалтаас хасах шалтгаан
                </label>
                <textarea
                  rows={3}
                  value={draft.reason}
                  onChange={(e) => setField('reason', e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                />
              </div>
              <div className="md:col-span-5 space-y-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Техникийн төлөв (Слайд хураангуй)
                  </label>
                  <input
                    type="text"
                    value={draft.technicalStatus || ''}
                    onChange={(e) => setField('technicalStatus', e.target.value)}
                    placeholder="Ж: 100% элэгдсэн · Засвар авахгүй"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Хавсаргах баримт бичиг (ҮХ-3)
                  </label>
                  <input
                    type="text"
                    value={draft.attachmentsNote || ''}
                    onChange={(e) => setField('attachmentsNote', e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="pt-1">
              <MultiPhotoGalleryUploader
                photos={getNormalizedAssetPhotos(draft)}
                onChange={(nextPhotos) =>
                  setDraft((prev) => withSyncedPhotoFields(prev, nextPhotos))
                }
                showActBadges
                title="Фото зураг (Хэдэн ч зураг нэмэх боломжтой)"
                subtitle="Эхний 2 зураг А4 актлах саналд орно"
                onError={setErrorMsg}
                onBusyChange={setPhotoBusy}
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
          >
            Болих
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => submit(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
              Хадгалаад Акт хэвлэх
            </button>
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => submit(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] dark:bg-indigo-600 hover:bg-[#132F54] dark:hover:bg-indigo-500 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 text-orange-300" />
              Бүртгэж хадгалах
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
