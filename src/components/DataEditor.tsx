import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DepartmentGroupType, InventoryReportData } from '../types/inventory';
import { formatMntMillions, formatQty } from '../data/defaultReportData';
import {
  DEPARTMENT_GROUP_ORDER,
  groupDepartmentsByUnitType,
  inferDepartmentGroupType,
} from '../utils/departmentTheme';
import { useTheme } from '../hooks/useThemeMode';

interface DataEditorProps {
  data: InventoryReportData;
  onChange: (next: InventoryReportData) => void;
  onReset: () => void;
}

export const DataEditor: React.FC<DataEditorProps> = ({ data, onChange, onReset }) => {
  const { isDark } = useTheme();
  const [groupFilter, setGroupFilter] = useState<'ALL' | DepartmentGroupType>('ALL');
  const updateMeta = (field: keyof InventoryReportData['meta'], value: string) => {
    onChange({
      ...data,
      meta: { ...data.meta, [field]: value },
    });
  };

  const updateCategory = (
    id: string,
    field:
      | 'tehForm'
      | 'accountCode'
      | 'name'
      | 'count'
      | 'countedCount'
      | 'originalCostMnt'
      | 'accumulatedDepMnt'
      | 'netBookValueMnt',
    value: string
  ) => {
    const nextCats = data.categories.map((cat) => {
      if (cat.id !== id) return cat;
      if (field === 'name' || field === 'tehForm' || field === 'accountCode') {
        return { ...cat, [field]: value };
      }
      const num = Math.max(0, parseFloat(value) || 0);
      const updated = { ...cat, [field]: num };
      if (field === 'originalCostMnt' || field === 'accumulatedDepMnt') {
        updated.netBookValueMnt = Math.max(
          0,
          Number((updated.originalCostMnt - updated.accumulatedDepMnt).toFixed(1))
        );
      }
      return updated;
    });
    onChange({ ...data, categories: nextCats });
  };

  const addCategory = () => {
    onChange({
      ...data,
      categories: [
        ...data.categories,
        {
          id: `cat-${Date.now()}`,
          tehForm: 'ТӨХ-7',
          accountCode: '1507-01',
          name: 'Шинэ хөрөнгийн ангилал',
          count: 0,
          countedCount: 0,
          originalCostMnt: 0,
          accumulatedDepMnt: 0,
          netBookValueMnt: 0,
        },
      ],
    });
  };

  const removeCategory = (id: string) => {
    if (data.categories.length <= 1) return;
    onChange({
      ...data,
      categories: data.categories.filter((c) => c.id !== id),
    });
  };

  const updateDepartment = (
    id: string,
    field:
      | 'name'
      | 'location'
      | 'unitType'
      | 'bookCount'
      | 'countedCount'
      | 'totalValueMnt'
      | 'varianceCount',
    value: string
  ) => {
    const nextDeps = data.departments.map((dep) => {
      if (dep.id !== id) return dep;
      if (field === 'unitType') {
        return { ...dep, unitType: value as DepartmentGroupType };
      }
      if (field === 'name' || field === 'location') {
        return { ...dep, [field]: value };
      }
      const num = Math.max(0, parseFloat(value) || 0);
      return { ...dep, [field]: num };
    });
    onChange({ ...data, departments: nextDeps });
  };

  const addDepartment = () => {
    const targetType: DepartmentGroupType =
      groupFilter === 'ALL' ? 'Цех' : groupFilter;
    onChange({
      ...data,
      departments: [
        ...data.departments,
        {
          id: `dep-${Date.now()}`,
          name: `Шинэ ${targetType.toLowerCase()}`,
          location: 'Гангийн үйлдвэр',
          unitType: targetType,
          bookCount: 0,
          countedCount: 0,
          totalValueMnt: 0,
          normalPercent: 95,
          varianceCount: 0,
        },
      ],
    });
  };

  const removeDepartment = (id: string) => {
    if (data.departments.length <= 1) return;
    onChange({
      ...data,
      departments: data.departments.filter((d) => d.id !== id),
    });
  };

  const updateCondition = (
    id: string,
    field: 'count' | 'valueMnt' | 'description',
    value: string
  ) => {
    const nextConds = data.conditions.map((c) => {
      if (c.id !== id) return c;
      if (field === 'description') return { ...c, description: value };
      return { ...c, [field]: Math.max(0, parseFloat(value) || 0) };
    });
    onChange({ ...data, conditions: nextConds });
  };

  const updateCompliance = (
    id: string,
    field: 'statusText' | 'percent',
    value: string
  ) => {
    const next = data.compliance.map((c) => {
      if (c.id !== id) return c;
      if (field === 'percent') {
        return { ...c, percent: Math.min(100, Math.max(0, parseFloat(value) || 0)) };
      }
      return { ...c, statusText: value };
    });
    onChange({ ...data, compliance: next });
  };

  const totalBookCat = data.categories.reduce((s, c) => s + c.count, 0);
  const totalCountedCat = data.categories.reduce((s, c) => s + c.countedCount, 0);
  const totalOrig = data.categories.reduce((s, c) => s + c.originalCostMnt, 0);
  const totalDep = data.categories.reduce((s, c) => s + c.accumulatedDepMnt, 0);
  const totalNet = data.categories.reduce((s, c) => s + c.netBookValueMnt, 0);

  const totalBookDep = data.departments.reduce((s, d) => s + d.bookCount, 0);
  const totalCountedDep = data.departments.reduce((s, d) => s + d.countedCount, 0);
  const totalValDep = data.departments.reduce((s, d) => s + d.totalValueMnt, 0);
  const countDelta = Number((totalBookCat - totalBookDep).toFixed(2));
  const valueDelta = Number((totalOrig - totalValDep).toFixed(1));
  const groupedDepartments = groupDepartmentsByUnitType(data.departments);
  const visibleGroups =
    groupFilter === 'ALL'
      ? groupedDepartments.groups
      : groupedDepartments.groups.filter((g) => g.groupType === groupFilter);

  return (
    <div className="w-full min-w-0 max-w-[1200px] mx-auto px-3 sm:px-6 py-4 sm:py-8 space-y-4 sm:space-y-8">
      <datalist id="teh-forms-list">
        <option value="ТӨХ-4" />
        <option value="ТӨХ-5" />
        <option value="ТӨХ-6" />
        <option value="ТӨХ-7" />
        <option value="ТӨХ-8" />
      </datalist>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-700">
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-bold text-[#0B2240] dark:text-slate-100 leading-snug">
            Гангийн үйлдвэрийн тооллогын тоо баримт засах (А/551 дүгээр тушаал)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            Өөрийн гаргасан Хавсралт №9 хүснэгт болон ТӨХ маягтын тоонуудыг оруулахад бүх слайд, PPTX загвар шууд шинэчлэгдэнэ.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 min-h-[42px] py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Удирдамжийн өгөгдөл сэргээх
        </button>
      </div>

      {/* 1. Metadata */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4 sm:space-y-5">
        <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
          1. Тайлангийн ерөнхий мэдээлэл ба Удирдамжийн бүртгэл
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Тушаалын дугаар
            </label>
            <input
              type="text"
              value={data.meta.orderNumber}
              onChange={(e) => updateMeta('orderNumber', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Тооллогын хугацаа
            </label>
            <input
              type="text"
              value={data.meta.inventoryPeriod}
              onChange={(e) => updateMeta('inventoryPeriod', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Танилцуулах огноо
            </label>
            <input
              type="text"
              value={data.meta.presentedDate}
              onChange={(e) => updateMeta('presentedDate', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Тайлан бэлтгэсэн нярав
            </label>
            <input
              type="text"
              value={data.meta.storekeeperName}
              onChange={(e) => updateMeta('storekeeperName', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Гангийн үйлдвэрийн дарга
            </label>
            <input
              type="text"
              value={data.meta.plantDirector}
              onChange={(e) => updateMeta('plantDirector', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Комиссын дарга / Нарийн бичиг
            </label>
            <input
              type="text"
              value={data.meta.commissionChair}
              onChange={(e) => updateMeta('commissionChair', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Нэгдсэн үр дүнгийн товч тайлбар (Нүүр, Дүгнэлт &amp; А4 Маягт)
          </label>
          <textarea
            rows={2}
            value={data.meta.executiveSummary}
            onChange={(e) => updateMeta('executiveSummary', e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md"
          />
        </div>
      </section>

      {/* 2. Categories (Annex 9 Table 1 + ТӨХ forms) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
              2. Хөрөнгийн ангилал ба ТӨХ маягт (ТӨХ-4..7 нэгтгэл &amp; График)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Дансны дугаар, ТӨХ маягт, Байвал зохих тоо, Тоолсон тоо, өртгийг (сая ₮) оруулна уу.
            </p>
          </div>
          <button
            type="button"
            onClick={addCategory}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 py-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Мөр нэмэх
          </button>
        </div>

        {/* Mobile Category Cards (< md) */}
        <div className="md:hidden space-y-2.5">
          {data.categories.map((cat) => (
            <div
              key={`mob-${cat.id}`}
              className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-800/60 space-y-2.5"
            >
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Данс
                  </label>
                  <input
                    type="text"
                    value={cat.accountCode}
                    onChange={(e) => updateCategory(cat.id, 'accountCode', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div className="w-24 shrink-0">
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Маягт
                  </label>
                  <input
                    type="text"
                    list="teh-forms-list"
                    value={cat.tehForm}
                    onChange={(e) => updateCategory(cat.id, 'tehForm', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] text-xs font-mono font-semibold text-[#C2410C] dark:text-orange-400 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeCategory(cat.id)}
                  disabled={data.categories.length <= 1}
                  aria-label="Ангилал устгах"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div>
                <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Хөрөнгийн төрөл
                </label>
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => updateCategory(cat.id, 'name', e.target.value)}
                  className="w-full px-2.5 min-h-[38px] text-xs font-medium bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Байвал зохих (тоо)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={cat.count}
                    onChange={(e) => updateCategory(cat.id, 'count', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Тоолсон (тоо)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={cat.countedCount}
                    onChange={(e) => updateCategory(cat.id, 'countedCount', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Анхны (сая)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={cat.originalCostMnt}
                    onChange={(e) => updateCategory(cat.id, 'originalCostMnt', e.target.value)}
                    className="w-full px-2 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Элэгдэл (сая)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={cat.accumulatedDepMnt}
                    onChange={(e) => updateCategory(cat.id, 'accumulatedDepMnt', e.target.value)}
                    className="w-full px-2 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Үлдэгдэл (сая)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={cat.netBookValueMnt}
                    onChange={(e) => updateCategory(cat.id, 'netBookValueMnt', e.target.value)}
                    className="w-full px-2 min-h-[38px] text-xs text-right font-mono tabular-nums bg-slate-100 dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="p-3 rounded-lg bg-[#0B2240] dark:bg-slate-950 text-white text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold">
              <span>НИЙТ ДҮН (ТӨХ-4..7)</span>
              <span className="font-mono tabular-nums text-orange-300">
                {formatMntMillions(totalOrig)} сая ₮
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums text-slate-300 pt-1 border-t border-white/15">
              <span>Бүртгэл: {formatQty(totalBookCat)} ш</span>
              <span className="text-right">Тоолсон: {formatQty(totalCountedCat)} ш</span>
              <span>Элэгдэл: {formatMntMillions(totalDep)} сая</span>
              <span className="text-right text-sky-300">Үлдэгдэл: {formatMntMillions(totalNet)} сая</span>
            </div>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-2 w-24">Данс</th>
                <th className="py-2.5 px-2 w-20">Маягт</th>
                <th className="py-2.5 px-2">Хөрөнгийн төрөл</th>
                <th className="py-2.5 px-2 text-right w-24">Байвал зохих</th>
                <th className="py-2.5 px-2 text-right w-24">Тоолсон</th>
                <th className="py-2.5 px-2 text-right w-32">Анхны өртөг</th>
                <th className="py-2.5 px-2 text-right w-32">Элэгдэл</th>
                <th className="py-2.5 px-2 text-right w-32">Үлдэгдэл</th>
                <th className="py-2.5 px-2 w-9"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {data.categories.map((cat) => (
                <tr key={cat.id}>
                  <td className="p-1.5">
                    <input
                      type="text"
                      value={cat.accountCode}
                      onChange={(e) => updateCategory(cat.id, 'accountCode', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="text"
                      list="teh-forms-list"
                      value={cat.tehForm}
                      onChange={(e) => updateCategory(cat.id, 'tehForm', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs font-mono font-semibold text-[#C2410C] dark:text-orange-400 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="text"
                      value={cat.name}
                      onChange={(e) => updateCategory(cat.id, 'name', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={cat.count}
                      onChange={(e) => updateCategory(cat.id, 'count', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={cat.countedCount}
                      onChange={(e) => updateCategory(cat.id, 'countedCount', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={cat.originalCostMnt}
                      onChange={(e) => updateCategory(cat.id, 'originalCostMnt', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={cat.accumulatedDepMnt}
                      onChange={(e) => updateCategory(cat.id, 'accumulatedDepMnt', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={cat.netBookValueMnt}
                      onChange={(e) => updateCategory(cat.id, 'netBookValueMnt', e.target.value)}
                      className="w-full px-2 py-1.5 text-xs text-right font-mono tabular-nums bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                    />
                  </td>
                  <td className="p-1.5 text-center">
                    <button
                      type="button"
                      onClick={() => removeCategory(cat.id)}
                      disabled={data.categories.length <= 1}
                      className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 dark:bg-slate-800/80 font-bold text-[#0B2240] dark:text-slate-100 text-xs">
                <td className="py-2.5 px-2" colSpan={3}>
                  НИЙТ ДҮН
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                  {formatQty(totalBookCat)}
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                  {formatQty(totalCountedCat)}
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                  {formatMntMillions(totalOrig)} сая
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                  {formatMntMillions(totalDep)} сая
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                  {formatMntMillions(totalNet)} сая
                </td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Steel Plant Units Grouped by Цех / Хэлтэс / Алба */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
              3. Нийт хөрөнгийг Цех, Хэлтэс, Албаар бүлэглэх (Цех, Хэлтэс, Алба &amp; График)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Бүх нэгжийн хөрөнгийг Цех, Хэлтэс, Алба гэсэн 3 бүлгээр нэгтгэж нийт дүн болон эзлэх хувийг тооцно.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto min-w-0">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar max-w-full">
              {(['ALL', ...DEPARTMENT_GROUP_ORDER] as const).map((tab) => {
                const isActive = groupFilter === tab;
                const label = tab === 'ALL' ? 'Бүгд (3 бүлэг)' : tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setGroupFilter(tab)}
                    className={`min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={addDepartment}
              className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3 min-h-[42px] sm:min-h-0 py-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Нэгж нэмэх
            </button>
          </div>
        </div>

        {/* 3-Group Total Assets Summary Cards (Цех / Хэлтэс / Алба) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {groupedDepartments.groups.map((grp) => (
            <button
              key={grp.groupType}
              type="button"
              onClick={() =>
                setGroupFilter((prev) =>
                  prev === grp.groupType ? 'ALL' : grp.groupType
                )
              }
              className={`text-left border rounded-lg overflow-hidden transition-colors cursor-pointer ${
                groupFilter === grp.groupType
                  ? 'border-[#0B2240] dark:border-indigo-400 bg-slate-50 dark:bg-slate-800/80'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/50'
              }`}
            >
              <div
                className="h-[3px] w-full"
                style={{ backgroundColor: `#${grp.meta.accentHex}` }}
              />
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                    {grp.meta.label}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {grp.items.length} нэгж
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100">
                    {formatMntMillions(grp.totalValueMnt)} сая ₮
                  </span>
                  <span
                    className="text-xs font-mono tabular-nums font-bold dark:text-sky-300"
                    style={!isDark ? { color: `#${grp.meta.accentHex}` } : undefined}
                  >
                    {grp.sharePercent.toFixed(1)}%
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span>Бүртгэл: {formatQty(grp.bookCount)} ш</span>
                  <span>Тоолсон: {formatQty(grp.countedCount)} ш</span>
                  <span>Зөрүү: {grp.varianceCount} ш</span>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Stacked Total Assets Share Bar + Category Reconciliation */}
        <div className="px-3 sm:px-4 py-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700 dark:text-slate-300 font-mono tabular-nums">
              <span>
                Нийт бүртгэл: <strong className="text-[#0B2240] dark:text-slate-100">{formatQty(totalBookDep)} ш</strong> (Тоолсон: {formatQty(totalCountedDep)} ш)
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">·</span>
              <span>
                Нийт хөрөнгө: <strong className="text-[#0B2240] dark:text-slate-100">{formatMntMillions(totalValDep)} сая ₮</strong>
              </span>
            </div>
            <div className="text-xs font-mono tabular-nums">
              {Math.abs(countDelta) < 0.01 && Math.abs(valueDelta) < 0.2 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Ангиллын дүнтэй бүрэн тулсан
                </span>
              ) : (
                <span className="font-semibold text-[#C2410C] dark:text-orange-400">
                  Ангиллын зөрүү: {countDelta > 0 ? `+${formatQty(countDelta)}` : formatQty(countDelta)} ш · {valueDelta > 0 ? `+${formatMntMillions(valueDelta)}` : formatMntMillions(valueDelta)} сая ₮
                </span>
              )}
            </div>
          </div>

          <div className="w-full h-2.5 rounded-sm overflow-hidden flex bg-slate-200 dark:bg-slate-700">
            {groupedDepartments.groups.map((grp) => (
              <div
                key={grp.groupType}
                style={{
                  width: `${grp.sharePercent}%`,
                  backgroundColor: `#${grp.meta.accentHex}`,
                }}
                title={`${grp.meta.label}: ${grp.sharePercent.toFixed(1)}%`}
                className="h-full border-r border-white/50 dark:border-slate-900/60 last:border-r-0"
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
            {groupedDepartments.groups.map((grp) => (
              <span key={grp.groupType} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[1px] inline-block shrink-0"
                  style={{ backgroundColor: `#${grp.meta.accentHex}` }}
                />
                <span className="font-semibold text-[#0B2240] dark:text-slate-100">{grp.meta.label}:</span>
                <span>{formatMntMillions(grp.totalValueMnt)} сая ({grp.sharePercent.toFixed(1)}%)</span>
              </span>
            ))}
          </div>
        </div>

        {/* Mobile Department Cards (< md) */}
        <div className="md:hidden space-y-3">
          {visibleGroups.map((grp) => (
            <div key={`mob-grp-${grp.groupType}`} className="space-y-2">
              <div
                style={{ backgroundColor: `#${grp.meta.tintHex}` }}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs font-bold"
              >
                <span style={{ color: `#${grp.meta.textHex}` }}>
                  {grp.meta.label} · {grp.meta.pluralLabel} ({grp.items.length})
                </span>
                <span className="font-mono tabular-nums text-[#0B2240]">
                  {formatMntMillions(grp.totalValueMnt)} сая ₮ ({grp.sharePercent.toFixed(1)}%)
                </span>
              </div>

              {grp.items.length === 0 ? (
                <p className="py-4 px-3 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
                  Энэ бүлэгт нэгж бүртгэгдээгүй байна.
                </p>
              ) : (
                grp.items.map((dep) => {
                  const unitShare =
                    totalValDep > 0 ? (dep.totalValueMnt / totalValDep) * 100 : 0;
                  const currentType = inferDepartmentGroupType(dep);
                  return (
                    <div
                      key={`mob-dep-${dep.id}`}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/75 dark:bg-slate-800/60 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={currentType}
                          onChange={(e) =>
                            updateDepartment(dep.id, 'unitType', e.target.value)
                          }
                          className="px-2.5 min-h-[38px] text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-950 text-[#0B2240] dark:text-slate-100"
                        >
                          {DEPARTMENT_GROUP_ORDER.map((gt) => (
                            <option key={gt} value={gt}>
                              {gt}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-mono tabular-nums text-[#0B2240] dark:text-slate-200 font-bold">
                            {unitShare.toFixed(1)}%
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDepartment(dep.id)}
                            disabled={data.departments.length <= 1}
                            aria-label="Нэгж устгах"
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2">
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Цех / Хэлтэс / Алба
                          </label>
                          <input
                            type="text"
                            value={dep.name}
                            onChange={(e) => updateDepartment(dep.id, 'name', e.target.value)}
                            className="w-full px-2.5 min-h-[38px] text-xs font-semibold bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Хариуцах хэсэг
                          </label>
                          <input
                            type="text"
                            value={dep.location}
                            onChange={(e) => updateDepartment(dep.id, 'location', e.target.value)}
                            className="w-full px-2.5 min-h-[38px] text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Бүртгэл (ш)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={dep.bookCount}
                            onChange={(e) => updateDepartment(dep.id, 'bookCount', e.target.value)}
                            className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Тоолсон (ш)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={dep.countedCount}
                            onChange={(e) =>
                              updateDepartment(dep.id, 'countedCount', e.target.value)
                            }
                            className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Өртөг (сая ₮)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="0.1"
                            value={dep.totalValueMnt}
                            onChange={(e) =>
                              updateDepartment(dep.id, 'totalValueMnt', e.target.value)
                            }
                            className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                        <div>
                          <label className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Зөрүү (ш)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={dep.varianceCount}
                            onChange={(e) =>
                              updateDepartment(dep.id, 'varianceCount', e.target.value)
                            }
                            className="w-full px-2.5 min-h-[38px] text-xs text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ))}

          <div className="p-3 rounded-lg bg-[#0B2240] dark:bg-slate-950 text-white text-xs space-y-1.5">
            <div className="flex items-center justify-between font-bold">
              <span>НИЙТ ХӨРӨНГӨ (Цех · Хэлтэс · Алба)</span>
              <span className="font-mono tabular-nums text-orange-300">
                {formatMntMillions(groupedDepartments.totalValueMnt)} сая ₮
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-300 pt-1 border-t border-white/15">
              <span>Бүртгэл: {formatQty(groupedDepartments.totalBook)} ш</span>
              <span>Тоолсон: {formatQty(groupedDepartments.totalCounted)} ш</span>
              <span>Зөрүү: {groupedDepartments.totalVariance} ш</span>
            </div>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-2.5 w-28">Төрөл</th>
                <th className="py-2.5 px-3">Цех / Хэлтэс / Алба</th>
                <th className="py-2.5 px-3">Хариуцах хэсэг</th>
                <th className="py-2.5 px-2.5 text-right w-22">Бүртгэл</th>
                <th className="py-2.5 px-2.5 text-right w-22">Тоолсон</th>
                <th className="py-2.5 px-2.5 text-right w-30">Өртөг (сая ₮)</th>
                <th className="py-2.5 px-2 text-right w-18">Хувь</th>
                <th className="py-2.5 px-2.5 text-right w-20">Зөрүү</th>
                <th className="py-2.5 px-2 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {visibleGroups.map((grp) => (
                <React.Fragment key={grp.groupType}>
                  <tr
                    style={{ backgroundColor: `#${grp.meta.tintHex}` }}
                    className="border-t border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    <td
                      colSpan={3}
                      className="py-2 px-3"
                      style={{ color: `#${grp.meta.textHex}` }}
                    >
                      {grp.meta.label} · {grp.meta.pluralLabel} ({grp.items.length} нэгж)
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#0B2240]">
                      {formatQty(grp.bookCount)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#0B2240]">
                      {formatQty(grp.countedCount)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#0B2240]">
                      {formatMntMillions(grp.totalValueMnt)}
                    </td>
                    <td
                      className="py-2 px-2 text-right font-mono tabular-nums"
                      style={{ color: `#${grp.meta.textHex}` }}
                    >
                      {grp.sharePercent.toFixed(1)}%
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#0B2240]">
                      {grp.varianceCount} ш
                    </td>
                    <td />
                  </tr>
                  {grp.items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-4 px-3 text-center text-xs text-slate-400 dark:text-slate-500">
                        Энэ бүлэгт нэгж бүртгэгдээгүй байна.
                      </td>
                    </tr>
                  ) : (
                    grp.items.map((dep) => {
                      const unitShare =
                        totalValDep > 0 ? (dep.totalValueMnt / totalValDep) * 100 : 0;
                      const currentType = inferDepartmentGroupType(dep);
                      return (
                        <tr key={dep.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60">
                          <td className="p-2">
                            <select
                              value={currentType}
                              onChange={(e) =>
                                updateDepartment(dep.id, 'unitType', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-950 text-[#0B2240] dark:text-slate-100"
                            >
                              {DEPARTMENT_GROUP_ORDER.map((gt) => (
                                <option key={gt} value={gt}>
                                  {gt}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={dep.name}
                              onChange={(e) => updateDepartment(dep.id, 'name', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={dep.location}
                              onChange={(e) => updateDepartment(dep.id, 'location', e.target.value)}
                              className="w-full px-2.5 py-1.5 text-sm bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={dep.bookCount}
                              onChange={(e) => updateDepartment(dep.id, 'bookCount', e.target.value)}
                              className="w-full px-2 py-1.5 text-sm text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={dep.countedCount}
                              onChange={(e) =>
                                updateDepartment(dep.id, 'countedCount', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-sm text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              step="0.1"
                              value={dep.totalValueMnt}
                              onChange={(e) =>
                                updateDepartment(dep.id, 'totalValueMnt', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-sm text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
                            {unitShare.toFixed(1)}%
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min={0}
                              value={dep.varianceCount}
                              onChange={(e) =>
                                updateDepartment(dep.id, 'varianceCount', e.target.value)
                              }
                              className="w-full px-2 py-1.5 text-sm text-right font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeDepartment(dep.id)}
                              disabled={data.departments.length <= 1}
                              className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </React.Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#0B2240] dark:bg-slate-950 text-white font-bold text-xs">
                <td colSpan={3} className="py-2.5 px-3">
                  НИЙТ ХӨРӨНГӨ (Цех · Хэлтэс · Алба)
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatQty(groupedDepartments.totalBook)}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatQty(groupedDepartments.totalCounted)}
                </td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {formatMntMillions(groupedDepartments.totalValueMnt)} сая
                </td>
                <td className="py-2.5 px-2 text-right font-mono tabular-nums">100.0%</td>
                <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">
                  {groupedDepartments.totalVariance} ш
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 4. Condition & QR/ТӨХ Compliance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
            4. Биет байдлын төлөв (Биет байдал &amp; Ашиглалт)
          </h2>
          <div className="space-y-3">
            {data.conditions.map((cond) => (
              <div key={cond.id} className="p-3 sm:p-3.5 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800/70 grid grid-cols-2 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center">
                <div className="col-span-2 sm:col-span-6 min-w-0">
                  <p className="text-sm font-bold text-[#0B2240] dark:text-slate-100">{cond.label}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{cond.description}</p>
                </div>
                <div className="col-span-1 sm:col-span-3">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Тоо (ш)</label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={cond.count}
                    onChange={(e) => updateCondition(cond.id, 'count', e.target.value)}
                    className="w-full px-2 min-h-[38px] sm:min-h-0 py-1 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div className="col-span-1 sm:col-span-3">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Сая ₮</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={cond.valueMnt}
                    onChange={(e) => updateCondition(cond.id, 'valueMnt', e.target.value)}
                    className="w-full px-2 min-h-[38px] sm:min-h-0 py-1 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0B2240] dark:text-slate-100">
            5. QR код ба ТӨХ бүрдүүлэлтийн явц (QR код, Фото &amp; ТӨХ гүйцэтгэл)
          </h2>
          <div className="space-y-3">
            {data.compliance.map((comp) => (
              <div key={comp.id} className="p-3 sm:p-3.5 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50 dark:bg-slate-800/70 grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-center">
                <div className="sm:col-span-9 space-y-1 min-w-0">
                  <p className="text-sm font-bold text-[#0B2240] dark:text-slate-100">{comp.label}</p>
                  <input
                    type="text"
                    value={comp.statusText}
                    onChange={(e) => updateCompliance(comp.id, 'statusText', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">Гүйцэтгэл %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={comp.percent}
                    onChange={(e) => updateCompliance(comp.id, 'percent', e.target.value)}
                    className="w-full px-2.5 min-h-[38px] sm:min-h-0 py-1 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
