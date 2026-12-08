import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, CheckCircle2, ChevronLeft, ChevronRight, List, LayoutGrid } from 'lucide-react';
import { InventoryReportData } from '../types/inventory';
import {
  DMP_IMAGES,
  formatExactMntFromMillions,
  formatInteger,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { DmpBrandMark, SlideImage } from './DmpBrandMark';
import { getDepartmentIdentity } from '../utils/departmentTheme';
import { getNormalizedAssetPhotos } from '../utils/imageUtils';
import {
  AnimatedBar,
  AnimatedNumber,
  EASE_OUT_EXPO,
  REDUCED_SLIDE_VARIANTS,
  SLIDE_MORPH_VARIANTS,
  useSlideAnim,
} from './SlideMotion';
import { useSlideScale } from '../hooks/useSlideDeck';

export const WRITEOFF_SLIDES_META = [
  { index: 0, code: '01', title: 'Нүүр хуудас', subtitle: 'Актлах саналтай хөрөнгийн танилцуулга' },
  { index: 1, code: '02', title: 'Нэгдсэн дүн & Шийдвэрийн санал', subtitle: 'Цех ба устгах/ашиглах чиглэлийн бүтэц' },
  { index: 2, code: '03', title: 'Фото баримт & Техникийн дүгнэлт', subtitle: 'Хөрөнгийн код, өртөг ба зурагтай жагсаалт' },
  { index: 3, code: '04', title: 'Зөвлөлийн шийдвэр & Гарын үсэг', subtitle: 'Өмч хамгаалах байнгын зөвлөлд өргөн барих' },
];

interface WriteOffSlideCanvasProps {
  data: InventoryReportData;
  slideIndex: number;
  direction?: number;
  animationKey: number;
  isFullscreen?: boolean;
}

export const WriteOffSlideCanvas: React.FC<WriteOffSlideCanvasProps> = ({
  data,
  slideIndex,
  direction = 1,
  animationKey,
  isFullscreen = false,
}) => {
  const { containerRef, scale } = useSlideScale(isFullscreen);
  const [pageIndex, setPageIndex] = useState<number>(0);
  const [slide3Mode, setSlide3Mode] = useState<'table' | 'cards'>('cards');
  const { prefersReducedMotion, rise, slideX, pop, lineX, lineY } = useSlideAnim();

  const items = data.writeOffAssets || [];
  const totalPages = Math.max(1, Math.ceil(items.length / 4));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pagedItems = items.slice(safePageIndex * 4, safePageIndex * 4 + 4);
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalOrig = items.reduce((s, i) => s + i.originalCostMnt, 0);
  const totalNet = items.reduce((s, i) => s + i.netBookValueMnt, 0);
  const totalDep = Math.max(0, totalOrig - totalNet);
  const withPhotos = items.filter((i) => getNormalizedAssetPhotos(i).length > 0).length;

  const byDisposal = Object.entries(
    items.reduce<Record<string, { count: number; orig: number; net: number }>>((acc, item) => {
      const key = item.disposalMethod || 'Шууд актлах / Устгах';
      if (!acc[key]) acc[key] = { count: 0, orig: 0, net: 0 };
      acc[key].count += item.quantity;
      acc[key].orig += item.originalCostMnt;
      acc[key].net += item.netBookValueMnt;
      return acc;
    }, {})
  );

  const byDepartment = Object.entries(
    items.reduce<Record<string, { count: number; orig: number }>>((acc, item) => {
      const code = getDepartmentIdentity(item.department).code;
      if (!acc[code]) acc[code] = { count: 0, orig: 0 };
      acc[code].count += item.quantity;
      acc[code].orig += item.originalCostMnt;
      return acc;
    }, {})
  ).sort((a, b) => b[1].orig - a[1].orig);

  const renderHeaderBar = (sectionNum: string, title: string, kicker: string) => (
    <div className="bg-white border-b border-slate-200 shrink-0">
      <motion.div
        {...lineX(0.04)}
        style={{ transformOrigin: 'left center' }}
        className="w-full h-[3px] flex"
      >
        <div className="w-[82%] h-full bg-[#0B2240]" />
        <div className="w-[18%] h-full bg-[#EA580C]" />
      </motion.div>
      <div className="px-14 pt-5 pb-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <motion.span
            {...pop(0.05)}
            className="text-[30px] font-mono font-extrabold tracking-tight text-slate-300 leading-none select-none shrink-0"
          >
            {sectionNum}
          </motion.span>
          <motion.span
            {...lineY(0.1)}
            style={{ transformOrigin: 'top center' }}
            aria-hidden="true"
            className="w-[2px] h-9 bg-[#EA580C] shrink-0"
          />
          <div className="min-w-0">
            <motion.p
              {...slideX(0.08, -10)}
              className="text-[11px] font-mono font-bold tracking-wider uppercase text-[#C2410C] mb-0.5"
            >
              {kicker}
            </motion.p>
            <motion.h2
              {...rise(0.12, 10)}
              className="text-[23px] font-bold tracking-tight text-[#0B2240] leading-snug"
            >
              {title}
            </motion.h2>
          </div>
        </div>
        <motion.div {...rise(0.1, 8)} className="flex items-center gap-3 shrink-0">
          <DmpBrandMark variant="dark" size="sm" />
          <span aria-hidden="true" className="text-slate-300">|</span>
          <span className="text-[11.5px] font-mono text-slate-500">
            {data.meta.orderNumber} · ТӨ-12
          </span>
        </motion.div>
      </div>
    </div>
  );

  const renderFooterBar = (pageNum: string) => (
    <div className="mt-auto px-14 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between text-[11.5px] text-slate-500 shrink-0">
      <div className="flex items-center gap-2.5">
        <span className="font-semibold text-[#0B2240]">{data.meta.companyName}</span>
        <span aria-hidden="true">·</span>
        <span>Өмч хамгаалах байнгын зөвлөлд оруулах актлах санал</span>
      </div>
      <div className="flex items-center gap-4 font-mono tabular-nums">
        <span>{data.writeOffMeta.councilDate}</span>
        <span className="text-[#0B2240] font-bold">{pageNum} / 04</span>
      </div>
    </div>
  );

  const renderSlideContent = () => {
    switch (slideIndex) {
      case 0:
        return (
          <div className="relative w-full h-full flex flex-col justify-between bg-[#07162B] text-white overflow-hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 1.09, opacity: 0.25 }}
              animate={{ scale: 1, opacity: 0.4 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 1.45, ease: EASE_OUT_EXPO }
              }
              className="absolute inset-0"
            >
              <SlideImage
                src={DMP_IMAGES.steelHero}
                alt="Гангийн үйлдвэрийн тоног төхөөрөмж"
                className="w-full h-full object-cover"
              />
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-r from-[#061326]/96 via-[#0B2240]/88 to-[#061326]/65" />

            <motion.div
              {...lineX(0.04)}
              style={{ transformOrigin: 'left center' }}
              className="relative z-20 w-full h-1.5 flex"
            >
              <div className="w-[75%] h-full bg-[#0B2240]" />
              <div className="w-[25%] h-full bg-[#EA580C]" />
            </motion.div>

            <motion.div
              {...rise(0.06, 8)}
              className="relative z-10 flex items-center justify-between px-14 pt-8"
            >
              <div className="flex items-center gap-4">
                <DmpBrandMark variant="light" size="lg" />
                <div>
                  <p className="text-[15px] font-bold tracking-wide text-white">
                    {data.meta.companyName}
                  </p>
                  <p className="text-[13px] text-orange-300 font-semibold">
                    ГАНГИЙН ҮЙЛДВЭР · ҮНДСЭН ХӨРӨНГӨ АКТЛАХ САНАЛ
                  </p>
                </div>
              </div>
              <div className="text-right font-mono text-[13px] text-slate-300 tabular-nums">
                <p>{data.meta.orderNumber} дүгээр тушаал ({data.meta.orderDate})</p>
                <p className="text-orange-300">Хуралдаан: {data.writeOffMeta.councilDate}</p>
              </div>
            </motion.div>

            <div className="relative z-10 px-14 max-w-[980px]">
              <motion.div
                {...lineX(0.12)}
                style={{ transformOrigin: 'left center' }}
                className="w-16 h-1 bg-[#EA580C] mb-4"
              />
              <motion.p {...slideX(0.16, -12)} className="text-[14px] font-medium text-orange-300 mb-3">
                {data.writeOffMeta.orderRef}
              </motion.p>
              <motion.h1
                {...rise(0.2, 20)}
                className="text-[44px] font-extrabold leading-[1.12] tracking-tight text-white mb-4"
                style={{ textWrap: 'balance' }}
              >
                Үндсэн хөрөнгө актлах санал ба Техникийн дүгнэлт
              </motion.h1>
              <motion.p {...rise(0.26, 12)} className="text-[17px] leading-relaxed text-slate-200 max-w-[840px]">
                {data.writeOffMeta.proposalSummary}
              </motion.p>
            </div>

            <motion.div
              {...rise(0.32, 12)}
              className="relative z-10 px-14 pb-9 pt-5 border-t border-white/15 bg-[#061326]/75 grid grid-cols-4 gap-6"
            >
              <div>
                <p className="text-[11px] text-slate-400 mb-1">АКТЛАХ САНАЛ</p>
                <p className="text-[21px] font-extrabold font-mono tabular-nums text-white">
                  {items.length} нэр (
                  <AnimatedNumber
                    value={totalQty}
                    formatter={(v) => `${formatInteger(Math.round(v))} ш`}
                    delayMs={260}
                  />
                  )
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 mb-1">АНХНЫ ӨРТӨГ</p>
                <p className="text-[21px] font-extrabold font-mono tabular-nums text-white">
                  <AnimatedNumber
                    value={totalOrig}
                    formatter={(v) => formatExactMntFromMillions(v)}
                    delayMs={300}
                  />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 mb-1">ҮЛДЭГДЭЛ ӨРТӨГ</p>
                <p className="text-[21px] font-extrabold font-mono tabular-nums text-orange-300">
                  <AnimatedNumber
                    value={totalNet}
                    formatter={(v) => formatExactMntFromMillions(v)}
                    delayMs={340}
                  />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 mb-1">ФОТО БАРИМТ</p>
                <p className="text-[21px] font-extrabold font-mono tabular-nums text-emerald-300">
                  {withPhotos} / {items.length} зураг
                </p>
              </div>
            </motion.div>
          </div>
        );

      case 1:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '02',
              'Актлах саналын нэгдсэн дүн ба Шийдвэрийн чиглэл',
              'ӨМЧ ХАМГААЛАХ БАЙНГЫН ЗӨВЛӨЛД ТАНИЛЦУУЛАХ ТОВЧОО'
            )}
            <div className="flex-1 px-14 py-6 grid grid-cols-12 gap-7 items-stretch">
              <div className="col-span-5 flex flex-col justify-between gap-3.5">
                {[
                  {
                    label: 'Актлах саналтай нийт хөрөнгө',
                    raw: totalQty,
                    fmt: (v: number) => `${formatInteger(Math.round(v))} ш (${items.length} төрөл)`,
                    sub: 'Тооллогын үед актлах саналд орсон',
                    accent: '#0B2240',
                  },
                  {
                    label: 'Анхны өртөг (Дансны үнэ)',
                    raw: totalOrig,
                    fmt: (v: number) => formatExactMntFromMillions(v),
                    sub: `${formatSmartMntMillions(totalOrig)} сая ₮`,
                    accent: '#0B2240',
                  },
                  {
                    label: 'Хуримтлагдсан элэгдэл',
                    raw: totalDep,
                    fmt: (v: number) => formatExactMntFromMillions(v),
                    sub: `${formatSmartMntMillions(totalDep)} сая ₮ (${totalOrig > 0 ? ((totalDep / totalOrig) * 100).toFixed(1) : '0.0'}%)`,
                    accent: '#475569',
                  },
                  {
                    label: 'Цэвэр үлдэгдэл өртөг (NBV)',
                    raw: totalNet,
                    fmt: (v: number) => formatExactMntFromMillions(v),
                    sub: `${formatSmartMntMillions(totalNet)} сая ₮`,
                    accent: '#EA580C',
                  },
                ].map((k, idx) => (
                  <motion.div
                    key={k.label}
                    {...slideX(0.08 + idx * 0.06, -16)}
                    className="px-4 py-3 bg-[#F8FAFC] border border-slate-200 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <p className="text-[11.5px] text-slate-500">{k.label}</p>
                    <p
                      className="text-[22px] font-extrabold font-mono tabular-nums mt-0.5 leading-tight"
                      style={{ color: k.accent }}
                    >
                      <AnimatedNumber
                        value={k.raw}
                        formatter={k.fmt}
                        delayMs={180 + idx * 55}
                      />
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">{k.sub}</p>
                  </motion.div>
                ))}
              </div>

              <div className="col-span-7 flex flex-col justify-between gap-3.5">
                <motion.div
                  {...rise(0.14, 12)}
                  className="p-4 border border-slate-200 bg-[#F8FAFC] space-y-2.5"
                >
                  <p className="text-[13.5px] font-bold text-[#0B2240]">
                    Байршил / Цех тус бүрээрх актлах саналын задаргаа
                  </p>
                  <div className="grid grid-cols-2 gap-x-5 gap-y-2">
                    {byDepartment.map(([deptCode, stat], idx) => {
                      const pct = totalOrig > 0 ? (stat.orig / totalOrig) * 100 : 0;
                      return (
                        <div key={deptCode} className="space-y-1">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-bold text-[#0B2240]">
                              {deptCode} ({stat.count} ш)
                            </span>
                            <span className="font-mono tabular-nums text-slate-700">
                              {formatExactMntFromMillions(stat.orig)} ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-slate-200 overflow-hidden">
                            <AnimatedBar
                              percent={Math.max(4, pct)}
                              colorHex="#EA580C"
                              delay={0.26 + idx * 0.045}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>

                <motion.div
                  {...rise(0.24, 12)}
                  className="p-4 border border-slate-200 bg-[#F8FAFC] space-y-2"
                >
                  <p className="text-[13px] font-bold text-[#0B2240]">
                    Актласны дараах шийдвэрлэх хэлбэр
                  </p>
                  {byDisposal.map(([method, stat]) => {
                    const pct = totalOrig > 0 ? (stat.orig / totalOrig) * 100 : 0;
                    return (
                      <div key={method} className="flex items-center justify-between text-[12px]">
                        <span className="font-semibold text-[#0B2240]">{method}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {stat.count} ш ·{' '}
                          <strong className="text-[#0B2240]">
                            {formatExactMntFromMillions(stat.orig)}
                          </strong>{' '}
                          ({pct.toFixed(1)}%)
                        </span>
                      </div>
                    );
                  })}
                </motion.div>

                <motion.div
                  {...rise(0.32, 10)}
                  className="p-4 border border-slate-200 bg-white"
                >
                  <p className="text-[12.5px] font-bold text-[#0B2240] mb-1">
                    {data.writeOffMeta.councilName}
                  </p>
                  <p className="text-[12px] text-slate-600 leading-relaxed">
                    {data.writeOffMeta.proposalSummary}
                  </p>
                </motion.div>
              </div>
            </div>
            {renderFooterBar('02')}
          </div>
        );

      case 2:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '03',
              'Актлах хөрөнгийн фото баримт ба Техникийн дүгнэлт',
              `НИЙТ ${items.length} ХӨРӨНГӨ · ${formatExactMntFromMillions(totalOrig)}`
            )}
            <div className="flex-1 px-14 py-4 flex flex-col justify-between gap-2.5 min-h-0">
              {/* Interactive sub-toolbar for navigating all rows */}
              <div className="flex items-center justify-between text-[11.5px] shrink-0">
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded">
                  <button
                    type="button"
                    onClick={() => setSlide3Mode('cards')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded cursor-pointer ${
                      slide3Mode === 'cards'
                        ? 'bg-[#0B2240] text-white font-semibold'
                        : 'text-slate-600 hover:text-[#0B2240]'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    Фото карт ({safePageIndex + 1}/{totalPages})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlide3Mode('table')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded cursor-pointer ${
                      slide3Mode === 'table'
                        ? 'bg-[#0B2240] text-white font-semibold'
                        : 'text-slate-600 hover:text-[#0B2240]'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    Бүх {items.length} мөр хүснэгтээр
                  </button>
                </div>

                {slide3Mode === 'cards' && totalPages > 1 && (
                  <div className="inline-flex items-center gap-1.5 font-mono">
                    <button
                      type="button"
                      onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                      disabled={safePageIndex === 0}
                      className="px-2 py-1 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2 text-slate-600 font-semibold tabular-nums">
                      {safePageIndex * 4 + 1}–{Math.min((safePageIndex + 1) * 4, items.length)} /{' '}
                      {items.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={safePageIndex >= totalPages - 1}
                      className="px-2 py-1 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {slide3Mode === 'table' ? (
                <motion.div
                  {...rise(0.08, 10)}
                  className="flex-1 border border-slate-200 overflow-hidden bg-white"
                >
                  <table className="w-full text-left border-collapse text-[10.5px]">
                    <thead>
                      <tr className="bg-[#0B2240] text-white font-semibold">
                        <th className="py-1.5 px-2 text-center w-8">№</th>
                        <th className="py-1.5 px-2">Хөрөнгийн нэр</th>
                        <th className="py-1.5 px-2 w-20">Байршил</th>
                        <th className="py-1.5 px-2 w-28">Хөрөнгийн дугаар</th>
                        <th className="py-1.5 px-2 w-24">Бүртгэлийн №</th>
                        <th className="py-1.5 px-2 w-24">Аш. орсон</th>
                        <th className="py-1.5 px-2 text-right w-10">Тоо</th>
                        <th className="py-1.5 px-2 text-right w-28">Анхны өртөг, ₮</th>
                        <th className="py-1.5 px-2 w-20">Санал</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {items.slice(0, 17).map((item, idx) => {
                        const deptTheme = getDepartmentIdentity(item.department);
                        return (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="py-1 px-2 text-center font-mono text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-1 px-2 font-semibold text-[#0B2240] truncate max-w-[360px]">
                              {item.name}
                            </td>
                            <td className="py-1 px-2 font-mono font-bold text-[#0B2240]">
                              {deptTheme.code}
                            </td>
                            <td className="py-1 px-2 font-mono text-slate-700">
                              {item.inventoryCode}
                            </td>
                            <td className="py-1 px-2 font-mono text-slate-600">
                              {item.registrationNo || '—'}
                            </td>
                            <td className="py-1 px-2 font-mono text-slate-500">
                              {item.commissionedYear}
                            </td>
                            <td className="py-1 px-2 text-right font-mono tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="py-1 px-2 text-right font-mono tabular-nums font-bold text-[#0B2240]">
                              {formatExactMntFromMillions(item.originalCostMnt)}
                            </td>
                            <td className="py-1 px-2 text-[#C2410C] font-semibold">Актлах</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </motion.div>
              ) : (
                <div className="grid grid-cols-2 grid-rows-2 gap-4 flex-1 min-h-0">
                  {pagedItems.map((item, idx) => {
                    const deptTheme = getDepartmentIdentity(item.department);
                    const primaryPhoto = getNormalizedAssetPhotos(item)[0];
                    return (
                      <motion.div
                        key={item.id}
                        {...pop(0.1 + idx * 0.06)}
                        className="border border-slate-200 overflow-hidden bg-[#F8FAFC] flex gap-4 p-3.5 items-stretch transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="w-[165px] h-full overflow-hidden border border-slate-200 bg-white flex items-center justify-center shrink-0">
                          {primaryPhoto ? (
                            <img
                              src={primaryPhoto}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-center px-3 text-slate-400">
                              <Camera className="w-7 h-7 mx-auto mb-1 opacity-70" />
                              <p className="text-[10.5px]">Зураг хавсаргаагүй</p>
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-mono text-[11px] font-bold text-[#C2410C]">
                                {item.inventoryCode} · {item.registrationNo || ''}
                              </span>
                              <span
                                style={{ color: `#${deptTheme.textHex}` }}
                                className="text-[10.5px] font-mono font-bold"
                              >
                                {deptTheme.code}
                              </span>
                            </div>
                            <h3 className="text-[14px] font-bold text-[#0B2240] leading-snug line-clamp-2">
                              {item.name}
                            </h3>
                            <p className="text-[11px] font-semibold text-slate-700 mt-1">
                              Санал: {item.disposalMethod || 'Шууд актлах / Устгах'} ·{' '}
                              {item.custodianName || ''}
                            </p>
                            <p className="text-[11px] text-slate-600 leading-snug mt-1 line-clamp-2">
                              {item.reason}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span className="text-slate-500">
                              {item.commissionedYear} · {item.quantity} ш
                            </span>
                            <span className="font-bold text-[#0B2240]">
                              {formatExactMntFromMillions(item.originalCostMnt)} / Үлд:{' '}
                              {formatExactMntFromMillions(item.netBookValueMnt)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
            {renderFooterBar('03')}
          </div>
        );

      case 3:
      default:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '04',
              'Зөвлөлийн шийдвэрийн төсөл ба Баталгаажуулалт',
              'ДАРААГИЙН АРГА ХЭМЖЭЭ БА ГАРЫН ҮСЭГ'
            )}
            <div className="flex-1 px-14 py-7 flex flex-col justify-between gap-6">
              <div className="grid grid-cols-3 gap-5">
                {[
                  {
                    step: '01',
                    title: 'Данснаас хасах зөвшөөрөл',
                    desc: `${items.length} нэр төрлийн ${formatInteger(totalQty)} ш үндсэн хөрөнгийг акталж бүртгэлээс хасах шийдвэр гаргах.`,
                  },
                  {
                    step: '02',
                    title: 'Хаягдал төмөр & Сэлбэг',
                    desc: 'Дахин ашиглагдах сэлбэгийг ЗҮА агуулахад, металл хаягдлыг ТБЦ-ийн хаягдал төмрийн овоолгод жинлэн тушаах.',
                  },
                  {
                    step: '03',
                    title: 'ТӨХ системд бүртгэх',
                    desc: 'Өмч хамгаалах зөвлөлийн тогтоол болон ТӨ-9/10/акт баримтыг ТӨБЗГ-ын цахим системд хавсаргах.',
                  },
                ].map((box, idx) => (
                  <motion.div
                    key={box.step}
                    {...pop(0.1 + idx * 0.08)}
                    className="p-5 bg-[#F8FAFC] border border-slate-200 space-y-2 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center gap-2 text-[#C2410C] font-mono text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>ШИЙДВЭР {box.step}</span>
                    </div>
                    <h3 className="text-[16px] font-bold text-[#0B2240]">{box.title}</h3>
                    <p className="text-[13px] text-slate-600 leading-relaxed">{box.desc}</p>
                  </motion.div>
                ))}
              </div>

              <motion.div
                {...rise(0.32, 12)}
                className="p-6 border border-slate-200 bg-[#0B2240] text-white grid grid-cols-3 gap-8"
              >
                <div className="pt-2 border-t border-white/20">
                  <p className="text-[11px] font-mono text-slate-300 mb-1">САНАЛ ОРУУЛСАН</p>
                  <p className="text-[15px] font-bold">{data.meta.storekeeperName}</p>
                  <p className="text-[12.5px] text-slate-300">{data.meta.storekeeperTitle}</p>
                </div>
                <div className="pt-2 border-t border-white/20">
                  <p className="text-[11px] font-mono text-slate-300 mb-1">ХЯНАСАН</p>
                  <p className="text-[15px] font-bold">{data.meta.plantDirector}</p>
                  <p className="text-[12.5px] text-slate-300">{data.meta.chiefAccountant}</p>
                </div>
                <div className="pt-2 border-t border-orange-400/60 text-right">
                  <p className="text-[11px] font-mono text-orange-300 mb-1">ХЭЛЭЛЦЭХ ЗӨВЛӨЛ</p>
                  <p className="text-[15px] font-bold">{data.meta.commissionChair}</p>
                  <p className="text-[12.5px] text-orange-200">{data.writeOffMeta.councilDate}</p>
                </div>
              </motion.div>
            </div>
            {renderFooterBar('04')}
          </div>
        );
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-video overflow-hidden bg-[#061326] ${
        isFullscreen ? 'rounded-none' : 'rounded-lg border border-slate-200 shadow-sm'
      }`}
    >
      <AnimatePresence mode="sync" initial={false} custom={direction}>
        <motion.div
          key={`${slideIndex}-${animationKey}`}
          custom={direction}
          variants={prefersReducedMotion ? REDUCED_SLIDE_VARIANTS : SLIDE_MORPH_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          transition={
            prefersReducedMotion
              ? { duration: 0.16 }
              : {
                  x: { duration: 0.56, ease: EASE_OUT_EXPO },
                  scale: { duration: 0.62, ease: EASE_OUT_EXPO },
                  opacity: { duration: 0.44, ease: 'easeOut' },
                  filter: { duration: 0.45, ease: 'easeOut' },
                }
          }
          className="absolute inset-0 w-full h-full overflow-hidden shadow-[-16px_0_40px_rgba(6,19,38,0.34)]"
        >
          <div
            style={{
              width: 1280,
              height: 720,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className="overflow-hidden"
          >
            {renderSlideContent()}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
