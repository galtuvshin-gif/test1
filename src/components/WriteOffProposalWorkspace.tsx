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
import { InventoryReportData, MasterAssetItem } from '../types/inventory';
import {
  formatExactMntFromMillions,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { WriteOffEditor } from './WriteOffEditor';
import {
  WRITEOFF_SLIDES_META,
  WriteOffSlideCanvas,
} from './WriteOffSlideCanvas';
import { SlideDeckShell } from './SlideDeckShell';
import { useSlideDeck } from '../hooks/useSlideDeck';
import { WriteOffActTemplate } from './PrintableActs';
import { useTheme } from '../hooks/useThemeMode';

export type WriteOffSubTab = 'registry' | 'act' | 'slides';

interface WriteOffProposalWorkspaceProps {
  data: InventoryReportData;
  subTab: WriteOffSubTab;
  onSubTabChange: (tab: WriteOffSubTab) => void;
  onChange: (next: InventoryReportData) => void;
  initialActId?: string | null;
  pendingAssetForCreate?: MasterAssetItem | null;
  onConsumePendingAsset?: () => void;
}

export const WriteOffProposalWorkspace: React.FC<WriteOffProposalWorkspaceProps> = ({
  data,
  subTab,
  onSubTabChange,
  onChange,
  initialActId = null,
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
    totalSlides: WRITEOFF_SLIDES_META.length,
    isActive: subTab === 'slides',
  });
  const [selectedActId, setSelectedActId] = useState<string | null>(initialActId);

  useEffect(() => {
    if (initialActId) setSelectedActId(initialActId);
  }, [initialActId]);

  const items = data.writeOffAssets || [];

  const chartData = useMemo(
    () =>
      items.map((item) => ({
        code: item.inventoryCode,
        name: item.name,
        original: item.originalCostMnt,
        net: item.netBookValueMnt,
        dep: Math.max(0, Number((item.originalCostMnt - item.netBookValueMnt).toFixed(8))),
      })),
    [items]
  );

  if (subTab === 'act') {
    return <WriteOffActTemplate data={data} initialSelectedId={selectedActId} />;
  }

  if (subTab === 'slides') {
    return (
      <SlideDeckShell
        slidesMeta={WRITEOFF_SLIDES_META}
        railTitle={`Актлах санал · ${WRITEOFF_SLIDES_META.length} слайд`}
        slideIndex={slideIndex}
        totalSlides={WRITEOFF_SLIDES_META.length}
        isFullscreen={isFullscreen}
        isAutoPlaying={isAutoPlaying}
        onSelectSlide={goToSlide}
        onPrev={goPrev}
        onNext={goNext}
        onReplay={replayAnimation}
        onToggleAutoPlay={toggleAutoPlay}
        onOpenFullscreen={() => setIsFullscreen(true)}
        onCloseFullscreen={() => setIsFullscreen(false)}
        fullscreenFooterLeft={
          <span>Үндсэн хөрөнгө актлах санал · {data.writeOffMeta.councilDate}</span>
        }
        renderCanvas={(fullscreenMode) => (
          <WriteOffSlideCanvas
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
      <div className="pb-4 sm:pb-5 border-b border-slate-200 dark:border-slate-700">
        <h1 className="text-lg sm:text-xl font-bold text-[#0B2240] dark:text-slate-100">
          Үндсэн хөрөнгө актлах санал ба Өмч хамгаалах зөвлөлийн материал
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
          Өмч хамгаалах байнгын зөвлөлийн хуралд танилцуулах актлах хөрөнгийн жагсаалт, фото баримт, шийдвэрийн санал бэлтгэнэ. (Тооллогын тайлангийн 11-р слайдтай автоматаар холбоотой)
        </p>
      </div>

      {/* Proposal Metadata */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
          Зөвлөлийн хуралдаан ба Баримт бичгийн мэдээлэл
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Хэлэлцүүлэх зөвлөл
            </label>
            <input
              type="text"
              value={data.writeOffMeta.councilName}
              onChange={(e) =>
                onChange({
                  ...data,
                  writeOffMeta: { ...data.writeOffMeta, councilName: e.target.value },
                })
              }
              className="w-full px-3 min-h-[38px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Хуралдааны огноо
            </label>
            <input
              type="text"
              value={data.writeOffMeta.councilDate}
              onChange={(e) =>
                onChange({
                  ...data,
                  writeOffMeta: { ...data.writeOffMeta, councilDate: e.target.value },
                })
              }
              className="w-full px-3 min-h-[38px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Үндэслэл тушаал
            </label>
            <input
              type="text"
              value={data.writeOffMeta.orderRef}
              onChange={(e) =>
                onChange({
                  ...data,
                  writeOffMeta: { ...data.writeOffMeta, orderRef: e.target.value },
                })
              }
              className="w-full px-3 min-h-[38px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Актлах саналын ерөнхий үндэслэл
            </label>
            <textarea
              rows={2}
              value={data.writeOffMeta.proposalSummary}
              onChange={(e) =>
                onChange({
                  ...data,
                  writeOffMeta: { ...data.writeOffMeta, proposalSummary: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded"
            />
          </div>
        </div>
      </section>

      {/* Recharts Write-Off Original vs Net Chart */}
      {chartData.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3.5 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                Актлах саналтай хөрөнгө тус бүрийн элэгдэл ба үлдэгдэл өртөг (сая ₮)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Хөрөнгө бүрийн анхны өртөг доторх элэгдсэн дүн болон үлдэгдэл өртгийг харуулна.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-[#C2410C] dark:text-orange-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EA580C] dark:bg-orange-400" />
                Элэгдсэн өртөг
              </span>
              <span className="flex items-center gap-1.5 text-[#0B2240] dark:text-sky-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0B2240] dark:bg-sky-400" />
                Үлдэгдэл өртөг
              </span>
            </div>
          </div>
          <div className="w-full">
            <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 26 + 44)}>
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={gridStroke} />
                <XAxis type="number" tick={{ fontSize: 11, fill: tickFill }} />
                <YAxis
                  type="category"
                  dataKey="code"
                  width={120}
                  tick={{ fontSize: 11, fill: yTickFill, fontWeight: 600 }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                  formatter={(value: unknown, name: unknown) => {
                    const v = Number(value) || 0;
                    return [
                      `${formatExactMntFromMillions(v)} (${formatSmartMntMillions(v)} сая ₮)`,
                      name === 'dep' ? 'Элэгдсэн өртөг' : 'Үлдэгдэл өртөг',
                    ];
                  }}
                />
                <Bar dataKey="dep" stackId="wo" fill={depColor} barSize={14} />
                <Bar dataKey="net" stackId="wo" fill={netColor} radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Reused Unified Write-off Items Editor */}
      <WriteOffEditor
        data={data}
        onChange={onChange}
        hideHeader
        pendingAssetForCreate={pendingAssetForCreate}
        onConsumePendingAsset={onConsumePendingAsset}
        onOpenAct={(itemId) => {
          setSelectedActId(itemId);
          onSubTabChange('act');
        }}
      />
    </div>
  );
};
