import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  FileSpreadsheet,
  FileText,
  FileUp,
  PackageCheck,
  Pencil,
  Plus,
  Printer,
  Scale,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AcceptanceActKind,
  AssetAcceptanceActItem,
  InventoryReportData,
} from '../types/inventory';
import { formatExactMnt, formatInteger, formatQty } from '../data/defaultReportData';
import { exportReceivingActsExcel } from '../utils/exportExcel';
import { getNormalizedAssetPhotos } from '../utils/imageUtils';
import { buildLatestCommissionForDepartment } from '../data/defaultAcceptanceActs2026';
import {
  AcceptanceActPrintView,
  Bm1FormPrintView,
} from './ReceivingPrintTemplates';
import {
  ACCEPTANCE_KIND_OPTIONS,
  ReceivingRegistrationModal,
} from './ReceivingRegistrationModal';

export type ReceivingSubTab = 'registry' | 'bm1' | 'act';

interface ReceivingWorkspaceProps {
  data: InventoryReportData;
  subTab: ReceivingSubTab;
  onSubTabChange: (tab: ReceivingSubTab) => void;
  onChange: (next: InventoryReportData) => void;
}

export const ReceivingWorkspace: React.FC<ReceivingWorkspaceProps> = ({
  data,
  subTab,
  onSubTabChange,
  onChange,
}) => {
  const acts = useMemo(() => data.acceptanceActs || [], [data.acceptanceActs]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [kindFilter, setKindFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [selectedPrintActId, setSelectedPrintActId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    item: AssetAcceptanceActItem;
    contractFiles?: File[];
  } | null>(null);

  const departmentSuggestions = useMemo(
    () =>
      Array.from(
        new Set([
          ...data.departments.map((d) => d.name),
          ...acts.map((a) => a.department).filter(Boolean),
        ])
      ),
    [data.departments, acts]
  );

  const nextActNo = useMemo(() => {
    const nums = acts
      .map((a) => {
        const m = a.actNo.match(/\d+/);
        return m ? parseInt(m[0], 10) : 0;
      })
      .filter((n) => Number.isFinite(n));
    const maxNum = nums.length ? Math.max(...nums) : 0;
    return String(maxNum + 1).padStart(3, '0');
  }, [acts]);

  const makeBlankAct = (): AssetAcceptanceActItem => {
    const defaultDept = data.departments[0]?.name || 'Засвар үйлчилгээний алба (ЗҮА)';
    const customDefault = data.defaultReceivingCommission;
    const members =
      customDefault && customDefault.length > 0
        ? customDefault.map((m, idx) => ({
            ...m,
            id: `cm-new-${Date.now()}-${idx}`,
          }))
        : buildLatestCommissionForDepartment(defaultDept, `cm-new-${Date.now()}`);
    const defaultEng =
      members.find(
        (m) =>
          m.section !== 'reviewed' &&
          (m.roleTitle.toLowerCase().includes('инженер') ||
            m.roleTitle.toLowerCase().includes('механик')) &&
          m.name.trim()
      )?.name || '';
    return {
      id: `acc-${Date.now()}`,
      actNo: nextActNo,
      actDate: '2026 оны ...-р сарын ...-ны өдөр',
      fiscalYear: data.meta.fiscalYear || '2026',
      kind: 'Үндсэн хөрөнгө',
      department: defaultDept,
      receiveLocation: 'Хангамжийн төв агуулах',
      supplierName: '',
      carrierOrg: '',
      carrierName: '',
      contractNo: '',
      contractDate: '',
      contractTitle: '',
      purposeSummary: '',
      arrivedDate: '2026 оны ... дугаар сарын ...-ны өдөр',
      capitalizeDate: '2026 оны ... дугаар сарын ...-ны өдөр',
      conclusionText: '',
      commissionDecisionBm1: 'Бүрэн бүтэн, техникийн шаардлага хангасан тул орлогод авна.',
      vatNote: '',
      declaredTotalMnt: 0,
      items: [
        {
          id: `li-${Date.now()}-1`,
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
      reviewedByEngineerTitle: 'Ерөнхий инженер, ҮТГазрын дарга',
      reviewedByEngineerName: 'Г.Хишигбаяр',
      approvedByTitle: 'СУГ-ын дарга',
      approvedByName: 'Х.Батболд',
      checkedEngineerName: defaultEng,
      receivedByName: 'Г.Амартүвшин',
      commissionMembers: members,
      status: 'Огноо дутуу / Бэлтгэж буй',
    };
  };

  const openCreateModal = () => {
    setModalState({
      isOpen: true,
      mode: 'create',
      item: makeBlankAct(),
    });
  };

  const openCreateWithContractFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setModalState({
      isOpen: true,
      mode: 'create',
      item: makeBlankAct(),
      contractFiles: Array.from(fileList).slice(0, 5),
    });
  };

  const openEditModal = (act: AssetAcceptanceActItem) => {
    setModalState({
      isOpen: true,
      mode: 'edit',
      item: { ...act },
    });
  };

  const duplicateAct = (source: AssetAcceptanceActItem) => {
    const cloned: AssetAcceptanceActItem = {
      ...source,
      id: `acc-${Date.now()}`,
      actNo: nextActNo,
      actDate: '2026 оны ...-р сарын ...-ны өдөр',
      capitalizeDate: '2026 оны ... дугаар сарын ...-ны өдөр',
      status: 'Огноо дутуу / Бэлтгэж буй',
      items: source.items.map((it, idx) => ({
        ...it,
        id: `li-dup-${Date.now()}-${idx}`,
      })),
      commissionMembers: source.commissionMembers.map((m, idx) => ({
        ...m,
        id: `cm-dup-${Date.now()}-${idx}`,
      })),
    };
    setModalState({
      isOpen: true,
      mode: 'create',
      item: cloned,
    });
  };

  const handleSaveModal = (
    saved: AssetAcceptanceActItem,
    afterAction: 'stay' | 'bm1' | 'act'
  ) => {
    if (!modalState) return;
    if (modalState.mode === 'create') {
      onChange({ ...data, acceptanceActs: [saved, ...acts] });
    } else {
      onChange({
        ...data,
        acceptanceActs: acts.map((a) => (a.id === saved.id ? saved : a)),
      });
    }
    setModalState(null);
    if (afterAction === 'bm1') {
      setSelectedPrintActId(saved.id);
      onSubTabChange('bm1');
    } else if (afterAction === 'act') {
      setSelectedPrintActId(saved.id);
      onSubTabChange('act');
    }
  };

  const deleteAct = (id: string) => {
    onChange({
      ...data,
      acceptanceActs: acts.filter((a) => a.id !== id),
    });
    setConfirmDeleteId(null);
  };

  const openPrintForAct = (id: string, tab: 'bm1' | 'act') => {
    setSelectedPrintActId(id);
    onSubTabChange(tab);
  };

  const handleApplyLatestCommission = (targetAct: AssetAcceptanceActItem) => {
    const nextMembers = buildLatestCommissionForDepartment(
      targetAct.department,
      `cm-up-${targetAct.id}`
    );
    const eng =
      nextMembers.find(
        (m) =>
          m.section !== 'reviewed' &&
          (m.roleTitle.toLowerCase().includes('инженер') ||
            m.roleTitle.toLowerCase().includes('механик')) &&
          m.name.trim()
      )?.name || targetAct.checkedEngineerName;
    const rec =
      nextMembers.find((m) => m.roleTitle.toLowerCase().includes('нярав'))?.name ||
      targetAct.receivedByName;
    onChange({
      ...data,
      acceptanceActs: acts.map((a) =>
        a.id === targetAct.id
          ? {
              ...a,
              commissionMembers: nextMembers,
              checkedEngineerName: eng,
              receivedByName: rec,
            }
          : a
      ),
    });
  };

  // Summary metrics
  const stats = useMemo(() => {
    const totalCount = acts.length;
    const totalLineItems = acts.reduce((s, a) => s + a.items.length, 0);
    const totalMnt = acts.reduce((s, a) => s + (Number(a.declaredTotalMnt) || 0), 0);
    const completedCount = acts.filter(
      (a) => a.status === 'Орлогод авсан' || a.status === 'Батлагдсан'
    ).length;
    const draftCount = acts.filter(
      (a) => a.status === 'Огноо дутуу / Бэлтгэж буй'
    ).length;
    const scrapTon = acts
      .filter((a) => a.kind === 'Хаягдал төмөр / Түүхий эд')
      .reduce(
        (s, a) =>
          s +
          a.items.reduce(
            (isum, it) => isum + (it.unit.includes('тн') ? Number(it.quantity) || 0 : 0),
            0
          ),
        0
      );
    return {
      totalCount,
      totalLineItems,
      totalMnt,
      completedCount,
      draftCount,
      scrapTon,
    };
  }, [acts]);

  const filteredActs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return acts.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (yearFilter !== 'ALL' && a.fiscalYear !== yearFilter) return false;
      if (kindFilter !== 'ALL' && a.kind !== (kindFilter as AcceptanceActKind)) {
        return false;
      }
      if (deptFilter !== 'ALL' && a.department !== deptFilter) return false;
      if (!q) return true;
      const itemText = a.items.map((it) => it.name.toLowerCase()).join(' ');
      return (
        a.actNo.toLowerCase().includes(q) ||
        a.supplierName.toLowerCase().includes(q) ||
        a.contractNo.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.receiveLocation.toLowerCase().includes(q) ||
        itemText.includes(q)
      );
    });
  }, [acts, searchQuery, statusFilter, yearFilter, kindFilter, deptFilter]);

  return (
    <>
      {subTab === 'bm1' ? (
        <Bm1FormPrintView
          data={data}
          initialSelectedId={selectedPrintActId}
          onEditAct={openEditModal}
          onCreateNewAct={openCreateModal}
        />
      ) : subTab === 'act' ? (
        <AcceptanceActPrintView
          data={data}
          initialSelectedId={selectedPrintActId}
          onEditAct={openEditModal}
          onCreateNewAct={openCreateModal}
          onApplyLatestCommission={handleApplyLatestCommission}
        />
      ) : (
        <div className="max-w-[1440px] mx-auto w-full px-2.5 sm:px-5 lg:px-2 py-4 lg:py-6 space-y-4 sm:space-y-5">
          {/* Top 4 Bento KPI Cards */}
          <section className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <PackageCheck className="w-4 h-4" />
                </span>
                <span className="truncate">Нийт хүлээн авсан акт</span>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums">
                  {formatInteger(stats.totalCount)} акт
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {formatInteger(stats.totalLineItems)} нэр төрлийн хөрөнгө · 2025–2026
                </div>
              </div>
            </button>

            <div className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                <span className="truncate">Актаар орсон нийт дүн</span>
              </div>
              <div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums truncate">
                  {(stats.totalMnt / 1_000_000_000).toFixed(2)}{' '}
                  <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                    тэрбум ₮
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                  {formatExactMnt(stats.totalMnt)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'Огноо дутуу / Бэлтгэж буй'
                    ? 'Орлогод авсан'
                    : 'Огноо дутуу / Бэлтгэж буй'
                )
              }
              className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </span>
                <span className="truncate">Огноо дутуу · Орлогод авсан</span>
              </div>
              <div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums">
                  {formatInteger(stats.draftCount)}{' '}
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    бэлтгэж буй
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5 tabular-nums">
                  {formatInteger(stats.completedCount)} акт орлогод авсан
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setKindFilter((prev) =>
                  prev === 'Хаягдал төмөр / Түүхий эд'
                    ? 'ALL'
                    : 'Хаягдал төмөр / Түүхий эд'
                )
              }
              className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-left flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </span>
                <span className="truncate">Хаягдал төмөр / Цап (жин)</span>
              </div>
              <div>
                <div className="text-lg sm:text-2xl font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums">
                  {formatQty(stats.scrapTon)}{' '}
                  <span className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                    тн
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  Багц №2, №3, №5 &amp; устгалын цап
                </div>
              </div>
            </button>
          </section>

          {/* Search, Filters & Create Toolbar */}
          <section className="v35-card rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0B1736] dark:text-slate-100 tracking-tight">
                  Үндсэн хөрөнгө хүлээн авалтын бүртгэл (АКТ №001–№049)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Аль ч актаас шууд <strong className="text-[#0B1736] dark:text-slate-200">НХМаягт БМ-1</strong> эсвэл{' '}
                  <strong className="text-[#0B1736] dark:text-slate-200">Комиссын АКТ</strong> бэлтгэж хэвлэх боломжтой.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void exportReceivingActsExcel(filteredActs)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800/70 rounded-xl cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Excel (.xlsx)</span>
                </button>

                <label className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-xl shadow-xs cursor-pointer">
                  <FileUp className="w-4 h-4 shrink-0" />
                  <span>Гэрээнээс татах (PDF / Зураг)</span>
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => {
                      openCreateWithContractFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => openPrintForAct('BLANK', 'bm1')}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#C2410C]" />
                  <span>Хоосон БМ-1 маягт</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-xl shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-orange-300" />
                  <span>Шинэ акт / БМ-1 бэлтгэх</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
              <div className="lg:col-span-4 flex items-center gap-2 bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="АКТ №, хөрөнгийн нэр, гэрээ, нийлүүлэгч хайх..."
                  className="w-full bg-transparent text-xs text-[#0B1736] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="lg:col-span-2 min-h-[40px] px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[#0B1736] dark:text-slate-100"
              >
                <option value="ALL">Бүх төлөв ({acts.length})</option>
                <option value="Орлогод авсан">Орлогод авсан</option>
                <option value="Огноо дутуу / Бэлтгэж буй">Огноо дутуу / Бэлтгэж буй</option>
                <option value="Батлагдсан">Батлагдсан</option>
              </select>

              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="lg:col-span-2 min-h-[40px] px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[#0B1736] dark:text-slate-100"
              >
                <option value="ALL">Бүх он (2025–2026)</option>
                <option value="2026">2026 он</option>
                <option value="2025">2025 он</option>
              </select>

              <select
                value={kindFilter}
                onChange={(e) => setKindFilter(e.target.value)}
                className="lg:col-span-2 min-h-[40px] px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[#0B1736] dark:text-slate-100"
              >
                <option value="ALL">Бүх төрөл</option>
                {ACCEPTANCE_KIND_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="lg:col-span-2 min-h-[40px] px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-[#0B1736] dark:text-slate-100"
              >
                <option value="ALL">Бүх цех / алба</option>
                {departmentSuggestions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Filtered Count */}
          <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Нийт <strong className="text-[#0B1736] dark:text-slate-200">{filteredActs.length}</strong> акт харагдаж байна
            </span>
            {(searchQuery || statusFilter !== 'ALL' || yearFilter !== 'ALL' || kindFilter !== 'ALL' || deptFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setYearFilter('ALL');
                  setKindFilter('ALL');
                  setDeptFilter('ALL');
                }}
                className="text-indigo-700 dark:text-indigo-300 font-semibold hover:underline cursor-pointer"
              >
                Шүүлтүүр цэвэрлэх
              </button>
            )}
          </div>

          {filteredActs.length === 0 ? (
            <div className="v35-card rounded-3xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Хайлт болон шүүлтүүрт тохирох акт олдсонгүй.
            </div>
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredActs.map((act) => {
                  const photos = getNormalizedAssetPhotos(act);
                  const isDraft = act.status === 'Огноо дутуу / Бэлтгэж буй';
                  return (
                    <article
                      key={act.id}
                      className="v35-card rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono">
                            <span className="font-extrabold text-[#0B1736] dark:text-indigo-300">
                              АКТ №{act.actNo}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">·</span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {act.actDate}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#0B1736] dark:text-slate-100 mt-1">
                            {act.items[0]?.name || act.contractTitle}
                            {act.items.length > 1 && (
                              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                                {' '}
                                (+{act.items.length - 1} нэр төрөл)
                              </span>
                            )}
                          </h3>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-[#0B1736] dark:text-slate-100 tabular-nums">
                            {act.declaredTotalMnt > 0
                              ? formatExactMnt(act.declaredTotalMnt)
                              : act.items[0]
                              ? `${formatQty(act.items[0].quantity)} ${act.items[0].unit}`
                              : '-'}
                          </div>
                          <div
                            className={`text-[11px] font-semibold mt-0.5 ${
                              isDraft
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {isDraft ? 'Огноо дутуу' : act.status}
                          </div>
                        </div>
                      </div>

                      <div className="text-[11.5px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <p className="truncate">
                          <span className="text-slate-400">Нийлүүлэгч:</span> {act.supplierName}
                        </p>
                        <p className="truncate">
                          <span className="text-slate-400">Нэгж:</span> {act.department} · {act.receiveLocation}
                        </p>
                        {act.contractNo && (
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            Гэрээ: {act.contractNo}
                          </p>
                        )}
                      </div>

                      {photos.length > 0 && (
                        <div className="inline-flex items-center gap-1 text-[11px] text-indigo-700 dark:text-indigo-300 font-medium">
                          <Camera className="w-3.5 h-3.5" />
                          <span>{photos.length} зурагтай</span>
                        </div>
                      )}

                      {confirmDeleteId === act.id ? (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-xs text-red-600 dark:text-red-400 font-semibold">
                            Устгах уу?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-3 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700"
                            >
                              Үгүй
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteAct(act.id)}
                              className="min-h-[36px] px-3 py-1 text-xs rounded-lg bg-red-600 text-white font-semibold"
                            >
                              Тийм
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => openPrintForAct(act.id, 'bm1')}
                            className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800/70 rounded-xl cursor-pointer"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>БМ-1</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openPrintForAct(act.id, 'act')}
                            className="min-h-[38px] flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0B1736] dark:bg-indigo-600 rounded-xl cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>АКТ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(act)}
                            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Засах"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateAct(act)}
                            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Хуулах"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(act.id)}
                            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-red-500 cursor-pointer"
                            title="Устгах"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block v35-card rounded-3xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4 w-28">АКТ № · Огноо</th>
                        <th className="py-3 px-3">Хөрөнгө, тоног төхөөрөмж</th>
                        <th className="py-3 px-3">Нийлүүлэгч · Гэрээ</th>
                        <th className="py-3 px-3">Нэгж · Хүлээн авсан цэг</th>
                        <th className="py-3 px-3 text-right">Нийт дүн / Жин</th>
                        <th className="py-3 px-3">Төлөв</th>
                        <th className="py-3 px-4 text-right w-56">Үйлдэл</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredActs.map((act) => {
                        const photos = getNormalizedAssetPhotos(act);
                        const isDraft = act.status === 'Огноо дутуу / Бэлтгэж буй';
                        return (
                          <tr
                            key={act.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-4 align-top">
                              <div className="font-mono font-extrabold text-[#0B1736] dark:text-indigo-300">
                                №{act.actNo}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-[110px]">
                                {act.actDate}
                              </div>
                            </td>

                            <td className="py-3 px-3 align-top max-w-[280px]">
                              <div className="font-bold text-[#0B1736] dark:text-slate-100 leading-snug">
                                {act.items[0]?.name || act.contractTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {act.items.length} мөр · {act.kind}
                                {photos.length > 0 && ` · ${photos.length} зураг`}
                              </div>
                              {act.items.length > 1 && (
                                <div className="text-[10.5px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                                  {act.items.map((it) => it.name).join(', ')}
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3 align-top max-w-[230px]">
                              <div className="font-semibold text-[#0B1736] dark:text-slate-200 truncate">
                                {act.supplierName}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {act.contractNo || '-'}
                              </div>
                            </td>

                            <td className="py-3 px-3 align-top max-w-[210px]">
                              <div className="font-medium text-[#0B1736] dark:text-slate-200 truncate">
                                {act.department}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {act.receiveLocation}
                              </div>
                            </td>

                            <td className="py-3 px-3 align-top text-right whitespace-nowrap tabular-nums">
                              <div className="font-extrabold text-[#0B1736] dark:text-slate-100">
                                {act.declaredTotalMnt > 0
                                  ? formatExactMnt(act.declaredTotalMnt)
                                  : act.items[0]
                                  ? `${formatQty(act.items[0].quantity)} ${act.items[0].unit}`
                                  : '-'}
                              </div>
                              {act.vatNote && (
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  НӨАТ орсон
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3 align-top whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                  isDraft
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {isDraft ? (
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>{isDraft ? 'Огноо дутуу' : act.status}</span>
                              </span>
                            </td>

                            <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                              {confirmDeleteId === act.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                                  >
                                    Болих
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteAct(act.id)}
                                    className="px-2 py-1 text-[11px] font-semibold rounded-lg bg-red-600 text-white cursor-pointer"
                                  >
                                    Устгах
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openPrintForAct(act.id, 'bm1')}
                                    className="px-2 py-1.5 text-[11px] font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200 dark:border-orange-800/70 rounded-lg cursor-pointer"
                                    title="НХМаягт БМ-1 харах"
                                  >
                                    БМ-1
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openPrintForAct(act.id, 'act')}
                                    className="px-2 py-1.5 text-[11px] font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg cursor-pointer"
                                    title="Комиссын АКТ харах"
                                  >
                                    АКТ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(act)}
                                    className="p-1.5 text-slate-500 hover:text-[#0B1736] dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="Засах"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => duplicateAct(act)}
                                    className="p-1.5 text-slate-500 hover:text-[#0B1736] dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                    title="Хувилж шинэ бэлтгэх"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(act.id)}
                                    className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                                    title="Устгах"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {modalState?.isOpen && (
        <ReceivingRegistrationModal
          mode={modalState.mode}
          initialItem={modalState.item}
          departmentSuggestions={departmentSuggestions}
          savedDefaultCommission={data.defaultReceivingCommission}
          initialContractFiles={modalState.contractFiles}
          onClose={() => setModalState(null)}
          onSaveDefaultCommission={(members) =>
            onChange({
              ...data,
              defaultReceivingCommission: members.map((m, idx) => ({
                ...m,
                id: `cm-def-${idx + 1}`,
              })),
            })
          }
          onSave={handleSaveModal}
        />
      )}
    </>
  );
};
