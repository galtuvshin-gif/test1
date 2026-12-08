import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  FileWarning,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AssetTransferItem,
  InventoryReportData,
  VarianceItem,
  VarianceType,
  WriteOffAssetItem,
} from '../types/inventory';
import { SLIDES_META, formatMntMillions } from '../data/defaultReportData';
import { DepreciationCharts } from './DepreciationCharts';

interface VarianceEditorProps {
  data: InventoryReportData;
  onChange: (next: InventoryReportData) => void;
}

const VARIANCE_TYPES: VarianceType[] = [
  'Илүүдэл (ТӨ-9)',
  'Дутагдал (ТӨ-10)',
  'Актлах санал',
  'Бүртгэлгүй / 2+ жил',
  'Маргаантай (ТӨ-11)',
];

export const VarianceEditor: React.FC<VarianceEditorProps> = ({ data, onChange }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [showNewForm, setShowNewForm] = useState(false);
  const [promotedNotice, setPromotedNotice] = useState<string | null>(null);

  const [newRow, setNewRow] = useState<Omit<VarianceItem, 'id'>>({
    assetCode: '',
    assetName: '',
    department: data.departments[0]?.name || 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
    type: 'Илүүдэл (ТӨ-9)',
    quantity: 1,
    amountMnt: 0,
    finding: '',
  });

  const updateVariance = (
    id: string,
    field:
      | 'assetCode'
      | 'assetName'
      | 'department'
      | 'type'
      | 'quantity'
      | 'amountMnt'
      | 'finding',
    value: string
  ) => {
    const next = data.variances.map((v) => {
      if (v.id !== id) return v;
      if (field === 'quantity' || field === 'amountMnt') {
        return { ...v, [field]: Math.max(0, parseFloat(value) || 0) };
      }
      return { ...v, [field]: value };
    });
    onChange({ ...data, variances: next });
  };

  const handleCreateVariance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRow.assetName.trim()) return;
    const item: VarianceItem = {
      id: `var-${Date.now()}`,
      assetCode:
        newRow.assetCode.trim() ||
        `ГҮ-ТӨ-${String(data.variances.length + 1).padStart(3, '0')}`,
      assetName: newRow.assetName.trim(),
      department: newRow.department.trim() || 'БҮЦ',
      type: newRow.type,
      quantity: Math.max(1, newRow.quantity),
      amountMnt: Math.max(0, newRow.amountMnt),
      finding: newRow.finding.trim() || 'Комиссын дүгнэлт хийгдэж байна.',
    };
    onChange({ ...data, variances: [item, ...data.variances] });
    setNewRow({
      assetCode: '',
      assetName: '',
      department: data.departments[0]?.name || 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
      type: 'Илүүдэл (ТӨ-9)',
      quantity: 1,
      amountMnt: 0,
      finding: '',
    });
    setShowNewForm(false);
  };

  const removeVariance = (id: string) => {
    onChange({
      ...data,
      variances: data.variances.filter((v) => v.id !== id),
    });
  };

  const promoteToWriteOff = (v: VarianceItem) => {
    const year = data.meta.fiscalYear || '2026';
    const nextIdx = (data.writeOffAssets || []).length + 1;
    const newWriteOff: WriteOffAssetItem = {
      id: `wo-${Date.now()}`,
      docNumber: `${year}/${String(nextIdx).padStart(2, '0')}`,
      docDate: `${year} оны 11 сарын 28-ны өдөр`,
      accountName: 'Машин, тоног төхөөрөмж (1503)',
      inventoryCode: v.assetCode,
      registrationNo: v.assetCode,
      manufacturerCountry: 'Хятад',
      commissionedYear: '2014/01/01',
      unit: 'ширхэг',
      name: v.assetName,
      department: v.department,
      quantity: v.quantity,
      originalCostMnt: v.amountMnt,
      accumulatedDepMnt: v.amountMnt,
      netBookValueMnt: 0,
      assetCategoryType: 'Тоног төхөөрөмж',
      disposalMethod: 'Шууд актлах / Устгах',
      technicalStatus: 'Тооллогоор илэрсэн актлах санал',
      reason: v.finding,
    };
    onChange({
      ...data,
      writeOffAssets: [newWriteOff, ...(data.writeOffAssets || [])],
    });
    setPromotedNotice(`"${v.assetName}" хөрөнгийг Актлах саналын бүртгэл рүү нэмлээ.`);
    setTimeout(() => setPromotedNotice(null), 3500);
  };

  const promoteToTransfer = (v: VarianceItem) => {
    const year = data.meta.fiscalYear || '2026';
    const nextIdx = (data.transfers || []).length + 1;
    const newTransfer: AssetTransferItem = {
      id: `tr-${Date.now()}`,
      formType: 'ҮХ-4 Дотоод шилжүүлэг',
      transferDocNo: `${year}/${nextIdx}`,
      transferDate: `${year} оны 11 сарын 28-ны өдөр`,
      assetCode: v.assetCode,
      assetName: v.assetName,
      fromDepartment: v.department,
      toDepartment: data.departments[1]?.name || 'Цувимал үйлдвэрлэх цех (ЦҮЦ)',
      fromCustodian: '',
      toCustodian: '',
      quantity: v.quantity,
      originalCostMnt: v.amountMnt,
      accumulatedDepMnt: 0,
      netBookValueMnt: v.amountMnt,
      reason: v.finding,
      conditionNote: 'Тооллогын үед шилжилтээр бүртгэв.',
      status: 'Хянагдаж буй',
    };
    onChange({
      ...data,
      transfers: [newTransfer, ...(data.transfers || [])],
    });
    setPromotedNotice(`"${v.assetName}" хөрөнгийг Шилжүүлгийн бүртгэл рүү нэмлээ.`);
    setTimeout(() => setPromotedNotice(null), 3500);
  };

  const updateAction = (
    id: string,
    field: 'title' | 'detail' | 'responsible' | 'deadline',
    value: string
  ) => {
    onChange({
      ...data,
      actions: data.actions.map((a) => (a.id === id ? { ...a, [field]: value } : a)),
    });
  };

  const updateNote = (index: number, text: string) => {
    onChange({
      ...data,
      speakerNotes: { ...data.speakerNotes, [index]: text },
    });
  };

  const filteredVariances = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.variances.filter((v) => {
      if (typeFilter !== 'ALL' && v.type !== typeFilter) return false;
      if (!q) return true;
      return (
        v.assetCode.toLowerCase().includes(q) ||
        v.assetName.toLowerCase().includes(q) ||
        v.department.toLowerCase().includes(q) ||
        v.finding.toLowerCase().includes(q)
      );
    });
  }, [data.variances, searchQuery, typeFilter]);

  return (
    <div className="w-full min-w-0 max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-8">
      <div className="pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-700">
        <h1 className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 leading-snug">
          Үүссэн асуудал, ТӨ-9/10/11 зөрүү ба Дүгнэлт
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
          Хавсралт №9-ийн 4, 5, 6, 7-р бүлэгт хамаарах илүү/дутуу, 2+ жил ашиглагдаагүй хөрөнгө болон цаашдын саналаа оруулна уу.
        </p>
      </div>

      {promotedNotice && (
        <div className="fixed bottom-[80px] lg:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-lg rounded-lg flex items-center gap-2 text-xs font-semibold text-[#0B2240] dark:text-slate-100">
          <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>{promotedNotice}</span>
        </div>
      )}

      {/* Interactive Recharts Depreciation vs Net Book Value Ratio */}
      <DepreciationCharts data={data} />

      <datalist id="variance-departments-list">
        {data.departments.map((d) => (
          <option key={d.id} value={d.name} />
        ))}
      </datalist>

      {/* 1. Variances */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
              1. Тооллогоор илэрсэн зөрүү, ТӨ-9, ТӨ-10, Актлах жагсаалт (Слайд 07)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Бүртгэгдсэн зөрүүтэй хөрөнгийг 1 товшилтоор Актлах санал эсвэл Шилжүүлгийн бүртгэл рүү шилжүүлэх боломжтой.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3.5 min-h-[42px] py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-orange-300" />
            {showNewForm ? 'Маягт хаах' : 'Шинэ зөрүү бүртгэх'}
          </button>
        </div>

        {/* Guided Inline Quick Registration Card */}
        {showNewForm && (
          <form
            onSubmit={handleCreateVariance}
            className="p-3 sm:p-4 bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 rounded-lg space-y-3"
          >
            <p className="text-xs font-bold text-[#0B2240] dark:text-slate-100">
              Шинэ зөрүүтэй хөрөнгө бүртгэх (ТӨ-9 / ТӨ-10 / ТӨ-11)
            </p>
            <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3">
              <div className="col-span-2 md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгийн код
                </label>
                <input
                  type="text"
                  value={newRow.assetCode}
                  onChange={(e) => setNewRow({ ...newRow, assetCode: e.target.value })}
                  placeholder="ГҮ-ТӨ9-..."
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Хөрөнгийн нэр *
                </label>
                <input
                  type="text"
                  required
                  value={newRow.assetName}
                  onChange={(e) => setNewRow({ ...newRow, assetName: e.target.value })}
                  placeholder="Үндсэн хөрөнгийн нэр"
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Цех / Алба
                </label>
                <input
                  type="text"
                  list="variance-departments-list"
                  value={newRow.department}
                  onChange={(e) => setNewRow({ ...newRow, department: e.target.value })}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Маягт / Төрөл
                </label>
                <select
                  value={newRow.type}
                  onChange={(e) =>
                    setNewRow({ ...newRow, type: e.target.value as VarianceType })
                  }
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                >
                  {VARIANCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Тоо ширхэг
                </label>
                <input
                  type="number"
                  min={1}
                  value={newRow.quantity}
                  onChange={(e) =>
                    setNewRow({
                      ...newRow,
                      quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                    })
                  }
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-1 md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Дүн (сая ₮)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={newRow.amountMnt}
                  onChange={(e) =>
                    setNewRow({
                      ...newRow,
                      amountMnt: Math.max(0, parseFloat(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-6">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Авсан арга хэмжээ / Дүгнэлт
                </label>
                <input
                  type="text"
                  value={newRow.finding}
                  onChange={(e) => setNewRow({ ...newRow, finding: e.target.value })}
                  placeholder="Илрүүлсэн нөхцөл байдал ба шийдвэр"
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-2 flex items-end justify-end">
                <button
                  type="submit"
                  className="w-full min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#C2410C] hover:bg-[#9A3412] rounded cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Нэмэх
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
          <div className="relative flex-1 min-w-0 w-full sm:max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Код, хөрөнгийн нэр, цехээр хайх..."
              className="w-full pl-8 pr-3 min-h-[40px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full sm:w-auto px-2.5 min-h-[40px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="ALL">Бүх төрөл ({data.variances.length})</option>
            {VARIANCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          {filteredVariances.length === 0 && (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-md">
              Зөрүүний бүртгэл олдсонгүй.
            </p>
          )}
          {filteredVariances.map((v) => (
            <div
              key={v.id}
              className="p-3 sm:p-4 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800/70 grid grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3 items-start"
            >
              <div className="col-span-2 md:col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Код</label>
                <input
                  type="text"
                  value={v.assetCode}
                  onChange={(e) => updateVariance(v.id, 'assetCode', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-3">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Хөрөнгийн нэр</label>
                <input
                  type="text"
                  value={v.assetName}
                  onChange={(e) => updateVariance(v.id, 'assetName', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-3">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Цех / Алба</label>
                <input
                  type="text"
                  list="variance-departments-list"
                  value={v.department}
                  onChange={(e) => updateVariance(v.id, 'department', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-2">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Маягт / Төрөл</label>
                <select
                  value={v.type}
                  onChange={(e) => updateVariance(v.id, 'type', e.target.value)}
                  className="w-full px-2 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                >
                  {VARIANCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-1 md:col-span-1">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Тоо</label>
                <input
                  type="number"
                  min={1}
                  value={v.quantity}
                  onChange={(e) => updateVariance(v.id, 'quantity', e.target.value)}
                  className="w-full px-2 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-1 md:col-span-1 flex flex-col">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">Сая ₮</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={v.amountMnt}
                    onChange={(e) => updateVariance(v.id, 'amountMnt', e.target.value)}
                    className="w-full px-2 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono text-right bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariance(v.id)}
                    title="Устгах"
                    className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="col-span-2 md:col-span-8">
                <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  Авсан арга хэмжээ / Дүгнэлт ({formatMntMillions(v.amountMnt)} сая ₮)
                </label>
                <input
                  type="text"
                  value={v.finding}
                  onChange={(e) => updateVariance(v.id, 'finding', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="col-span-2 md:col-span-4 flex flex-wrap items-end justify-end gap-2">
                <button
                  type="button"
                  onClick={() => promoteToTransfer(v)}
                  className="flex-1 sm:flex-initial justify-center min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B2240] dark:text-slate-100 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded cursor-pointer"
                >
                  <ArrowRightLeft className="w-3 h-3 text-[#0B2240] dark:text-sky-400" />
                  Шилжүүлэг рүү
                </button>
                <button
                  type="button"
                  onClick={() => promoteToWriteOff(v)}
                  className="flex-1 sm:flex-initial justify-center min-h-[40px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#C2410C] dark:text-orange-400 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-orange-950/50 border border-orange-300 dark:border-orange-800/70 rounded cursor-pointer"
                >
                  <FileWarning className="w-3 h-3" />
                  Актлах руу
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Action Plan */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
          2. Цаашид анхаарах асуудал ба Авах арга хэмжээ (Слайд 09)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {data.actions.map((act, idx) => (
            <div key={act.id} className="p-3 sm:p-4 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-[#C2410C] dark:text-orange-400">
                  0{idx + 1}. САНАЛ БА АРГА ХЭМЖЭЭ
                </span>
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Гарчиг</label>
                <input
                  type="text"
                  value={act.title}
                  onChange={(e) => updateAction(act.id, 'title', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-sm font-semibold bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Дэлгэрэнгүй</label>
                <textarea
                  rows={2}
                  value={act.detail}
                  onChange={(e) => updateAction(act.id, 'detail', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Хариуцах нэгж</label>
                  <input
                    type="text"
                    value={act.responsible}
                    onChange={(e) => updateAction(act.id, 'responsible', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Хугацаа</label>
                  <input
                    type="text"
                    value={act.deadline}
                    onChange={(e) => updateAction(act.id, 'deadline', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Closing & Speaker Notes */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
          3. Ерөнхий дүгнэлт (Слайд 10) ба Илтгэгчийн үг
        </h2>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Төгсгөлийн дүгнэлт
          </label>
          <textarea
            rows={3}
            value={data.meta.closingConclusion}
            onChange={(e) =>
              onChange({
                ...data,
                meta: { ...data.meta, closingConclusion: e.target.value },
              })
            }
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="pt-2">
          <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100 mb-3">
            Слайд бүрийн илтгэгчийн тэмдэглэл (PPTX Speaker Notes руу орно)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SLIDES_META.map((s) => (
              <div key={s.index} className="p-3 border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-800/70">
                <label className="block text-xs font-semibold text-[#0B2240] dark:text-slate-100 mb-1">
                  {s.code}. {s.title}
                </label>
                <textarea
                  rows={2}
                  value={data.speakerNotes[s.index] || ''}
                  onChange={(e) => updateNote(s.index, e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
