import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  FileSpreadsheet,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AcceptanceActKind,
  AcceptanceActStatus,
  AcceptanceCommissionMember,
  AcceptanceLineItem,
  AssetAcceptanceActItem,
} from '../types/inventory';
import { formatExactMnt } from '../data/defaultReportData';
import { buildLatestCommissionForDepartment } from '../data/defaultAcceptanceActs2026';
import {
  ExtractedContractData,
  extractContractFromFiles,
} from '../services/aiService';
import {
  getNormalizedAssetPhotos,
  withSyncedPhotoFields,
} from '../utils/imageUtils';
import { MultiPhotoGalleryUploader } from './MultiPhotoGalleryUploader';

export const ACCEPTANCE_KIND_OPTIONS: AcceptanceActKind[] = [
  'Үндсэн хөрөнгө',
  'Хөдлөх / Техник',
  'Их засвар / Тоног',
  'Дотоод үйлдвэрлэл',
  'Хаягдал төмөр / Түүхий эд',
];

export const ACCEPTANCE_STATUS_OPTIONS: AcceptanceActStatus[] = [
  'Огноо дутуу / Бэлтгэж буй',
  'Орлогод авсан',
  'Батлагдсан',
];

interface ReceivingRegistrationModalProps {
  mode: 'create' | 'edit';
  initialItem: AssetAcceptanceActItem;
  departmentSuggestions: string[];
  savedDefaultCommission?: AcceptanceCommissionMember[];
  initialContractFiles?: File[];
  onClose: () => void;
  onSaveDefaultCommission?: (members: AcceptanceCommissionMember[]) => void;
  onSave: (
    saved: AssetAcceptanceActItem,
    afterAction: 'stay' | 'bm1' | 'act'
  ) => void;
}

export const ReceivingRegistrationModal: React.FC<ReceivingRegistrationModalProps> = ({
  mode,
  initialItem,
  departmentSuggestions,
  savedDefaultCommission,
  initialContractFiles,
  onClose,
  onSaveDefaultCommission,
  onSave,
}) => {
  const [form, setForm] = useState<AssetAcceptanceActItem>(() => ({
    ...initialItem,
    items: initialItem.items.length
      ? initialItem.items.map((it) => ({ ...it }))
      : [
          {
            id: `li-${Date.now()}`,
            name: '',
            code: '',
            unit: 'ш',
            quantity: 1,
            unitPriceMnt: 0,
            totalPriceMnt: 0,
            receivedQuantity: 1,
            receivedAmountMnt: 0,
            varianceQuantity: 0,
            varianceAmountMnt: 0,
            defectQuantity: 0,
            defectAmountMnt: 0,
          },
        ],
    commissionMembers: initialItem.commissionMembers.map((m) => ({ ...m })),
  }));

  const [photoBusy, setPhotoBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [commissionTouched, setCommissionTouched] = useState<boolean>(mode === 'edit');
  const [commissionSavedHint, setCommissionSavedHint] = useState(false);
  const [extractingContract, setExtractingContract] = useState(false);
  const [contractDragging, setContractDragging] = useState(false);
  const [contractFileNames, setContractFileNames] = useState<string[]>([]);
  const [extractStatus, setExtractStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    note?: string;
    badges?: string[];
  } | null>(null);
  const initialFilesHandledRef = useRef(false);

  const photos = getNormalizedAssetPhotos(form);
  const computedItemsSum = useMemo(
    () =>
      Math.round(
        form.items.reduce((s, r) => s + (Number(r.totalPriceMnt) || 0), 0) * 100
      ) / 100,
    [form.items]
  );

  const totalDelta = useMemo(() => {
    if (!form.declaredTotalMnt) return 0;
    return Math.round((form.declaredTotalMnt - computedItemsSum) * 100) / 100;
  }, [form.declaredTotalMnt, computedItemsSum]);

  const applyVatFactor = (factor: 1.1 | 0.9090909091, vatLabel: string) => {
    setForm((prev) => {
      const round2 = (n: number) => Math.round(n * 100) / 100;
      const nextItems = prev.items.map((row) => {
        const nextUnit = round2((Number(row.unitPriceMnt) || 0) * factor);
        const nextTotal = round2((Number(row.totalPriceMnt) || 0) * factor);
        return {
          ...row,
          unitPriceMnt: nextUnit,
          totalPriceMnt: nextTotal,
          receivedAmountMnt: nextTotal,
        };
      });
      const nextItemsSum = round2(
        nextItems.reduce((s, r) => s + (Number(r.totalPriceMnt) || 0), 0)
      );
      const nextDeclared =
        prev.declaredTotalMnt > 0
          ? round2(prev.declaredTotalMnt * factor)
          : nextItemsSum;
      return {
        ...prev,
        items: nextItems,
        declaredTotalMnt: nextDeclared,
        vatNote: vatLabel,
      };
    });
  };

  const updateLineItem = (
    idx: number,
    patch: Partial<AcceptanceLineItem>,
    recomputeTotal = false
  ) => {
    setForm((prev) => {
      const nextItems = prev.items.map((row, i) => {
        if (i !== idx) return row;
        const merged = { ...row, ...patch };
        if (recomputeTotal) {
          const total =
            Math.round(
              (Number(merged.quantity) || 0) * (Number(merged.unitPriceMnt) || 0) * 100
            ) / 100;
          merged.totalPriceMnt = total;
          merged.receivedQuantity = merged.quantity;
          merged.receivedAmountMnt = total;
        }
        return merged;
      });
      const nextSum =
        Math.round(
          nextItems.reduce((s, r) => s + (Number(r.totalPriceMnt) || 0), 0) * 100
        ) / 100;
      return {
        ...prev,
        items: nextItems,
        declaredTotalMnt: recomputeTotal ? nextSum : prev.declaredTotalMnt,
      };
    });
  };

  const addLineItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: `li-${Date.now()}-${prev.items.length + 1}`,
          name: '',
          code: '',
          unit: 'ш',
          quantity: 1,
          unitPriceMnt: 0,
          totalPriceMnt: 0,
          receivedQuantity: 1,
          receivedAmountMnt: 0,
          varianceQuantity: 0,
          varianceAmountMnt: 0,
          defectQuantity: 0,
          defectAmountMnt: 0,
        },
      ],
    }));
  };

  const removeLineItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const updateMember = (idx: number, patch: Partial<AcceptanceCommissionMember>) => {
    setCommissionTouched(true);
    setForm((prev) => ({
      ...prev,
      commissionMembers: prev.commissionMembers.map((m, i) =>
        i === idx ? { ...m, ...patch } : m
      ),
    }));
  };

  const addMember = () => {
    setCommissionTouched(true);
    setForm((prev) => ({
      ...prev,
      commissionMembers: [
        ...prev.commissionMembers,
        {
          id: `cm-${Date.now()}-${prev.commissionMembers.length + 1}`,
          roleTitle: '',
          name: '',
          section: 'member',
        },
      ],
    }));
  };

  const removeMember = (idx: number) => {
    setCommissionTouched(true);
    setForm((prev) => ({
      ...prev,
      commissionMembers: prev.commissionMembers.filter((_, i) => i !== idx),
    }));
  };

  const applyStandardCommission = () => {
    setCommissionTouched(false);
    setForm((prev) => {
      const nextMembers = buildLatestCommissionForDepartment(prev.department);
      const eng =
        nextMembers.find(
          (m) =>
            m.section !== 'reviewed' &&
            (m.roleTitle.toLowerCase().includes('инженер') ||
              m.roleTitle.toLowerCase().includes('механик')) &&
            m.name.trim()
        )?.name || prev.checkedEngineerName;
      const rec =
        nextMembers.find((m) => m.roleTitle.toLowerCase().includes('нярав'))?.name ||
        prev.receivedByName;
      return {
        ...prev,
        checkedEngineerName: eng,
        receivedByName: rec,
        commissionMembers: nextMembers,
      };
    });
  };

  const applySavedDefaultCommission = () => {
    if (!savedDefaultCommission?.length) return;
    setCommissionTouched(true);
    setForm((prev) => ({
      ...prev,
      commissionMembers: savedDefaultCommission.map((m, idx) => ({
        ...m,
        id: `cm-def-${Date.now()}-${idx}`,
      })),
    }));
  };

  const handleSaveAsDefaultCommission = () => {
    if (!onSaveDefaultCommission) return;
    const clean = form.commissionMembers.filter(
      (m) => m.roleTitle.trim() || m.name.trim()
    );
    if (!clean.length) return;
    onSaveDefaultCommission(clean);
    setCommissionSavedHint(true);
    window.setTimeout(() => setCommissionSavedHint(false), 2600);
  };

  const generateDraftTexts = () => {
    const firstItem = form.items[0]?.name || form.contractTitle || 'үндсэн хөрөнгө';
    const contractText = form.contractNo
      ? `${form.contractDate ? `${form.contractDate}-нд байгуулсан ` : ''}${form.contractNo} тоот гэрээний дагуу `
      : '';
    const supplierText = form.supplierName ? `${form.supplierName}-аас ` : '';
    const deptText = form.department || 'захиалагч нэгжийн';
    const locText = form.receiveLocation || form.department || 'үйлдвэрийн талбай';
    const costText =
      form.declaredTotalMnt > 0
        ? `${formatExactMnt(form.declaredTotalMnt)} өртөг бүхий `
        : '';

    const purpose = `“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн ${deptText} захиалгаар ${supplierText}${contractText}нийлүүлэгдсэн “${firstItem}”-г хүлээн авах комисс бүрэлдэж ажиллав.`;
    const conclusion = `“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн ${locText}-д ${form.arrivedDate || 'нийлүүлэгдсэн'} ${costText}хөрөнгө, тоног төхөөрөмж нь бүрэн бүтэн, техникийн тодорхойлолтын шаардлагыг хангаж байгаа тул ${form.capitalizeDate || '2026 оны ... дугаар сарын ...-ны өдөр'} үндсэн хөрөнгийн орлогод авахыг шийдвэрлэв.`;

    setForm((prev) => ({
      ...prev,
      purposeSummary: purpose,
      conclusionText: conclusion,
      commissionDecisionBm1:
        prev.commissionDecisionBm1 ||
        `Бүрэн бүтэн, техникийн шаардлага хангасан тул ${prev.capitalizeDate || '...'} орлогод авна.`,
    }));
  };

  const applyExtractedContract = useCallback(
    (ext: ExtractedContractData) => {
      setForm((prev) => {
        const nextDept = ext.department?.trim() || prev.department;
        const nextKind = ACCEPTANCE_KIND_OPTIONS.includes(
          ext.kind as AcceptanceActKind
        )
          ? (ext.kind as AcceptanceActKind)
          : prev.kind;

        const mappedItems: AcceptanceLineItem[] = (ext.items || [])
          .filter((it) => it.name && it.name.trim().length > 0)
          .map((it, idx) => {
            const qty = Number(it.quantity) > 0 ? Number(it.quantity) : 1;
            let unitPrice = Number(it.unitPriceMnt) || 0;
            let totalPrice = Number(it.totalPriceMnt) || 0;
            if (totalPrice <= 0 && unitPrice > 0) {
              totalPrice = Math.round(qty * unitPrice * 100) / 100;
            } else if (unitPrice <= 0 && totalPrice > 0 && qty > 0) {
              unitPrice = Math.round((totalPrice / qty) * 100) / 100;
            }
            return {
              id: `li-ext-${Date.now()}-${idx + 1}`,
              name: it.name.trim(),
              code: it.code?.trim() || '',
              unit: it.unit?.trim() || 'ш',
              quantity: qty,
              unitPriceMnt: unitPrice,
              totalPriceMnt: totalPrice,
              receivedQuantity: qty,
              receivedAmountMnt: totalPrice,
              varianceQuantity: 0,
              varianceAmountMnt: 0,
              defectQuantity: 0,
              defectAmountMnt: 0,
            };
          });

        const itemsSum =
          Math.round(
            mappedItems.reduce((s, r) => s + (Number(r.totalPriceMnt) || 0), 0) *
              100
          ) / 100;

        const nextItems = mappedItems.length > 0 ? mappedItems : prev.items;
        const nextTotal =
          Number(ext.declaredTotalMnt) > 0
            ? Number(ext.declaredTotalMnt)
            : itemsSum > 0
            ? itemsSum
            : prev.declaredTotalMnt;

        const nextSupplier = ext.supplierName?.trim() || prev.supplierName;
        const nextCarrier =
          ext.carrierOrg?.trim() || ext.supplierName?.trim() || prev.carrierOrg;
        const nextContractNo = ext.contractNo?.trim() || prev.contractNo;
        const nextContractDate = ext.contractDate?.trim() || prev.contractDate;
        const nextTitle =
          ext.contractTitle?.trim() ||
          mappedItems[0]?.name ||
          prev.contractTitle;
        const nextArrived = ext.arrivedDate?.trim() || prev.arrivedDate;
        const nextLoc = ext.receiveLocation?.trim() || prev.receiveLocation;

        let nextMembers = prev.commissionMembers;
        let nextCheckedEng = prev.checkedEngineerName;
        let nextReceivedBy = prev.receivedByName;
        if (!commissionTouched && nextDept) {
          nextMembers = buildLatestCommissionForDepartment(nextDept);
          nextCheckedEng =
            nextMembers.find(
              (m) =>
                m.section !== 'reviewed' &&
                (m.roleTitle.toLowerCase().includes('инженер') ||
                  m.roleTitle.toLowerCase().includes('механик')) &&
                m.name.trim()
            )?.name || prev.checkedEngineerName;
          nextReceivedBy =
            nextMembers.find((m) =>
              m.roleTitle.toLowerCase().includes('нярав')
            )?.name || prev.receivedByName;
        }

        const firstName = nextItems[0]?.name || nextTitle || 'үндсэн хөрөнгө';
        const contractPart = nextContractNo
          ? `${nextContractDate ? `${nextContractDate}-нд байгуулсан ` : ''}${nextContractNo} тоот гэрээний дагуу `
          : '';
        const supplierPart = nextSupplier ? `${nextSupplier}-аас ` : '';
        const autoPurpose =
          ext.purposeSummary?.trim() ||
          `“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн ${nextDept || 'захиалагч нэгжийн'} захиалгаар ${supplierPart}${contractPart}нийлүүлэгдсэн “${firstName}”-г хүлээн авах комисс бүрэлдэж ажиллав.`;
        const costPart =
          nextTotal > 0 ? `${formatExactMnt(nextTotal)} өртөг бүхий ` : '';
        const autoConclusion =
          mode === 'create' || !prev.conclusionText.trim()
            ? `“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн ${nextLoc || nextDept || 'үйлдвэрийн талбай'}-д ${nextArrived || 'нийлүүлэгдсэн'} ${costPart}хөрөнгө, тоног төхөөрөмж нь бүрэн бүтэн, техникийн тодорхойлолтын шаардлагыг хангаж байгаа тул ${prev.capitalizeDate || '2026 оны ... дугаар сарын ...-ны өдөр'} үндсэн хөрөнгийн орлогод авахыг шийдвэрлэв.`
            : prev.conclusionText;

        return {
          ...prev,
          kind: nextKind,
          department: nextDept,
          receiveLocation: nextLoc,
          supplierName: nextSupplier,
          carrierOrg: nextCarrier,
          contractNo: nextContractNo,
          contractDate: nextContractDate,
          fiscalYear: ext.fiscalYear?.trim() || prev.fiscalYear,
          contractTitle: nextTitle,
          vatNote: ext.vatNote?.trim() || prev.vatNote,
          arrivedDate: nextArrived,
          declaredTotalMnt: nextTotal,
          items: nextItems,
          purposeSummary:
            mode === 'create' || !prev.purposeSummary.trim()
              ? autoPurpose
              : prev.purposeSummary,
          conclusionText: autoConclusion,
          commissionMembers: nextMembers,
          checkedEngineerName: nextCheckedEng,
          receivedByName: nextReceivedBy,
        };
      });

      const badges: string[] = [];
      if (ext.contractNo) badges.push(`Гэрээ: ${ext.contractNo}`);
      if (ext.supplierName) badges.push(`Нийлүүлэгч: ${ext.supplierName}`);
      if (ext.contractDate) badges.push(`Огноо: ${ext.contractDate}`);
      if (Number(ext.declaredTotalMnt) > 0) {
        badges.push(`Дүн: ${formatExactMnt(Number(ext.declaredTotalMnt))}`);
      }
      if (ext.items?.length) {
        badges.push(`${ext.items.length} мөр хөрөнгө`);
      }

      setExtractStatus({
        type: 'success',
        text: 'Гэрээний мэдээллийг амжилттай татаж, маягтын талбаруудад бөглөлөө. Доорх утгуудыг шалгаад хадгална уу.',
        note: ext.confidenceNote,
        badges,
      });
    },
    [commissionTouched, mode]
  );

  const handleContractFiles = useCallback(
    async (fileList: FileList | File[] | null | undefined) => {
      if (!fileList || fileList.length === 0 || extractingContract) return;
      const files = Array.from(fileList).slice(0, 5);
      setContractFileNames(files.map((f) => f.name));
      setExtractStatus(null);
      setErrorMsg(null);
      setExtractingContract(true);
      try {
        const res = await extractContractFromFiles({
          files,
          departmentSuggestions,
        });
        applyExtractedContract(res.extracted);
      } catch (err) {
        setExtractStatus({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Гэрээний файлаас мэдээлэл татахад алдаа гарлаа.',
        });
      } finally {
        setExtractingContract(false);
      }
    },
    [applyExtractedContract, departmentSuggestions, extractingContract]
  );

  useEffect(() => {
    if (
      initialContractFiles &&
      initialContractFiles.length > 0 &&
      !initialFilesHandledRef.current
    ) {
      initialFilesHandledRef.current = true;
      void handleContractFiles(initialContractFiles);
    }
  }, [initialContractFiles, handleContractFiles]);

  const handleSubmit = (afterAction: 'stay' | 'bm1' | 'act') => {
    if (!form.actNo.trim()) {
      setErrorMsg('Актын дугаарыг (АКТ №) заавал оруулна уу.');
      return;
    }
    const cleanItems = form.items.filter((it) => it.name.trim().length > 0);
    if (cleanItems.length === 0) {
      setErrorMsg('Хүлээн авч буй дор хаяж 1 хөрөнгө / тоног төхөөрөмжийн нэр оруулна уу.');
      return;
    }
    setErrorMsg(null);
    const syncedTotal =
      form.declaredTotalMnt > 0 ? form.declaredTotalMnt : computedItemsSum;
    onSave(
      {
        ...form,
        actNo: form.actNo.trim(),
        items: cleanItems,
        declaredTotalMnt: syncedTotal,
        contractTitle: form.contractTitle.trim() || cleanItems[0].name,
      },
      afterAction
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B1736] dark:text-slate-100">
              {mode === 'create'
                ? 'Шинэ хөрөнгө хүлээн авах АКТ & БМ-1 бэлтгэх'
                : `АКТ №${form.actNo} мэдээлэл засах, гүйцээх`}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Энд бөглөсөн өгөгдөл НХМаягт БМ-1 болон Комиссын АКТ хэвлэх загварт шууд орно.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Хаах"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5 text-xs">
          {/* Smart Contract PDF / Cover Photo Extractor */}
          <section
            onDragOver={(e) => {
              e.preventDefault();
              setContractDragging(true);
            }}
            onDragLeave={() => setContractDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setContractDragging(false);
              void handleContractFiles(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-3.5 sm:p-4 transition-colors ${
              contractDragging
                ? 'border-[#C2410C] bg-orange-50/70 dark:bg-orange-950/30'
                : 'border-indigo-200 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/70 via-white to-orange-50/50 dark:from-indigo-950/35 dark:via-slate-900 dark:to-orange-950/20'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#0B1736] dark:bg-indigo-600 text-orange-300 flex items-center justify-center shrink-0">
                  {extractingContract ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0B1736] dark:text-slate-100">
                    Гэрээний нүүрний зураг / PDF-ээс шууд татах
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    Гэрээний PDF эсвэл нүүр хуудасны зураг оруулахад дугаар, огноо, нийлүүлэгч, үнийн дүн болон хөрөнгийн мөрүүдийг автоматаар бөглөнө.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-xl cursor-pointer shadow-xs">
                  <FileUp className="w-3.5 h-3.5 shrink-0" />
                  <span>{extractingContract ? 'Уншиж байна...' : 'PDF / Зураг оруулах'}</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    multiple
                    disabled={extractingContract}
                    onChange={(e) => {
                      void handleContractFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>

                <label className="min-h-[38px] sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer">
                  <Camera className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
                  <span>Зураг дарах</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={extractingContract}
                    onChange={(e) => {
                      void handleContractFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {contractFileNames.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {contractFileNames.map((fname, idx) => (
                  <span
                    key={`${fname}-${idx}`}
                    className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    <FileText className="w-3 h-3 text-[#C2410C]" />
                    <span className="truncate max-w-[200px]">{fname}</span>
                  </span>
                ))}
                {extractingContract && (
                  <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    Гэрээний мэдээлэл татаж байна...
                  </span>
                )}
              </div>
            )}

            {extractStatus && (
              <div
                className={`mt-2.5 rounded-xl px-3 py-2 text-[11px] space-y-1.5 ${
                  extractStatus.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                }`}
              >
                <p className="font-semibold">{extractStatus.text}</p>
                {extractStatus.badges && extractStatus.badges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {extractStatus.badges.map((b, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900/60 border border-emerald-200/80 dark:border-emerald-800 font-medium text-[10.5px]"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
                {extractStatus.note && (
                  <p className="text-[10.5px] opacity-90">{extractStatus.note}</p>
                )}
              </div>
            )}
          </section>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* 1. Core Metadata */}
          <section className="space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Актын үндсэн бүртгэл
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  АКТ № *
                </label>
                <input
                  type="text"
                  value={form.actNo}
                  onChange={(e) => setForm({ ...form, actNo: e.target.value })}
                  placeholder="050"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Актын огноо
                </label>
                <input
                  type="text"
                  value={form.actDate}
                  onChange={(e) => setForm({ ...form, actDate: e.target.value })}
                  placeholder="2026 оны ...-р сарын ...-ны өдөр"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Төлөв
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as AcceptanceActStatus })
                  }
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100 font-semibold"
                >
                  {ACCEPTANCE_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгийн төрөл
                </label>
                <select
                  value={form.kind}
                  onChange={(e) =>
                    setForm({ ...form, kind: e.target.value as AcceptanceActKind })
                  }
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                >
                  {ACCEPTANCE_KIND_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Захиалагч цех / алба
                </label>
                <input
                  type="text"
                  list="acc-dept-suggestions"
                  value={form.department}
                  onChange={(e) => {
                    const nextDept = e.target.value;
                    if (mode === 'create' && !commissionTouched) {
                      const nextMembers = buildLatestCommissionForDepartment(nextDept);
                      const eng =
                        nextMembers.find(
                          (m) =>
                            m.section !== 'reviewed' &&
                            (m.roleTitle.toLowerCase().includes('инженер') ||
                              m.roleTitle.toLowerCase().includes('механик')) &&
                            m.name.trim()
                        )?.name || form.checkedEngineerName;
                      const rec =
                        nextMembers.find((m) => m.roleTitle.toLowerCase().includes('нярав'))
                          ?.name || form.receivedByName;
                      setForm({
                        ...form,
                        department: nextDept,
                        commissionMembers: nextMembers,
                        checkedEngineerName: eng,
                        receivedByName: rec,
                      });
                    } else {
                      setForm({ ...form, department: nextDept });
                    }
                  }}
                  placeholder="Жишээ: Засвар үйлчилгээний алба (ЗҮА)"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
                <datalist id="acc-dept-suggestions">
                  {departmentSuggestions.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хүлээн авсан цэг / байршил
                </label>
                <input
                  type="text"
                  value={form.receiveLocation}
                  onChange={(e) =>
                    setForm({ ...form, receiveLocation: e.target.value })
                  }
                  placeholder="Хангамжийн төв агуулах"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
            </div>
          </section>

          {/* 2. Supplier & Contract */}
          <section className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              2. Нийлүүлэгч, тээвэрлэлт ба гэрээ
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Нийлүүлэгч байгууллага
                </label>
                <input
                  type="text"
                  value={form.supplierName}
                  onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                  placeholder="“...” ХХК"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Тээвэрлэгч байгууллага (БМ-1)
                </label>
                <input
                  type="text"
                  value={form.carrierOrg || ''}
                  onChange={(e) => setForm({ ...form, carrierOrg: e.target.value })}
                  placeholder="Байхгүй бол нийлүүлэгчийн нэр"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Тээвэрлэгч / Жолооч
                </label>
                <input
                  type="text"
                  value={form.carrierName || ''}
                  onChange={(e) => setForm({ ...form, carrierName: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Гэрээ / Тушаалын дугаар
                </label>
                <input
                  type="text"
                  value={form.contractNo}
                  onChange={(e) => setForm({ ...form, contractNo: e.target.value })}
                  placeholder="DMP-2026-03-... / ДААТҮТӨХК/..."
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Гэрээний огноо
                </label>
                <input
                  type="text"
                  value={form.contractDate}
                  onChange={(e) => setForm({ ...form, contractDate: e.target.value })}
                  placeholder="2026 оны ... сарын ..."
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Он
                </label>
                <input
                  type="text"
                  value={form.fiscalYear}
                  onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[#0B1736] dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Ирсэн / нийлүүлэгдсэн огноо
                </label>
                <input
                  type="text"
                  value={form.arrivedDate}
                  onChange={(e) => setForm({ ...form, arrivedDate: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Орлогод авах огноо
                </label>
                <input
                  type="text"
                  value={form.capitalizeDate}
                  onChange={(e) => setForm({ ...form, capitalizeDate: e.target.value })}
                  placeholder="2026 оны ... дугаар сарын ...-ны өдөр"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
            </div>
          </section>

          {/* 3. Dynamic Line Items */}
          <section className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3. Хүлээн авч буй хөрөнгө, бараа материал ({form.items.length} мөр)
              </h3>
              <button
                type="button"
                onClick={addLineItem}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Мөр нэмэх</span>
              </button>
            </div>

            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Мөр #{idx + 1}
                    </span>
                    {form.items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLineItem(idx)}
                        className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 p-1 cursor-pointer"
                        title="Мөр устгах"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-5">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Хөрөнгө / тоног төхөөрөмжийн нэр *
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateLineItem(idx, { name: e.target.value })}
                        placeholder="Ж: Хийн компрессор..."
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Код (БМ-1)
                      </label>
                      <input
                        type="text"
                        value={item.code || ''}
                        onChange={(e) => updateLineItem(idx, { code: e.target.value })}
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Нэгж
                      </label>
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => updateLineItem(idx, { unit: e.target.value })}
                        className="w-full min-h-[36px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Тоо хэмжээ
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            { quantity: Number(e.target.value) || 0 },
                            true
                          )
                        }
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Нэгж үнэ (₮)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.unitPriceMnt}
                        onChange={(e) =>
                          updateLineItem(
                            idx,
                            { unitPriceMnt: Number(e.target.value) || 0 },
                            true
                          )
                        }
                        className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Нийт дүн (₮)
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.totalPriceMnt}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            totalPriceMnt: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Хүлээн авсан тоо
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.receivedQuantity ?? item.quantity}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            receivedQuantity: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Илүү/дутуу тоо
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.varianceQuantity ?? 0}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            varianceQuantity: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">
                        Гологдол, гэмтэл тоо
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={item.defectQuantity ?? 0}
                        onChange={(e) =>
                          updateLineItem(idx, {
                            defectQuantity: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[#0B1736] dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    НӨАТ / Тусгай тайлбар
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyVatFactor(1.1, '10% НӨАТ багтсан')}
                      className="px-2 py-0.5 text-[10.5px] font-semibold text-[#0B1736] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                    >
                      +10% НӨАТ
                    </button>
                    <button
                      type="button"
                      onClick={() => applyVatFactor(0.9090909091, 'НӨАТ-гүй цэвэр дүн')}
                      className="px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                    >
                      / 1.1 цэвэр
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={form.vatNote || ''}
                  onChange={(e) => setForm({ ...form, vatNote: e.target.value })}
                  placeholder="Жишээ: 10% НӨАТ багтсан"
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Актад тусгах нийт дүн (₮)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, declaredTotalMnt: computedItemsSum })
                    }
                    className="text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                  >
                    Мөрөөс бодох ({formatExactMnt(computedItemsSum)})
                  </button>
                </div>
                <input
                  type="number"
                  step="any"
                  value={form.declaredTotalMnt}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      declaredTotalMnt: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-[#0B1736] dark:text-slate-100"
                />
              </div>
            </div>

            {Math.abs(totalDelta) >= 1 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
                <span>
                  Анхаар: Мөрүүдийн нийлбэр ({formatExactMnt(computedItemsSum)} ₮) ба актын нийт дүн ({formatExactMnt(form.declaredTotalMnt)} ₮) хооронд{' '}
                  <strong className="font-mono">{formatExactMnt(Math.abs(totalDelta))} ₮</strong> зөрүүтэй байна.
                </span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, declaredTotalMnt: computedItemsSum })}
                  className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-100 cursor-pointer"
                >
                  Мөрийн нийлбэртэй тэнцүүлэх
                </button>
              </div>
            )}
          </section>

          {/* 4. Act Narratives & Approvers */}
          <section className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                4. Актын эх бичвэр ба Баталгаажуулалт
              </h3>
              <button
                type="button"
                onClick={generateDraftTexts}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 rounded-lg cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Мэдээллээс эх бэлтгэх</span>
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Актын эхлэл / Зориулалт
              </label>
              <textarea
                rows={2}
                value={form.purposeSummary}
                onChange={(e) =>
                  setForm({ ...form, purposeSummary: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Комиссын дүгнэлт / Орлогод авах шийдвэр
              </label>
              <textarea
                rows={2}
                value={form.conclusionText}
                onChange={(e) =>
                  setForm({ ...form, conclusionText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                НХМаягт БМ-1 комиссын шийдвэр (доод мөр)
              </label>
              <input
                type="text"
                value={form.commissionDecisionBm1 || ''}
                onChange={(e) =>
                  setForm({ ...form, commissionDecisionBm1: e.target.value })
                }
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0B1736] dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 space-y-2">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Танилцсан:
                </p>
                <input
                  type="text"
                  value={form.reviewedByEngineerTitle}
                  onChange={(e) =>
                    setForm({ ...form, reviewedByEngineerTitle: e.target.value })
                  }
                  placeholder="Албан тушаал"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={form.reviewedByEngineerName}
                  onChange={(e) =>
                    setForm({ ...form, reviewedByEngineerName: e.target.value })
                  }
                  placeholder="Нэр (Ж: Г.Хишигбаяр)"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 space-y-2">
                <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  Батлав:
                </p>
                <input
                  type="text"
                  value={form.approvedByTitle}
                  onChange={(e) =>
                    setForm({ ...form, approvedByTitle: e.target.value })
                  }
                  placeholder="Албан тушаал"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  value={form.approvedByName}
                  onChange={(e) =>
                    setForm({ ...form, approvedByName: e.target.value })
                  }
                  placeholder="Нэр (Ж: Х.Батболд / Т.Ариунчимэг)"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Шалгасан инженер (БМ-1 гарын үсэг)
                </label>
                <input
                  type="text"
                  value={form.checkedEngineerName || ''}
                  onChange={(e) =>
                    setForm({ ...form, checkedEngineerName: e.target.value })
                  }
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хүлээн авсан нярав / ажилтан (БМ-1 гарын үсэг)
                </label>
                <input
                  type="text"
                  value={form.receivedByName || ''}
                  onChange={(e) =>
                    setForm({ ...form, receivedByName: e.target.value })
                  }
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          </section>

          {/* 5. Commission Members */}
          <section className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                5. Сэлбэг, бараа материал хүлээн авах комиссын гишүүд ({form.commissionMembers.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {onSaveDefaultCommission && (
                  <button
                    type="button"
                    onClick={handleSaveAsDefaultCommission}
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/70 rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{commissionSavedHint ? 'Үндсэн загвар хадгалагдлаа' : 'Үндсэн загвар болгох'}</span>
                  </button>
                )}
                {savedDefaultCommission && savedDefaultCommission.length > 0 && (
                  <button
                    type="button"
                    onClick={applySavedDefaultCommission}
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0B1736] dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Хадгалсан загвар</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={applyStandardCommission}
                  className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Сүүлийн актын комисс (№042–049)</span>
                </button>
                <button
                  type="button"
                  onClick={addMember}
                  className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Гишүүн нэмэх</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              {form.commissionMembers.map((member, idx) => (
                <div key={member.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={member.roleTitle}
                    onChange={(e) =>
                      updateMember(idx, { roleTitle: e.target.value })
                    }
                    placeholder="Албан тушаал"
                    className="col-span-5 min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    value={member.name}
                    onChange={(e) => updateMember(idx, { name: e.target.value })}
                    placeholder="Овог.Нэр"
                    className="col-span-4 min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium"
                  />
                  <select
                    value={member.section || 'member'}
                    onChange={(e) =>
                      updateMember(idx, {
                        section: e.target.value as 'reviewed' | 'member',
                      })
                    }
                    className="col-span-2 min-h-[34px] px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
                  >
                    <option value="member">Гишүүн</option>
                    <option value="reviewed">Хянасан</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeMember(idx)}
                    className="col-span-1 flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 6. Photo Upload */}
          <section className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <MultiPhotoGalleryUploader
              photos={photos}
              onChange={(nextPhotos) =>
                setForm((prev) => withSyncedPhotoFields(prev, nextPhotos))
              }
              title="Хүлээн авсан хөрөнгийн фото зураг"
              subtitle="Хөрөнгө, эд анги, паспортын зургийг олноор нь хавсаргах боломжтой"
              showActBadges
              onError={(msg) => setErrorMsg(msg)}
              onBusyChange={setPhotoBusy}
            />
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            Болих
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={photoBusy || extractingContract}
              onClick={() => handleSubmit('stay')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 rounded-xl cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Хадгалах</span>
            </button>

            <button
              type="button"
              disabled={photoBusy || extractingContract}
              onClick={() => handleSubmit('bm1')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 rounded-xl cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Хадгалах &amp; БМ-1</span>
            </button>

            <button
              type="button"
              disabled={photoBusy || extractingContract}
              onClick={() => handleSubmit('act')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-60 rounded-xl shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-orange-300" />
              <span>Хадгалах &amp; АКТ харах</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
