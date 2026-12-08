import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { DepartmentGroupType, InventoryReportData } from '../types/inventory';
import { formatInteger, formatMntMillions } from '../data/defaultReportData';
import {
  getDepartmentIdentity,
  groupDepartmentsByUnitType,
} from '../utils/departmentTheme';
import { useTheme } from '../hooks/useThemeMode';

interface DepreciationChartsProps {
  data: InventoryReportData;
}

type ChartDimension = 'category' | 'unitGroup';
type BarMetricMode = 'amount' | 'percent';

const COLORS = {
  net: '#0B2240',
  dep: '#EA580C',
  netHover: '#132F54',
  depHover: '#C2410C',
};

export const DepreciationCharts: React.FC<DepreciationChartsProps> = ({ data }) => {
  const { isDark } = useTheme();
  const netColor = isDark ? '#38BDF8' : COLORS.net;
  const depColor = isDark ? '#FB923C' : COLORS.dep;
  const gridStroke = isDark ? '#334155' : '#E2E8F0';
  const axisTickFill = isDark ? '#94A3B8' : '#64748B';
  const yAxisTickFill = isDark ? '#E2E8F0' : '#0B2240';
  const axisLineStroke = isDark ? '#475569' : '#CBD5E1';
  const pieSliceStroke = isDark ? '#0F172A' : '#F8FAFC';
  const cursorFill = isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(11, 34, 64, 0.05)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    border: isDark ? '1px solid #334155' : '1px solid #E2E8F0',
    color: isDark ? '#F1F5F9' : '#0F172A',
    borderRadius: '8px',
    fontSize: '12px',
    boxShadow: isDark ? '0 8px 20px rgba(0,0,0,0.45)' : '0 4px 12px rgba(15,23,42,0.08)',
  };

  const [dimension, setDimension] = useState<ChartDimension>('category');
  const [barMode, setBarMode] = useState<BarMetricMode>('amount');
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [selectedGroupType, setSelectedGroupType] = useState<DepartmentGroupType | null>(null);

  const summary = useMemo(() => {
    const totalOriginal = data.categories.reduce((s, c) => s + c.originalCostMnt, 0);
    const totalDep = data.categories.reduce((s, c) => s + c.accumulatedDepMnt, 0);
    const totalNet = data.categories.reduce((s, c) => s + c.netBookValueMnt, 0);
    const totalCount = data.categories.reduce((s, c) => s + c.countedCount, 0);

    const rows = data.categories.map((cat) => {
      const denom = cat.originalCostMnt > 0 ? cat.originalCostMnt : cat.accumulatedDepMnt + cat.netBookValueMnt;
      const depPct = denom > 0 ? Number(((cat.accumulatedDepMnt / denom) * 100).toFixed(1)) : 0;
      const netPct = denom > 0 ? Number(Math.max(0, 100 - depPct).toFixed(1)) : 0;
      return {
        id: cat.id,
        shortLabel: `${cat.tehForm} (${cat.accountCode})`,
        fullName: cat.name,
        countedCount: cat.countedCount,
        originalCostMnt: cat.originalCostMnt,
        accumulatedDepMnt: cat.accumulatedDepMnt,
        netBookValueMnt: cat.netBookValueMnt,
        depPct,
        netPct,
      };
    });

    return {
      totalOriginal,
      totalDep,
      totalNet,
      totalCount,
      rows,
    };
  }, [data.categories]);

  const groupedUnits = useMemo(
    () => groupDepartmentsByUnitType(data.departments),
    [data.departments]
  );

  const activeCategory = useMemo(
    () => summary.rows.find((r) => r.id === selectedCatId) ?? null,
    [summary.rows, selectedCatId]
  );

  const pieScope = useMemo(() => {
    if (activeCategory) {
      const denom =
        activeCategory.originalCostMnt > 0
          ? activeCategory.originalCostMnt
          : activeCategory.accumulatedDepMnt + activeCategory.netBookValueMnt;
      const depPct = denom > 0 ? (activeCategory.accumulatedDepMnt / denom) * 100 : 0;
      const netPct = denom > 0 ? Math.max(0, 100 - depPct) : 0;
      return {
        title: `${activeCategory.shortLabel} · ${activeCategory.fullName}`,
        original: activeCategory.originalCostMnt,
        dep: activeCategory.accumulatedDepMnt,
        net: activeCategory.netBookValueMnt,
        count: activeCategory.countedCount,
        depPct,
        netPct,
      };
    }

    const denom =
      summary.totalOriginal > 0
        ? summary.totalOriginal
        : summary.totalDep + summary.totalNet;
    const depPct = denom > 0 ? (summary.totalDep / denom) * 100 : 0;
    const netPct = denom > 0 ? Math.max(0, 100 - depPct) : 0;
    return {
      title: 'Нийт Гангийн үйлдвэр (Бүх ТӨХ ангилал)',
      original: summary.totalOriginal,
      dep: summary.totalDep,
      net: summary.totalNet,
      count: summary.totalCount,
      depPct,
      netPct,
    };
  }, [activeCategory, summary]);

  const pieData = [
    {
      key: 'net',
      name: 'Цэвэр үлдэгдэл өртөг',
      value: pieScope.net,
      percent: pieScope.netPct,
      color: netColor,
    },
    {
      key: 'dep',
      name: 'Хуримтлагдсан элэгдэл',
      value: pieScope.dep,
      percent: pieScope.depPct,
      color: depColor,
    },
  ];

  const groupPieData = useMemo(
    () =>
      groupedUnits.groups.map((grp) => ({
        key: grp.groupType,
        name: grp.meta.label,
        value: grp.totalValueMnt,
        percent: grp.sharePercent,
        count: grp.countedCount,
        unitCount: grp.items.length,
        color: `#${grp.meta.accentHex}`,
      })),
    [groupedUnits]
  );

  const unitBarRows = useMemo(() => {
    const sourceGroups = selectedGroupType
      ? groupedUnits.groups.filter((g) => g.groupType === selectedGroupType)
      : groupedUnits.groups;
    const totalVal = groupedUnits.totalValueMnt || 1;
    return sourceGroups.flatMap((grp) =>
      grp.items.map((dep) => {
        const theme = getDepartmentIdentity(dep.name);
        return {
          id: dep.id,
          code: theme.code,
          fullName: dep.name,
          groupType: grp.groupType,
          countedCount: dep.countedCount,
          bookCount: dep.bookCount,
          totalValueMnt: dep.totalValueMnt,
          sharePct: Number(((dep.totalValueMnt / totalVal) * 100).toFixed(1)),
          barColor: `#${grp.meta.accentHex}`,
        };
      })
    );
  }, [groupedUnits, selectedGroupType]);

  const selectedGroupSummary = useMemo(
    () =>
      selectedGroupType
        ? groupedUnits.groups.find((g) => g.groupType === selectedGroupType) ?? null
        : null,
    [groupedUnits, selectedGroupType]
  );

  const hasData = summary.totalOriginal > 0 || summary.totalDep > 0 || summary.totalNet > 0;

  return (
    <section className="w-full min-w-0 overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-6 space-y-4 sm:space-y-5">
      {/* Header Row with Dimension Switch + Metric Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 pb-3.5 sm:pb-4 border-b border-slate-200 dark:border-slate-700">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[#0B2240] dark:text-slate-100">
            <BarChart3 className="w-5 h-5 text-[#C2410C] dark:text-orange-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-bold leading-snug">
              {dimension === 'category'
                ? 'Үндсэн хөрөнгийн элэгдэл ба цэвэр үлдэгдэл өртгийн харьцаа'
                : 'Нийт хөрөнгийн бүлэглэл (Цех, Хэлтэс, Алба)'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {dimension === 'category'
              ? 'Ангилал дээр дарж тухайн ТӨХ бүлгийн элэгдлийн түвшинг нарийвчлан харна уу.'
              : 'Цех, Хэлтэс, Алба бүлэг дээр дарж нийт хөрөнгийн дүн болон нэгжүүдийн задаргааг харна уу.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => setDimension('category')}
              className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dimension === 'category'
                  ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
              }`}
            >
              ТӨХ · Элэгдэл
            </button>
            <button
              type="button"
              onClick={() => setDimension('unitGroup')}
              className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                dimension === 'unitGroup'
                  ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
              }`}
            >
              Цех · Хэлтэс · Алба
            </button>
          </div>

          {dimension === 'category' && selectedCatId && (
            <button
              type="button"
              onClick={() => setSelectedCatId(null)}
              className="min-h-[36px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200 dark:border-orange-800/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Нийт дүнгээр харах
            </button>
          )}
          {dimension === 'unitGroup' && selectedGroupType && (
            <button
              type="button"
              onClick={() => setSelectedGroupType(null)}
              className="min-h-[36px] sm:min-h-0 px-3 py-1.5 text-xs font-semibold text-[#C2410C] dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-100 dark:hover:bg-orange-950/80 border border-orange-200 dark:border-orange-800/70 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Бүх бүлэг харах
            </button>
          )}

          {dimension === 'category' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto no-scrollbar max-w-full">
              <button
                type="button"
                onClick={() => setBarMode('amount')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  barMode === 'amount'
                    ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">Сая ₮</span>
                <span className="hidden sm:inline">Мөнгөн дүнгээр (сая ₮)</span>
              </button>
              <button
                type="button"
                onClick={() => setBarMode('percent')}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  barMode === 'percent'
                    ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2240] dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">Хувь (%)</span>
                <span className="hidden sm:inline">Эзлэх хувиар (%)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {dimension === 'unitGroup' ? (
        groupedUnits.totalValueMnt <= 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-500 dark:text-slate-400">
            “Тоо баримт бүртгэл” хэсэгт Цех, Хэлтэс, Албадын хөрөнгийн дүн оруулснаар диаграм харагдана.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
            {/* Left: Donut by Цех / Хэлтэс / Алба */}
            <div className="lg:col-span-5 min-w-0 p-3.5 sm:p-5 border border-slate-200 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#C2410C] dark:text-orange-400">
                  {selectedGroupSummary ? `СОНГОСОН БҮЛЭГ · ${selectedGroupSummary.meta.label}` : 'НИЙТ ХӨРӨНГИЙН БҮТЭЦ'}
                </p>
                <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100 mt-0.5">
                  {selectedGroupSummary
                    ? `${selectedGroupSummary.meta.pluralLabel} (${selectedGroupSummary.items.length} нэгж)`
                    : 'Цех · Хэлтэс · Алба (Гангийн үйлдвэр)'}
                </h3>
              </div>

              <div className="relative h-[230px] w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={groupPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={92}
                      paddingAngle={2}
                      stroke={pieSliceStroke}
                      strokeWidth={2}
                      onClick={(entry) => {
                        const key = (entry as { key?: DepartmentGroupType })?.key;
                        if (key) {
                          setSelectedGroupType((prev) => (prev === key ? null : key));
                        }
                      }}
                    >
                      {groupPieData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.color}
                          opacity={
                            !selectedGroupType || selectedGroupType === entry.key ? 1 : 0.35
                          }
                          className="cursor-pointer"
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        `${formatMntMillions(Number(value) || 0)} сая ₮`,
                        String(name ?? ''),
                      ]}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {selectedGroupSummary ? selectedGroupSummary.meta.label : 'Нийт хөрөнгө'}
                  </span>
                  <span className="text-xl font-extrabold text-[#0B2240] dark:text-slate-100 font-mono tabular-nums">
                    {formatMntMillions(
                      selectedGroupSummary
                        ? selectedGroupSummary.totalValueMnt
                        : groupedUnits.totalValueMnt
                    )}{' '}
                    сая
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {formatInteger(
                      selectedGroupSummary
                        ? selectedGroupSummary.countedCount
                        : groupedUnits.totalCounted
                    )}{' '}
                    ш
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs">
                {groupedUnits.groups.map((grp) => (
                  <button
                    key={grp.groupType}
                    type="button"
                    onClick={() =>
                      setSelectedGroupType((prev) =>
                        prev === grp.groupType ? null : grp.groupType
                      )
                    }
                    className={`w-full flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded transition-colors cursor-pointer ${
                      selectedGroupType === grp.groupType
                        ? 'bg-white dark:bg-slate-900 border border-[#0B2240] dark:border-indigo-400'
                        : 'hover:bg-white/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                        style={{ backgroundColor: `#${grp.meta.accentHex}` }}
                      />
                      <span className="font-semibold text-[#0B2240] dark:text-slate-100">
                        {grp.meta.label} ({grp.items.length})
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-bold text-[#0B2240] dark:text-slate-100">
                      {formatMntMillions(grp.totalValueMnt)} сая ₮ ({grp.sharePercent.toFixed(1)}%)
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Horizontal Bar Chart for Units grouped by Цех / Хэлтэс / Алба */}
            <div className="lg:col-span-7 min-w-0 p-3.5 sm:p-5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                    Нэгж тус бүрийн нийт хөрөнгийн дүн (сая ₮)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Цех, Хэлтэс, Алба бүлгээр өнгөөр ялган харуулав
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                  {groupedUnits.groups.map((grp) => (
                    <span key={grp.groupType} className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-[2px]"
                        style={{ backgroundColor: `#${grp.meta.accentHex}` }}
                      />
                      {grp.meta.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={unitBarRows}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 6, bottom: 4 }}
                    barSize={18}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) => formatMntMillions(Number(v))}
                      tick={{ fontSize: 11, fill: axisTickFill }}
                      axisLine={{ stroke: axisLineStroke }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="code"
                      width={72}
                      tick={{ fontSize: 11, fill: yAxisTickFill, fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: cursorFill }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const row = payload[0].payload as (typeof unitBarRows)[number];
                        return (
                          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 shadow-lg text-xs space-y-1 max-w-[260px]">
                            <p className="font-bold text-[#0B2240] dark:text-slate-100">{row.fullName}</p>
                            <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              Бүлэг: {row.groupType} · {formatInteger(row.countedCount)} ш
                            </p>
                            <div className="pt-1 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums flex justify-between gap-4">
                              <span className="text-slate-600 dark:text-slate-300">Нийт өртөг:</span>
                              <span className="font-bold text-[#0B2240] dark:text-slate-100">
                                {formatMntMillions(row.totalValueMnt)} сая ₮ ({row.sharePct}%)
                              </span>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="totalValueMnt" name="Нийт хөрөнгө (сая ₮)" radius={[0, 4, 4, 0]}>
                      {unitBarRows.map((row) => (
                        <Cell key={row.id} fill={row.barColor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                {groupedUnits.groups.map((grp) => {
                  const isSelected = selectedGroupType === grp.groupType;
                  return (
                    <button
                      key={grp.groupType}
                      type="button"
                      onClick={() =>
                        setSelectedGroupType((prev) =>
                          prev === grp.groupType ? null : grp.groupType
                        )
                      }
                      className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#0B2240] dark:bg-indigo-600 text-white font-semibold'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {grp.meta.label} · {grp.sharePercent.toFixed(1)}% ({grp.items.length} нэгж)
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )
      ) : !hasData ? (
        <div className="py-12 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-500 dark:text-slate-400">
          “Тоо баримт бүртгэл” хэсэгт хөрөнгийн анхны өртөг болон элэгдлийн дүн оруулснаар диаграм харагдана.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
          {/* Left: Interactive Donut Chart */}
          <div className="lg:col-span-5 min-w-0 p-3.5 sm:p-5 border border-slate-200 dark:border-slate-700 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#C2410C] dark:text-orange-400 truncate">
                {activeCategory ? 'СОНГОСОН АНГИЛАЛ' : 'НИЙТ ДҮН'}
              </p>
              <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100 mt-0.5 line-clamp-1">
                {pieScope.title}
              </h3>
            </div>

            <div className="relative h-[230px] w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={92}
                    paddingAngle={2}
                    stroke={pieSliceStroke}
                    strokeWidth={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      `${formatMntMillions(Number(value) || 0)} сая ₮`,
                      String(name ?? ''),
                    ]}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Элэгдлийн түвшин</span>
                <span className="text-2xl font-extrabold text-[#C2410C] dark:text-orange-400 font-mono tabular-nums">
                  {pieScope.depPct.toFixed(1)}%
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {formatInteger(pieScope.count)} ш хөрөнгө
                </span>
              </div>
            </div>

            {/* Clean Unboxed Breakdown Rows */}
            <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0B2240] dark:bg-sky-400 shrink-0" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">Цэвэр үлдэгдэл өртөг</span>
                </div>
                <span className="font-mono tabular-nums font-bold text-[#0B2240] dark:text-sky-300">
                  {formatMntMillions(pieScope.net)} сая ₮ ({pieScope.netPct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EA580C] dark:bg-orange-400 shrink-0" />
                  <span className="font-medium text-slate-700 dark:text-slate-300">Хуримтлагдсан элэгдэл</span>
                </div>
                <span className="font-mono tabular-nums font-bold text-[#C2410C] dark:text-orange-400">
                  {formatMntMillions(pieScope.dep)} сая ₮ ({pieScope.depPct.toFixed(1)}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 pt-2 border-t border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <span>Анхны өртөг (Нийт)</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatMntMillions(pieScope.original)} сая ₮
                </span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Stacked Bar Chart by ТӨХ Category */}
          <div className="lg:col-span-7 min-w-0 p-3.5 sm:p-5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                  Хөрөнгийн ангилал тус бүрийн харьцаа (ТӨХ маягт)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {barMode === 'amount'
                    ? 'Нийт анхны өртөг доторх цэвэр үлдэгдэл ба элэгдлийн дүн (сая ₮)'
                    : 'Ангилал бүрийн элэгдэл ба цэвэр үлдэгдлийн 100% бүтэц'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[11.5px] font-medium">
                <span className="flex items-center gap-1.5 text-[#0B2240] dark:text-sky-300">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0B2240] dark:bg-sky-400" />
                  Үлдэгдэл өртөг
                </span>
                <span className="flex items-center gap-1.5 text-[#C2410C] dark:text-orange-400">
                  <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EA580C] dark:bg-orange-400" />
                  Хуримтлагдсан элэгдэл
                </span>
              </div>
            </div>

            <div className="h-[275px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={summary.rows}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
                  barSize={22}
                  onClick={(state) => {
                    const clickedIndex =
                      typeof state?.activeTooltipIndex === 'number'
                        ? state.activeTooltipIndex
                        : -1;
                    const clickedRow = summary.rows[clickedIndex];
                    if (clickedRow) {
                      setSelectedCatId((prev) =>
                        prev === clickedRow.id ? null : clickedRow.id
                      );
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                  <XAxis
                    type="number"
                    domain={barMode === 'percent' ? [0, 100] : [0, 'auto']}
                    tickFormatter={(v) =>
                      barMode === 'percent' ? `${v}%` : formatMntMillions(Number(v))
                    }
                    tick={{ fontSize: 11, fill: axisTickFill }}
                    axisLine={{ stroke: axisLineStroke }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={108}
                    tick={{ fontSize: 10.5, fill: yAxisTickFill, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: cursorFill }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const row = payload[0].payload as (typeof summary.rows)[number];
                      return (
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 shadow-lg text-xs space-y-1.5 max-w-[260px]">
                          <p className="font-bold text-[#0B2240] dark:text-slate-100">{row.fullName}</p>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {row.shortLabel} · {formatInteger(row.countedCount)} ш
                          </p>
                          <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 space-y-1 font-mono tabular-nums">
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-600 dark:text-slate-300">Анхны өртөг:</span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatMntMillions(row.originalCostMnt)} сая ₮
                              </span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-[#0B2240] dark:text-sky-300">Үлдэгдэл:</span>
                              <span className="font-bold text-[#0B2240] dark:text-sky-300">
                                {formatMntMillions(row.netBookValueMnt)} сая ({row.netPct}%)
                              </span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-[#C2410C] dark:text-orange-400">Элэгдэл:</span>
                              <span className="font-bold text-[#C2410C] dark:text-orange-400">
                                {formatMntMillions(row.accumulatedDepMnt)} сая ({row.depPct}%)
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey={barMode === 'percent' ? 'netPct' : 'netBookValueMnt'}
                    name="Үлдэгдэл өртөг"
                    stackId="cost"
                    radius={[0, 0, 0, 0]}
                    className="cursor-pointer"
                  >
                    {summary.rows.map((row) => (
                      <Cell
                        key={`net-${row.id}`}
                        fill={
                          !selectedCatId || selectedCatId === row.id
                            ? netColor
                            : isDark
                              ? '#334155'
                              : '#94A3B8'
                        }
                      />
                    ))}
                  </Bar>
                  <Bar
                    dataKey={barMode === 'percent' ? 'depPct' : 'accumulatedDepMnt'}
                    name="Хуримтлагдсан элэгдэл"
                    stackId="cost"
                    radius={[0, 4, 4, 0]}
                    className="cursor-pointer"
                  >
                    {summary.rows.map((row) => (
                      <Cell
                        key={`dep-${row.id}`}
                        fill={
                          !selectedCatId || selectedCatId === row.id
                            ? depColor
                            : isDark
                              ? '#475569'
                              : '#CBD5E1'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Interactive Category Selector Strip */}
            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
              {summary.rows.map((row) => {
                const isSelected = selectedCatId === row.id;
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() =>
                      setSelectedCatId((prev) => (prev === row.id ? null : row.id))
                    }
                    className={`px-2.5 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#0B2240] dark:bg-indigo-600 text-white font-semibold'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {row.shortLabel} · {row.depPct}%
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
