import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { InventoryReportData } from '../types/inventory';
import {
  DEFAULT_ACCOUNTANT_REPORT,
  DMP_IMAGES,
  SLIDES_META,
  findMatchingSubGroup,
  formatExactMnt,
  formatExactMntFromMillions,
  formatInteger,
  formatMntMillions,
  formatQty,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { DmpBrandMark, SlideImage } from './DmpBrandMark';
import {
  getDepartmentIdentity,
  groupDepartmentsByUnitType,
} from '../utils/departmentTheme';
import { getNormalizedAssetPhotos } from '../utils/imageUtils';
import {
  AnimatedBar,
  AnimatedNumber,
  AnimatedRadialRing,
  EASE_OUT_EXPO,
  REDUCED_SLIDE_VARIANTS,
  SLIDE_MORPH_VARIANTS,
  useSlideAnim,
} from './SlideMotion';
import { useSlideScale } from '../hooks/useSlideDeck';

interface SlideCanvasProps {
  data: InventoryReportData;
  slideIndex: number;
  direction?: number;
  animationKey: number;
  isFullscreen?: boolean;
}

export const SlideCanvas: React.FC<SlideCanvasProps> = ({
  data,
  slideIndex,
  direction = 1,
  animationKey,
  isFullscreen = false,
}) => {
  const { containerRef, scale } = useSlideScale(isFullscreen);
  const [woPage, setWoPage] = useState<number>(0);
  const { prefersReducedMotion, rise, slideX, pop, lineX, lineY } = useSlideAnim();

  const acc = data.accountantReport ?? DEFAULT_ACCOUNTANT_REPORT;
  const bs = acc.balanceSheet;
  const rec = acc.reconciliation;
  const zero = acc.zeroNbvStudy;
  const merges =
    acc.buildingMergeProposals && acc.buildingMergeProposals.length > 0
      ? acc.buildingMergeProposals
      : [acc.buildingMergeProposal];
  const splitStudy =
    acc.equipmentSplitStudy ?? DEFAULT_ACCOUNTANT_REPORT.equipmentSplitStudy!;

  const depSharePct =
    bs.originalCostMnt > 0 ? (bs.accumulatedDepMnt / bs.originalCostMnt) * 100 : 0;
  const nbvSharePct = Math.max(0, 100 - depSharePct);
  const recPctByCost =
    rec.bookCostMnt > 0 ? (rec.countedCostMnt / rec.bookCostMnt) * 100 : 100;

  const renderHeaderBar = (sectionNum: string, title: string, kicker: string) => (
    <div className="bg-white border-b border-slate-200 shrink-0 relative">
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
          <DmpBrandMark variant="dark" size="md" />
          <span aria-hidden="true" className="text-slate-300">|</span>
          <span className="text-[11.5px] font-mono text-slate-500">
            {data.meta.orderNumber} · {bs.asOfDate}
          </span>
        </motion.div>
      </div>
    </div>
  );

  const totalSlidesCode = String(SLIDES_META.length).padStart(2, '0');

  const renderFooterBar = (pageNum: string) => (
    <div className="mt-auto px-14 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between text-[11.5px] text-slate-500 shrink-0">
      <div className="flex items-center gap-2.5">
        <span className="font-semibold text-[#0B2240]">{data.meta.companyName}</span>
        <span aria-hidden="true">·</span>
        <span>Гангийн үйлдвэр</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">{data.meta.orderNumber}</span>
      </div>
      <div className="flex items-center gap-4 font-mono tabular-nums">
        <span>{data.meta.presentedDate}</span>
        <span className="text-[#0B2240] font-bold">
          {pageNum} / {totalSlidesCode}
        </span>
      </div>
    </div>
  );

  const renderSlideContent = () => {
    switch (slideIndex) {
      // SLIDE 01: ASYMMETRIC ARCHITECTURAL COVER
      case 0:
        return (
          <div className="relative w-full h-full flex flex-col justify-between bg-[#07162B] text-white overflow-hidden">
            <div className="flex-1 grid grid-cols-12 min-h-0">
              {/* Left 62% Editorial Canvas */}
              <div className="col-span-8 flex flex-col justify-between px-14 py-10 relative z-10 bg-gradient-to-br from-[#061326] via-[#0B2240] to-[#0A1E38]">
                <motion.div {...rise(0.05, 8)} className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <DmpBrandMark variant="light" size="lg" />
                    <div>
                      <p className="text-[14px] font-bold tracking-wide text-white">
                        {data.meta.companyName}
                      </p>
                      <p className="text-[11.5px] text-orange-300 font-medium">
                        {data.meta.plantScope}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <div className="my-auto py-4 max-w-[720px]">
                  <motion.div
                    {...lineX(0.12)}
                    style={{ transformOrigin: 'left center' }}
                    className="w-16 h-[3px] bg-[#EA580C] mb-4"
                  />
                  <motion.p
                    {...slideX(0.15, -14)}
                    className="text-[12px] font-mono tracking-wider uppercase text-orange-300 mb-3"
                  >
                    {data.meta.orderDate} · {data.meta.orderNumber} тоот тушаал · {data.meta.inventoryPeriod}
                  </motion.p>
                  <motion.h1
                    {...rise(0.2, 22)}
                    className="text-[42px] font-extrabold leading-[1.12] tracking-tight text-white mb-4"
                  >
                    {data.meta.reportTitle}
                  </motion.h1>
                  <motion.p
                    {...rise(0.28, 14)}
                    className="text-[16px] font-medium text-slate-200 mb-6"
                  >
                    {data.meta.reportSubtitle}
                  </motion.p>

                  <motion.div
                    {...rise(0.34, 10)}
                    className="pt-4 border-t border-white/15 text-[12.5px] text-slate-300 leading-relaxed"
                  >
                    {acc.accountClassifications.join(' · ')}
                  </motion.div>
                </div>

                <motion.div {...rise(0.4, 8)} className="text-[12px] font-mono text-slate-400">
                  {acc.commissionCount} хүний комисс · {rec.accountTypesCount} төрлийн данс · 100% QR & баримтжуулалт
                </motion.div>
              </div>

              {/* Right 38% Full-Bleed Architectural Media Frame (Preserving Exact Photo) */}
              <div className="col-span-4 relative border-l-2 border-[#EA580C] overflow-hidden">
                <motion.div
                  initial={prefersReducedMotion ? false : { scale: 1.09, opacity: 0.78 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 1.4, ease: EASE_OUT_EXPO }
                  }
                  className="w-full h-full"
                >
                  <SlideImage
                    src={DMP_IMAGES.steelHero}
                    alt="Дарханы Төмөрлөгийн Үйлдвэр ХХК - Гангийн үйлдвэр"
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#061326] via-[#061326]/35 to-transparent" />
                <motion.div
                  {...rise(0.32, 16)}
                  className="absolute bottom-8 left-7 right-7 pt-4 border-t border-white/25"
                >
                  <p className="text-[11px] font-mono uppercase text-orange-300">
                    НББ-ийн {bs.asOfDate}-ний дансны үлдэгдэл
                  </p>
                  <p className="text-[28px] font-extrabold text-white font-mono tabular-nums mt-1 leading-tight">
                    <AnimatedNumber
                      value={bs.originalCostMnt / 1_000_000}
                      formatter={(v) => `${formatMntMillions(v)} сая ₮`}
                      delayMs={240}
                    />
                  </p>
                  <p className="text-[12.5px] text-slate-200 font-mono tabular-nums mt-1">
                    <AnimatedNumber
                      value={bs.totalQty}
                      formatter={(v) => `${formatQty(v)} тоо хэмжээ (Анхны өртөг)`}
                      delayMs={280}
                    />
                  </p>
                </motion.div>
              </div>
            </div>

            {/* Bottom Official Sign-Off Strip */}
            <motion.div
              {...rise(0.38, 12)}
              className="relative z-10 px-14 py-4 border-t border-white/15 bg-[#050F1E] grid grid-cols-4 gap-6 shrink-0"
            >
              <div>
                <p className="text-[10.5px] text-slate-400">Тайлан боловсруулсан</p>
                <p className="text-[14px] font-bold text-white mt-0.5">С.Халиун</p>
                <p className="text-[11.5px] text-slate-300">Тооллогын нарийн бичиг</p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-400">Хянасан</p>
                <p className="text-[14px] font-bold text-white mt-0.5">Г.Мөнгөнцоож</p>
                <p className="text-[11.5px] text-slate-300">Комиссын ахлах · Үйлдвэрийн дарга</p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-400">Бүрэлдэхүүн</p>
                <p className="text-[14px] font-bold text-white font-mono tabular-nums mt-0.5">
                  {acc.commissionCount} хүн (Хавсралт 1)
                </p>
                <p className="text-[11.5px] text-slate-300">Цех, нэгжийн удирдлага, ИТА</p>
              </div>
              <div className="text-right">
                <p className="text-[10.5px] text-slate-400">Тайлангийн огноо</p>
                <p className="text-[14px] font-bold text-orange-300 mt-0.5">
                  {data.meta.presentedDate}
                </p>
                <p className="text-[11.5px] text-slate-300">{data.meta.website}</p>
              </div>
            </motion.div>
          </div>
        );

      // SLIDE 02: LEGAL BASIS & ORGANIZATION (DARK ANCHOR + EDITORIAL MATRIX)
      case 1:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '02',
              'Эрх зүйн үндэслэл ба Зохион байгуулалт',
              'БҮЛЭГ 1–2 · ХУУЛЬ ЭРХ ЗҮЙ'
            )}
            <div className="flex-1 grid grid-cols-12 min-h-0">
              {/* Left Dark Anchor Column */}
              <motion.div
                {...slideX(0.08, -24)}
                className="col-span-5 bg-[#0B2240] text-white px-10 py-6 flex flex-col justify-between"
              >
                <div className="grid grid-cols-2 gap-6 pb-5 border-b border-white/15">
                  <div>
                    <p className="text-[11px] text-slate-400 font-mono">КОМИССЫН БҮРЭЛДЭХҮҮН</p>
                    <p className="text-[32px] font-extrabold text-orange-300 font-mono tabular-nums leading-none mt-1.5">
                      <AnimatedNumber
                        value={acc.commissionCount}
                        formatter={(v) => `${Math.round(v)} хүн`}
                        durationMs={650}
                      />
                    </p>
                    <p className="text-[11.5px] text-slate-300 mt-1.5">
                      Хавсралт 1 · {(data.subGroups || []).length} ажлын хэсэг
                      {(data.subGroups || []).length > 0
                        ? ` (${(data.subGroups || []).map((s) => s.memberCount).join('+')})`
                        : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400 font-mono">НББ-ИЙН ТАСАЛБАР</p>
                    <p className="text-[26px] font-extrabold text-white font-mono tabular-nums leading-none mt-2">
                      {bs.asOfDate}
                    </p>
                    <p className="text-[11.5px] text-slate-300 mt-2">Биет: {data.meta.inventoryPeriod}</p>
                  </div>
                </div>

                <motion.div {...rise(0.18, 12)} className="py-4 border-b border-white/15">
                  <p className="text-[12px] font-mono uppercase text-orange-300 mb-1.5">
                    Нэг. НББ, өмчийн эрх зүйн үндэслэл
                  </p>
                  <p className="text-[12.5px] text-slate-200 leading-relaxed">
                    {acc.legalBasis}
                  </p>
                </motion.div>

                <motion.div {...rise(0.26, 12)} className="pt-4">
                  <p className="text-[12px] font-mono uppercase text-orange-300 mb-1.5">
                    Тооллогын зорилго
                  </p>
                  <p className="text-[12.5px] text-slate-200 leading-relaxed">
                    {acc.purpose}
                  </p>
                </motion.div>
              </motion.div>

              {/* Right Airy Editorial Grid */}
              <div className="col-span-7 px-10 py-6 flex flex-col justify-between bg-[#F8FAFC]">
                <div>
                  <motion.div
                    {...rise(0.12, 10)}
                    className="flex items-baseline justify-between pb-2.5 border-b border-slate-200 mb-3"
                  >
                    <h3 className="text-[14px] font-bold text-[#0B2240]">
                      Хоёр. Биет тооллогын үндсэн ажил
                    </h3>
                    <span className="text-[11.5px] font-mono text-slate-500">
                      Газар дээрх шалгалт
                    </span>
                  </motion.div>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                    {acc.inventoryTasks.map((task, idx) => (
                      <motion.div
                        key={task}
                        {...rise(0.16 + idx * 0.045, 10)}
                        className="flex items-start gap-3 py-1 border-b border-slate-200/70"
                      >
                        <span className="font-mono text-[12px] font-bold text-[#C2410C] shrink-0 mt-0.5">
                          0{idx + 1}
                        </span>
                        <p className="text-[12px] text-slate-700 leading-snug">{task}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="pt-1">
                  <motion.div
                    {...rise(0.32, 10)}
                    className="flex items-baseline justify-between pb-1.5 border-b border-slate-200 mb-2.5"
                  >
                    <h3 className="text-[14px] font-bold text-[#0B2240]">
                      Үндсэн хөрөнгийн дансны {acc.accountClassifications.length} ангилал
                    </h3>
                    <span className="text-[11.5px] font-mono text-slate-500">
                      Хуваарийн дагуу
                    </span>
                  </motion.div>
                  <div className="grid grid-cols-4 gap-2">
                    {acc.accountClassifications.map((cls, idx) => (
                      <motion.div
                        key={cls}
                        {...pop(0.36 + idx * 0.03)}
                        className="bg-white border border-slate-200 px-2.5 py-2 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <span className="font-mono text-[10px] font-bold text-[#C2410C]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-semibold text-[#0B2240] leading-tight mt-0.5">
                          {cls}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            {renderFooterBar('02')}
          </div>
        );

      // SLIDE 03: COMMISSION COMPOSITION & 5 SUB-WORKING GROUPS (ХАВСРАЛТ 1)
      case 2: {
        const subGroups = data.subGroups || [];
        const totalSubMembers = subGroups.reduce((sum, sg) => sum + (sg.memberCount || 0), 0);

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '03',
              'Тооллогын комиссын бүрэлдэхүүн (Хавсралт 1)',
              `БҮЛЭГ 2 · ${data.meta.orderNumber} ТУШААЛ · ${acc.commissionCount} ГИШҮҮН`
            )}
            <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-4 min-h-0">
              {/* Top 4 Summary KPI Tiles */}
              <div className="grid grid-cols-4 gap-4 shrink-0">
                <motion.div
                  {...pop(0.06)}
                  className="bg-[#0B2240] text-white p-4 flex flex-col justify-between"
                >
                  <p className="text-[10.5px] font-mono uppercase text-orange-300">
                    Нийт бүрэлдэхүүн
                  </p>
                  <p className="text-[26px] font-extrabold font-mono tabular-nums mt-1">
                    {acc.commissionCount} хүн
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    {subGroups.length} ажлын хэсэг ({totalSubMembers} гишүүн)
                  </p>
                </motion.div>

                <motion.div
                  {...pop(0.1)}
                  className="border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between"
                >
                  <p className="text-[10.5px] font-mono uppercase text-[#C2410C] font-bold">
                    Комиссын ахлах
                  </p>
                  <p className="text-[14px] font-bold text-[#0B2240] mt-1 leading-snug">
                    {data.meta.commissionChair}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Гангийн үйлдвэрийн дарга</p>
                </motion.div>

                <motion.div
                  {...pop(0.14)}
                  className="border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between"
                >
                  <p className="text-[10.5px] font-mono uppercase text-[#C2410C] font-bold">
                    Нарийн бичиг
                  </p>
                  <p className="text-[14px] font-bold text-[#0B2240] mt-1 leading-snug">
                    {data.meta.commissionSecretary}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Үндсэн хөрөнгийн нягтлан</p>
                </motion.div>

                <motion.div
                  {...pop(0.18)}
                  className="border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between"
                >
                  <p className="text-[10.5px] font-mono uppercase text-[#C2410C] font-bold">
                    Тооллогын хугацаа
                  </p>
                  <p className="text-[16px] font-extrabold font-mono tabular-nums text-[#0B2240] mt-1">
                    {data.meta.inventoryPeriod}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Тасалбар: {bs.asOfDate} · {data.meta.orderNumber}
                  </p>
                </motion.div>
              </div>

              {/* 5 Working Sub-Groups Ledger Table */}
              <motion.div
                {...rise(0.2, 10)}
                className="border border-slate-200 bg-white flex-1 overflow-hidden flex flex-col"
              >
                <table className="w-full h-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-[#0B2240] text-white font-semibold">
                      <th className="py-2.5 px-3.5 w-[52px]">№</th>
                      <th className="py-2.5 px-3.5">Ажлын хэсгийн хариуцах хөрөнгийн ангилал</th>
                      <th className="py-2.5 px-3.5 w-[150px]">Тооллогын хугацаа</th>
                      <th className="py-2.5 px-3.5 w-[235px]">Хэсгийн ахлагч</th>
                      <th className="py-2.5 px-3.5 w-[235px]">Хариуцах нарийн бичиг</th>
                      <th className="py-2.5 px-3.5 text-right w-[90px]">Бүрэлдэхүүн</th>
                      <th className="py-2.5 px-3.5 text-right w-[75px]">Хувь</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {subGroups.map((sg, idx) => {
                      const share =
                        totalSubMembers > 0 ? (sg.memberCount / totalSubMembers) * 100 : 0;
                      return (
                        <motion.tr
                          key={sg.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.34, delay: 0.22 + idx * 0.045, ease: EASE_OUT_EXPO }
                          }
                          className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                        >
                          <td className="py-2.5 px-3.5 font-mono font-bold text-[#C2410C]">
                            0{idx + 1}
                          </td>
                          <td className="py-2.5 px-3.5 font-bold text-[#0B2240]">{sg.name}</td>
                          <td className="py-2.5 px-3.5 font-mono text-slate-600">{sg.period}</td>
                          <td className="py-2.5 px-3.5 text-[#0B2240] font-medium">{sg.leader}</td>
                          <td className="py-2.5 px-3.5 text-slate-600">{sg.secretary}</td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-bold tabular-nums text-[#0B2240]">
                            {sg.memberCount} хүн
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-500">
                            {share.toFixed(1)}%
                          </td>
                        </motion.tr>
                      );
                    })}
                    <tr className="bg-[#0B2240] text-white font-bold">
                      <td colSpan={5} className="py-2.5 px-3.5 text-right">
                        НИЙТ ТООЛЛОГЫН КОМИСС ({subGroups.length} ажлын хэсэг · {acc.commissionAttachment}):
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-orange-300">
                        {totalSubMembers} хүн
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">100.0%</td>
                    </tr>
                  </tbody>
                </table>
              </motion.div>

              <motion.div
                {...rise(0.42, 8)}
                className="bg-[#FFF7ED] border border-[#FED7AA] px-4 py-2.5 text-[11.5px] text-slate-700 leading-snug shrink-0"
              >
                <strong className="text-[#C2410C]">Зохион байгуулалт: </strong>
                {data.meta.methodologyNote}
              </motion.div>
            </div>
            {renderFooterBar('03')}
          </div>
        );
      }

      // SLIDE 04: ASSET MOVEMENT & FINANCIAL POSITION (LEDGER + DONUT CHART)
      case 3:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '04',
              'Хөрөнгийн хөдөлгөөн ба Балансын үлдэгдэл',
              'БҮЛЭГ 3.1 · САНХҮҮГИЙН МЭДЭЭЛЭЛ'
            )}
            <div className="flex-1 px-14 py-6 grid grid-cols-12 gap-7 items-stretch min-h-0">
              {/* Left 7 Cols: Official Movement Statement Ledger */}
              <div className="col-span-7 flex flex-col justify-between min-h-0">
                <motion.div
                  {...rise(0.08, 12)}
                  className="border border-slate-200 overflow-hidden bg-white flex-1 flex flex-col"
                >
                  <table className="w-full h-full text-left border-collapse text-[12.5px]">
                    <thead>
                      <tr className="bg-[#0B2240] text-white font-semibold">
                        <th className="py-2.5 px-4">Үзүүлэлт (Хөрөнгийн хөдөлгөөн, өөрчлөлт)</th>
                        <th className="py-2.5 px-4 text-right w-[125px]">Тоо хэмжээ</th>
                        <th className="py-2.5 px-4 text-right w-[210px]">Дүн (төгрөг)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {acc.movementRows.map((row, idx) => (
                        <motion.tr
                          key={row.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.36, delay: 0.14 + idx * 0.045, ease: EASE_OUT_EXPO }
                          }
                          className={
                            row.id === 'mv-8'
                              ? 'bg-[#0B2240] text-white font-bold'
                              : row.isSummary
                              ? 'bg-slate-50 font-bold text-[#0B2240]'
                              : row.isNegative
                              ? 'text-[#C2410C] font-semibold'
                              : 'text-slate-700'
                          }
                        >
                          <td className="py-2 px-4">{row.label}</td>
                          <td className="py-2 px-4 text-right font-mono tabular-nums">
                            {formatQty(row.quantity)}
                          </td>
                          <td
                            className={`py-2 px-4 text-right font-mono tabular-nums ${
                              row.id === 'mv-8' ? 'text-orange-300' : ''
                            }`}
                          >
                            {formatExactMnt(row.amountMnt, false)}
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>

                <motion.p {...rise(0.46, 8)} className="text-[12px] text-slate-600 leading-relaxed pt-3">
                  {acc.movementNote}
                </motion.p>
              </div>

              {/* Right 5 Cols: Balance Sheet Dark Card with Animated Donut Ring */}
              <motion.div
                {...pop(0.16)}
                className="col-span-5 bg-[#0B2240] text-white p-6 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between pb-4 border-b border-white/15">
                  <div>
                    <p className="text-[11px] font-mono uppercase text-orange-300">
                      НББ-ийн балансын дүн ({bs.asOfDate})
                    </p>
                    <p className="text-[24px] font-extrabold text-white font-mono tabular-nums mt-1">
                      <AnimatedNumber
                        value={bs.originalCostMnt}
                        formatter={(v) => formatExactMnt(v)}
                        delayMs={220}
                      />
                    </p>
                    <p className="text-[12px] text-slate-300 font-mono tabular-nums mt-0.5">
                      Нийт{' '}
                      <AnimatedNumber
                        value={bs.totalQty}
                        formatter={(v) => formatQty(v)}
                        delayMs={220}
                      />{' '}
                      тоо хэмжээ
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-mono text-slate-400">Цэвэр өсөлт</p>
                    <p className="text-[20px] font-extrabold text-emerald-300 font-mono tabular-nums">
                      +<AnimatedNumber value={4.82} formatter={(v) => v.toFixed(2)} delayMs={260} />%
                    </p>
                  </div>
                </div>

                <div className="py-4 flex items-center gap-6">
                  <AnimatedRadialRing
                    percent={depSharePct}
                    size={128}
                    strokeWidth={14}
                    trackColor="#1E3A5F"
                    fillColor="#EA580C"
                    label={`${depSharePct.toFixed(1)}%`}
                    sublabel="элэгдэл"
                    dark
                    delay={0.28}
                  />
                  <div className="flex-1 space-y-3.5">
                    <div>
                      <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 bg-[#EA580C] inline-block" />
                          Хуримтлагдсан элэгдэл
                        </span>
                        <span className="font-mono font-bold text-orange-300">
                          {depSharePct.toFixed(2)}%
                        </span>
                      </div>
                      <p className="text-[15px] font-bold font-mono tabular-nums text-white mt-0.5">
                        <AnimatedNumber
                          value={bs.accumulatedDepMnt}
                          formatter={(v) => formatExactMnt(v)}
                          delayMs={300}
                        />
                      </p>
                    </div>

                    <div className="pt-2 border-t border-white/15">
                      <div className="flex items-center justify-between text-[11.5px] text-slate-300">
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 bg-[#38BDF8] inline-block" />
                          Үлдэгдэл өртөг (NBV)
                        </span>
                        <span className="font-mono font-bold text-sky-300">
                          {nbvSharePct.toFixed(2)}%
                        </span>
                      </div>
                      <p className="text-[15px] font-bold font-mono tabular-nums text-sky-300 mt-0.5">
                        <AnimatedNumber
                          value={bs.netBookValueMnt}
                          formatter={(v) => formatExactMnt(v)}
                          delayMs={340}
                        />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="w-full h-1.5 bg-[#1E3A5F] flex overflow-hidden">
                    <AnimatedBar percent={depSharePct} colorHex="#EA580C" delay={0.35} />
                    <AnimatedBar percent={nbvSharePct} colorHex="#38BDF8" delay={0.45} />
                  </div>
                  <p className="text-[11.5px] text-slate-300 leading-relaxed">
                    2026 оны цэвэр өсөлт: <strong className="text-white">+6,496,805,214.81 ₮</strong> (+107 ш). Балансын эцсийн үлдэгдэл биет тооллогоор баталгаажсан.
                  </p>
                </div>
              </motion.div>
            </div>
            {renderFooterBar('04')}
          </div>
        );

      // SLIDE 05: TӨХ-4..7 ASSET CATEGORIES BREAKDOWN
      case 4: {
        const catTotalBook = data.categories.reduce((s, c) => s + c.count, 0);
        const catTotalCounted = data.categories.reduce((s, c) => s + c.countedCount, 0);
        const catTotalOrig = data.categories.reduce((s, c) => s + c.originalCostMnt, 0);
        const catTotalDep = data.categories.reduce((s, c) => s + c.accumulatedDepMnt, 0);
        const catTotalNbv = data.categories.reduce((s, c) => s + c.netBookValueMnt, 0);

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '05',
              'ТӨХ-4..7 Маягтаарх Хөрөнгийн ангилал',
              'БҮЛЭГ 3.2 · ХӨРӨНГИЙН БҮТЭЦ (САЯ ₮)'
            )}
            <div className="flex-1 px-14 py-5 grid grid-cols-12 gap-6 items-stretch min-h-0">
              {/* Left 8 Cols: Complete ТӨХ Table */}
              <div className="col-span-8 flex flex-col justify-between min-h-0">
                <motion.div
                  {...rise(0.08, 10)}
                  className="border border-slate-200 bg-white flex-1 overflow-hidden flex flex-col"
                >
                  <table className="w-full h-full text-left border-collapse text-[12px]">
                    <thead>
                      <tr className="bg-[#0B2240] text-white font-semibold">
                        <th className="py-2.5 px-3 w-[68px]">ТӨХ</th>
                        <th className="py-2.5 px-2.5 w-[76px]">Данс</th>
                        <th className="py-2.5 px-3">Хөрөнгийн ангилал</th>
                        <th className="py-2.5 px-3 text-right w-[85px]">Бүртгэл</th>
                        <th className="py-2.5 px-3 text-right w-[85px]">Тоолсон</th>
                        <th className="py-2.5 px-3 text-right w-[100px]">Анхны (сая)</th>
                        <th className="py-2.5 px-3 text-right w-[100px]">Элэгдэл</th>
                        <th className="py-2.5 px-3 text-right w-[100px]">Үлдэгдэл</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data.categories.map((cat, idx) => (
                        <motion.tr
                          key={cat.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.34, delay: 0.14 + idx * 0.045, ease: EASE_OUT_EXPO }
                          }
                          className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-[#C2410C]">
                            {cat.tehForm}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-slate-500">
                            {cat.accountCode}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#0B2240]">{cat.name}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            {formatQty(cat.count)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            {formatQty(cat.countedCount)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                            {formatMntMillions(cat.originalCostMnt)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {formatMntMillions(cat.accumulatedDepMnt)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#0B2240]">
                            {formatMntMillions(cat.netBookValueMnt)}
                          </td>
                        </motion.tr>
                      ))}
                      <tr className="bg-[#0B2240] text-white font-bold">
                        <td colSpan={3} className="py-2.5 px-3 text-right">
                          НИЙТ ДҮН (сая ₮):
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatQty(catTotalBook)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-300">
                          {formatQty(catTotalCounted)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-orange-300">
                          {formatMntMillions(catTotalOrig)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatMntMillions(catTotalDep)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-300">
                          {formatMntMillions(catTotalNbv)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </motion.div>
                <p className="text-[11.5px] text-slate-600 pt-2.5">
                  Бүртгэлийн дүн: <strong>{formatQty(catTotalBook)}</strong> · Биетээр тоологдсон:{' '}
                  <strong>{formatQty(catTotalCounted)}</strong> · Зөрүү: ТӨ-4 бүлэгт 2 ш (ТӨ-11).
                </p>
              </div>

              {/* Right 4 Cols: Category Cost Share Bars */}
              <motion.div
                {...pop(0.16)}
                className="col-span-4 bg-[#0B2240] text-white p-5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[10.5px] font-mono uppercase text-orange-300">
                    Анхны өртгийн хувиарлалт
                  </p>
                  <h3 className="text-[16px] font-bold text-white mt-0.5">
                    ТӨХ бүлгүүдийн эзлэх жин
                  </h3>
                </div>

                <div className="space-y-3.5 my-auto py-3">
                  {data.categories.map((cat, idx) => {
                    const share =
                      catTotalOrig > 0 ? (cat.originalCostMnt / catTotalOrig) * 100 : 0;
                    const palette = ['#EA580C', '#38BDF8', '#34D399', '#FBBF24', '#A78BFA'];
                    const barColor = palette[idx % palette.length];
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="font-semibold text-slate-100 truncate pr-2">
                            {cat.tehForm} · {cat.name}
                          </span>
                          <span className="font-mono font-bold text-orange-300 tabular-nums shrink-0">
                            {share.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#1E3A5F] overflow-hidden">
                          <AnimatedBar
                            percent={Math.max(2, share)}
                            colorHex={barColor}
                            delay={0.22 + idx * 0.06}
                          />
                        </div>
                        <p className="text-[10px] font-mono text-slate-300 tabular-nums">
                          Анхны: {formatMntMillions(cat.originalCostMnt)} сая · Үлд:{' '}
                          {formatMntMillions(cat.netBookValueMnt)} сая ₮
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t border-white/15 text-[11px] text-slate-300 leading-snug">
                  Төлөвлөсөн 9 төрлийн дансны балансын нийт өртөгтэй бүрэн тулгаж баталгаажуулав.
                </div>
              </motion.div>
            </div>
            {renderFooterBar('05')}
          </div>
        );
      }

      // SLIDE 06: DEPARTMENTS BREAKDOWN (ЦЕХ, ХЭЛТЭС, АЛБААР БҮЛЭГЛЭСЭН 10 НЭГЖ)
      case 5: {
        const grouped = groupDepartmentsByUnitType(data.departments);

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '06',
              'Цех, Хэлтэс, Албаар бүлэглэсэн үр дүн',
              `БҮЛЭГ 3.3 · ${data.departments.length} ЦЕХ, НЭГЖ`
            )}
            <div className="flex-1 px-14 py-4 flex flex-col justify-between gap-3.5 min-h-0">
              {/* Top 3 Unit Group Summary Cards */}
              <div className="grid grid-cols-3 gap-4 shrink-0">
                {grouped.groups.map((grp, idx) => (
                  <motion.div
                    key={grp.groupType}
                    {...pop(0.08 + idx * 0.05)}
                    className="border border-slate-200 bg-[#F8FAFC] p-3.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[12px] font-extrabold uppercase font-mono"
                        style={{ color: `#${grp.meta.accentHex}` }}
                      >
                        {grp.meta.label} · {grp.items.length} нэгж
                      </span>
                      <span className="font-mono font-extrabold text-[15px] text-[#0B2240] tabular-nums">
                        {grp.sharePercent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 my-2 overflow-hidden">
                      <AnimatedBar
                        percent={grp.sharePercent}
                        colorHex={`#${grp.meta.accentHex}`}
                        delay={0.2 + idx * 0.05}
                      />
                    </div>
                    <div className="flex items-baseline justify-between text-[11px] font-mono tabular-nums text-slate-600">
                      <span>
                        <strong className="text-[#0B2240]">{formatQty(grp.countedCount)}</strong> /{' '}
                        {formatQty(grp.bookCount)} ш
                      </span>
                      <span className="font-bold text-[#0B2240]">
                        {formatMntMillions(grp.totalValueMnt)} сая ₮
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* 10 Departments Complete Table */}
              <motion.div
                {...rise(0.2, 10)}
                className="border border-slate-200 bg-white flex-1 overflow-hidden flex flex-col"
              >
                <table className="w-full h-full text-left border-collapse text-[11.2px]">
                  <thead>
                    <tr className="bg-[#0B2240] text-white font-semibold">
                      <th className="py-2 px-3 w-[75px]">Төрөл</th>
                      <th className="py-2 px-3">Цех / Хэлтэс / Алба</th>
                      <th className="py-2 px-3">Байршил / Чиглэл</th>
                      <th className="py-2 px-3 text-right w-[90px]">Бүртгэл</th>
                      <th className="py-2 px-3 text-right w-[90px]">Тоолсон</th>
                      <th className="py-2 px-3 text-right w-[115px]">Өртөг (сая ₮)</th>
                      <th className="py-2 px-3 text-right w-[68px]">Хувь</th>
                      <th className="py-2 px-3 text-right w-[62px]">Зөрүү</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.departments.map((dep, idx) => {
                      const share =
                        grouped.totalValueMnt > 0
                          ? (dep.totalValueMnt / grouped.totalValueMnt) * 100
                          : 0;
                      const idTheme = getDepartmentIdentity(dep.name);
                      return (
                        <tr key={dep.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                          <td className="py-1.5 px-3 font-mono font-bold text-[10.5px]">
                            <span style={{ color: `#${idTheme.accentHex}` }}>
                              {dep.unitType || 'Нэгж'}
                            </span>
                          </td>
                          <td className="py-1.5 px-3 font-bold text-[#0B2240]">{dep.name}</td>
                          <td className="py-1.5 px-3 text-slate-500 truncate max-w-[230px]">
                            {dep.location}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                            {formatQty(dep.bookCount)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            {formatQty(dep.countedCount)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0B2240]">
                            {formatMntMillions(dep.totalValueMnt)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {share.toFixed(1)}%
                          </td>
                          <td
                            className={`py-1.5 px-3 text-right font-mono tabular-nums font-bold ${
                              dep.varianceCount > 0 ? 'text-[#C2410C]' : 'text-slate-400'
                            }`}
                          >
                            {dep.varianceCount}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-[#0B2240] text-white font-bold">
                      <td colSpan={3} className="py-2 px-3 text-right">
                        НИЙТ ХӨРӨНГӨ ({data.departments.length} нэгж):
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">
                        {formatQty(grouped.totalBook)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-300">
                        {formatQty(grouped.totalCounted)}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-orange-300">
                        {formatMntMillions(grouped.totalValueMnt)} сая
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums">100.0%</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-orange-300">
                        {grouped.totalVariance}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </motion.div>
            </div>
            {renderFooterBar('06')}
          </div>
        );
      }

      // SLIDE 07: EXECUTION & RECONCILIATION (FLOW ARCHITECTURE)
      case 6:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '07',
              'Биет тооллогын гүйцэтгэл ба Тулгалт',
              'БҮЛЭГ 4.1 · ДАНСНЫ ТУЛГАЛТ'
            )}
            <div className="flex-1 px-14 py-6 flex flex-col justify-between gap-6 min-h-0">
              {/* Top: 4 Execution Columns */}
              <div>
                <motion.div
                  {...rise(0.08, 10)}
                  className="flex items-baseline justify-between pb-2.5 border-b border-slate-200 mb-3.5"
                >
                  <h3 className="text-[14px] font-bold text-[#0B2240]">
                    Биет тооллогын хуваарь ба баримтжуулалт
                  </h3>
                  <span className="text-[12px] font-mono font-semibold text-emerald-700">
                    QR код 100% · Фото баримт 100%
                  </span>
                </motion.div>
                <div
                  className={`grid ${
                    acc.executionSchedule.length >= 5
                      ? 'grid-cols-5 gap-3'
                      : 'grid-cols-4 gap-4'
                  }`}
                >
                  {acc.executionSchedule.map((row, idx) => {
                    const matchedSub = findMatchingSubGroup(row, data.subGroups || []);
                    const shortLeader = matchedSub
                      ? matchedSub.leader.split('(')[0].trim()
                      : '';
                    return (
                      <motion.div
                        key={row.id}
                        {...pop(0.12 + idx * 0.05)}
                        className="border border-slate-200 bg-[#F8FAFC] p-3 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div>
                          <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-500 mb-1">
                            <span>{String(idx + 1).padStart(2, '0')}</span>
                            <span className="font-semibold text-[#C2410C]">{row.period}</span>
                          </div>
                          <p className="text-[12px] font-bold text-[#0B2240] leading-snug min-h-[38px]">
                            {row.category}
                          </p>
                          {matchedSub && (
                            <p className="text-[10px] font-mono text-slate-500 mt-1 truncate">
                              {shortLeader} · {matchedSub.memberCount} гишүүн
                            </p>
                          )}
                        </div>
                        <div className="pt-2 mt-2 border-t border-slate-200 space-y-1.5 font-mono text-[10.5px]">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-500">QR код</span>
                            <span className="font-bold text-[#0B2240]">{row.qrRate}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 overflow-hidden">
                            <AnimatedBar
                              percent={row.qrRate}
                              colorHex="#0B2240"
                              delay={0.28 + idx * 0.05}
                            />
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-slate-500">Зураг, баримт</span>
                            <span className="font-bold text-[#C2410C]">{row.photoRate}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 overflow-hidden">
                            <AnimatedBar
                              percent={row.photoRate}
                              colorHex="#EA580C"
                              delay={0.34 + idx * 0.05}
                            />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom: 4.1 Reconciliation Strip (Book -> Counted -> Variance) */}
              <div className="flex-1 grid grid-cols-11 gap-0 border border-slate-200 overflow-hidden">
                <motion.div
                  {...slideX(0.28, -20)}
                  className="col-span-4 p-5 bg-white flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[11px] font-mono uppercase text-slate-500">
                      НББ-ийн бүртгэлийн үлдэгдэл ({rec.accountTypesCount} данс)
                    </p>
                    <p className="text-[30px] font-extrabold text-[#0B2240] font-mono tabular-nums mt-1.5 leading-none">
                      <AnimatedNumber
                        value={rec.bookQty}
                        formatter={(v) => formatQty(v)}
                        delayMs={320}
                      />
                    </p>
                    <p className="text-[12px] text-slate-500 mt-1">тоо хэмжээ</p>
                  </div>
                  <div className="pt-3 border-t border-slate-200">
                    <p className="text-[11px] text-slate-500">Балансын анхны өртөг</p>
                    <p className="text-[16.5px] font-bold font-mono tabular-nums text-[#0B2240]">
                      {formatExactMnt(rec.bookCostMnt)}
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  {...pop(0.36)}
                  className="col-span-4 p-5 bg-[#0B2240] text-white flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-mono uppercase text-orange-300">
                        Биет тооллогын бодит дүн (Хүснэгт 1)
                      </p>
                      <span className="text-[13px] font-mono font-bold text-emerald-300">
                        <AnimatedNumber
                          value={recPctByCost}
                          formatter={(v) => `${v.toFixed(2)}%`}
                          delayMs={400}
                        />
                      </span>
                    </div>
                    <p className="text-[30px] font-extrabold text-white font-mono tabular-nums mt-1.5 leading-none">
                      <AnimatedNumber
                        value={rec.countedQty}
                        formatter={(v) => formatQty(v)}
                        delayMs={380}
                      />
                    </p>
                    <p className="text-[12px] text-slate-300 mt-1">биетээр тоологдсон</p>
                  </div>
                  <div className="pt-3 border-t border-white/15">
                    <p className="text-[11px] text-slate-300">Тоологдсон анхны өртөг</p>
                    <p className="text-[16.5px] font-bold font-mono tabular-nums text-orange-300">
                      {formatExactMnt(rec.countedCostMnt)}
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  {...slideX(0.44, 20)}
                  className="col-span-3 p-5 bg-orange-50/70 border-l border-orange-200 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[11px] font-mono uppercase text-[#C2410C] font-bold">
                      Тооллогын зөрүү (ТӨ-11 / ТӨ-9)
                    </p>
                    <div className="mt-2.5 space-y-1.5 text-[12.5px]">
                      <div className="flex justify-between">
                        <span className="text-slate-700">ТӨ-11 Дутагдал:</span>
                        <strong className="font-mono text-[#C2410C]">{rec.disputedCount} ш</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-700">ТӨ-9 Бүртгэлгүй:</span>
                        <strong className="font-mono text-[#0B2240]">{rec.unregisteredCount} ш</strong>
                      </div>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-orange-200 font-mono tabular-nums">
                    <p className="text-[11px] text-slate-600">ТӨ-11 анхны / үлдэх өртөг:</p>
                    <p className="text-[14px] font-bold text-[#C2410C]">
                      {formatExactMnt(rec.disputedOrigCostMnt)}
                    </p>
                    <p className="text-[11.5px] text-slate-600">
                      {formatExactMnt(rec.disputedNetBookValueMnt)}
                    </p>
                  </div>
                </motion.div>
              </div>

              {rec.reconcileNote && (
                <motion.p
                  {...rise(0.48, 6)}
                  className="text-[11.5px] text-slate-600 leading-snug border-t border-slate-200 pt-2 shrink-0"
                >
                  {rec.reconcileNote}
                </motion.p>
              )}
            </div>
            {renderFooterBar('07')}
          </div>
        );

      // SLIDE 08: DISCREPANCIES DOSSIER (ТӨ-11 & ТӨ-9)
      case 7: {
        const disputedItems = data.variances.filter((v) => v.type !== 'Илүүдэл (ТӨ-9)');
        const unregisteredItems = data.variances.filter((v) => v.type === 'Илүүдэл (ТӨ-9)');

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '08',
              'Бүртгэл ба Тооллогын зөрүү',
              'БҮЛЭГ 4.2 · МАЯГТ ТӨ-11, ТӨ-9'
            )}
            <div className="flex-1 px-14 py-6 grid grid-cols-12 gap-7 items-stretch min-h-0">
              {/* Left 7 Cols: ТӨ-11 Disputed Assets */}
              <div className="col-span-7 flex flex-col justify-between gap-4">
                <motion.div
                  {...rise(0.08, 10)}
                  className="flex items-baseline justify-between pb-2.5 border-b border-slate-200"
                >
                  <div>
                    <p className="text-[11px] font-mono font-bold text-[#C2410C]">
                      МАЯГТ ТӨ-11 · БИЕТЭЭР ТООЛОГДООГҮЙ ДУТАГДАЛ
                    </p>
                    <h3 className="text-[16px] font-bold text-[#0B2240]">
                      Маргаантай бүртгэгдсэн {rec.disputedCount} хөрөнгө
                    </h3>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-[14px] font-extrabold text-[#C2410C]">
                      <AnimatedNumber
                        value={rec.disputedOrigCostMnt}
                        formatter={(v) => formatExactMnt(v)}
                        delayMs={200}
                      />
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Үлдэгдэл өртөг: {formatExactMnt(rec.disputedNetBookValueMnt)}
                    </p>
                  </div>
                </motion.div>

                <div className="flex-1 flex flex-col justify-center gap-4">
                  {disputedItems.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      {...slideX(0.16 + idx * 0.09, -18)}
                      className="p-4 border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between gap-2 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-mono text-slate-500">
                            0{idx + 1} · {item.assetCode} · {item.department}
                          </p>
                          <h4 className="text-[15.5px] font-bold text-[#0B2240] mt-0.5">
                            {item.assetName}
                          </h4>
                        </div>
                        <span className="font-mono text-[14px] font-extrabold text-[#C2410C] tabular-nums shrink-0">
                          {formatExactMntFromMillions(item.amountMnt)}
                        </span>
                      </div>
                      <p className="text-[12px] text-slate-700 leading-relaxed border-t border-slate-200 pt-2">
                        {item.finding}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Right 5 Cols: ТӨ-9 Unregistered Surplus Asset */}
              <motion.div
                {...pop(0.24)}
                className="col-span-5 bg-[#0B2240] text-white p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[11px] font-mono uppercase text-orange-300">
                    Маягт ТӨ-9 · Дансанд бүртгэлгүй хөрөнгө
                  </p>
                  <h3 className="text-[20px] font-bold text-white mt-1">
                    Бүртгэлгүй илүүдэл ({rec.unregisteredCount} ширхэг)
                  </h3>
                </div>

                <div className="space-y-4 my-auto py-4">
                  {unregisteredItems.map((item) => (
                    <div key={item.id} className="space-y-3">
                      <div className="pb-3 border-b border-white/15">
                        <p className="text-[11.5px] font-mono text-orange-300">
                          Улсын дугаар: {item.assetCode}
                        </p>
                        <p className="text-[22px] font-extrabold text-white mt-1">
                          {item.assetName}
                        </p>
                        <p className="text-[12px] text-slate-300 mt-0.5">{item.department}</p>
                      </div>
                      <p className="text-[12.5px] text-slate-200 leading-relaxed">
                        {item.finding}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-[11.5px]">
                  <div>
                    <p className="text-slate-400">Үндэслэл акт</p>
                    <p className="font-mono font-bold text-white mt-0.5">2019.04.02 №2019/11</p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400">Хавсаргасан баримт</p>
                    <p className="font-mono font-bold text-orange-300 mt-0.5">29 хуудас · Зураг</p>
                  </div>
                </div>
              </motion.div>
            </div>
            {renderFooterBar('08')}
          </div>
        );
      }

      // SLIDE 09: ZERO-NBV ASSETS STUDY (DUAL SVG RADIAL GAUGES + UNIT MATRIX)
      case 8: {
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '09',
              'Үлдэх өртөггүй хөрөнгийн судалгаа',
              'БҮЛЭГ 5.1 · БҮРЭН ЭЛЭГДСЭН ХӨРӨНГӨ'
            )}
            <div className="flex-1 px-14 py-6 grid grid-cols-12 gap-8 items-stretch min-h-0">
              {/* Left 6 Cols: Dual Gauge Rings + Exact Figures */}
              <div className="col-span-6 flex flex-col justify-between gap-4">
                <div className="grid grid-cols-2 gap-5 flex-1">
                  <motion.div
                    {...pop(0.1)}
                    className="p-5 bg-[#0B2240] text-white flex flex-col items-center justify-center text-center"
                  >
                    <AnimatedRadialRing
                      percent={zero.qtySharePct}
                      size={124}
                      strokeWidth={12}
                      trackColor="#1E3A5F"
                      fillColor="#EA580C"
                      label={`${zero.qtySharePct.toFixed(2)}%`}
                      sublabel="тоо хэмжээ"
                      dark
                      delay={0.22}
                    />
                    <p className="text-[24px] font-extrabold text-orange-300 font-mono tabular-nums mt-4 leading-none">
                      <AnimatedNumber
                        value={zero.totalQty}
                        formatter={(v) => formatQty(v)}
                        delayMs={240}
                      />
                    </p>
                    <p className="text-[11.5px] text-slate-300 mt-1.5">
                      Нийт {formatQty(bs.totalQty)} тоо хэмжээнээс
                    </p>
                  </motion.div>

                  <motion.div
                    {...pop(0.18)}
                    className="p-5 border border-slate-200 bg-[#F8FAFC] flex flex-col items-center justify-center text-center"
                  >
                    <AnimatedRadialRing
                      percent={zero.costSharePct}
                      size={124}
                      strokeWidth={12}
                      trackColor="#E2E8F0"
                      fillColor="#0B2240"
                      label={`${zero.costSharePct.toFixed(2)}%`}
                      sublabel="анхны өртөг"
                      delay={0.3}
                    />
                    <p className="text-[17px] font-extrabold text-[#0B2240] font-mono tabular-nums mt-4 leading-tight">
                      <AnimatedNumber
                        value={zero.originalCostMnt}
                        formatter={(v) => formatExactMnt(v)}
                        delayMs={280}
                      />
                    </p>
                    <p className="text-[11.5px] text-slate-500 mt-1.5">
                      Нийт 141.35 тэрбум ₮-өөс
                    </p>
                  </motion.div>
                </div>

                <motion.div
                  {...rise(0.32, 12)}
                  className="p-4 border-t-2 border-t-[#EA580C] border border-slate-200 bg-white flex items-center justify-between"
                >
                  <div>
                    <p className="text-[11px] font-mono text-slate-500">АШИГЛАЛТАД ОРСОН ОН (НАСЖИЛТ)</p>
                    <p className="text-[18px] font-extrabold text-[#0B2240] font-mono mt-0.5">
                      {zero.yearRange}
                    </p>
                  </div>
                  <p className="text-[12px] text-slate-600 max-w-[300px] text-right">
                    100% элэгдсэн боловч дансанд бүртгэлтэй хөрөнгийг ашиглалтын төлөвөөр 3 бүлэгт ангилав.
                  </p>
                </motion.div>
              </div>

              {/* Right 6 Cols: 10 Units Matrix */}
              <motion.div
                {...rise(0.16, 12)}
                className="col-span-6 border border-slate-200 bg-[#F8FAFC] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between pb-2.5 border-b border-slate-200 mb-4">
                    <h3 className="text-[14.5px] font-bold text-[#0B2240]">
                      Бүрэн элэгдсэн хөрөнгө бүхий {zero.departmentsCovered.length} цех, нэгж
                    </h3>
                    <span className="text-[11.5px] font-mono text-[#C2410C] font-semibold">
                      10 нэгж
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {zero.departmentsCovered.map((code, idx) => (
                      <motion.div
                        key={code}
                        {...pop(0.2 + idx * 0.035)}
                        className="px-4 py-2.5 bg-white border border-slate-200 flex items-center justify-between transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <span className="font-mono text-[13px] font-bold text-[#0B2240]">
                          {code}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <motion.div
                  {...rise(0.45, 8)}
                  className="pt-4 mt-4 border-t border-slate-200 text-[12px] text-slate-600 leading-relaxed"
                >
                  Үнэлгээний үр дүнд үргэлжлэн ашиглах <strong className="text-[#0B2240]">{formatQty(zero.continuedUseQty)}</strong>, сэргээн засварлах <strong className="text-[#0B2240]">{formatQty(zero.repairableQty)}</strong>, данснаас хасах <strong className="text-[#C2410C]">{formatInteger(zero.writeOffQty)}</strong> ш хөрөнгийг тус тус тодорхойллоо.
                </motion.div>
              </motion.div>
            </div>
            {renderFooterBar('09')}
          </div>
        );
      }

      // SLIDE 10: ZERO-NBV STUDY CONCLUSIONS — 3 GROUPS & ТӨ-12 (5.2)
      case 9: {
        const pct1 = zero.totalQty > 0 ? (zero.continuedUseQty / zero.totalQty) * 100 : 0;
        const pct2 = zero.totalQty > 0 ? (zero.repairableQty / zero.totalQty) * 100 : 0;
        const pct3 = zero.totalQty > 0 ? (zero.writeOffQty / zero.totalQty) * 100 : 0;
        const pct2025 =
          zero.writeOffCostMnt > 0 ? (zero.writeOff2025CostMnt / zero.writeOffCostMnt) * 100 : 0;
        const pct2026 = Math.max(0, 100 - pct2025);

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '10',
              'Ашиглалтын үнэлгээ ба Актлах нэгтгэл',
              'БҮЛЭГ 5.2 · АНГИЛАЛТ БА ТӨ-12'
            )}
            <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-5 min-h-0">
              {/* Top: Proportional Bar + 3 Editorial Columns */}
              <div className="space-y-4">
                <div className="w-full h-2.5 flex bg-slate-100 overflow-hidden">
                  <AnimatedBar percent={Math.max(2, pct1)} colorHex="#0B2240" delay={0.12} />
                  <AnimatedBar percent={Math.max(2, pct2)} colorHex="#0F766E" delay={0.24} />
                  <AnimatedBar percent={Math.max(4, pct3)} colorHex="#EA580C" delay={0.34} />
                </div>

                <div className="grid grid-cols-3 gap-5">
                  <motion.div
                    {...pop(0.14)}
                    className="p-4 border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11px] font-mono font-bold text-[#0B2240]">
                        01 · ҮЙЛДВЭРЛЭЛД ҮРГЭЛЖЛЭН АШИГЛАХ ({pct1.toFixed(2)}%)
                      </p>
                      <p className="text-[28px] font-extrabold text-[#0B2240] font-mono tabular-nums mt-1 leading-none">
                        <AnimatedNumber
                          value={zero.continuedUseQty}
                          formatter={(v) => formatQty(v)}
                          delayMs={200}
                        />
                      </p>
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-relaxed mt-3 pt-2 border-t border-slate-200">
                      {zero.continuedUseNote}
                    </p>
                  </motion.div>

                  <motion.div
                    {...pop(0.22)}
                    className="p-4 border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11px] font-mono font-bold text-[#0F766E]">
                        02 · ЗАСВАРААР СЭРГЭЭН АШИГЛАХ ({pct2.toFixed(2)}%)
                      </p>
                      <p className="text-[28px] font-extrabold text-[#0F766E] font-mono tabular-nums mt-1 leading-none">
                        <AnimatedNumber
                          value={zero.repairableQty}
                          formatter={(v) => `${Math.round(v)}`}
                          delayMs={260}
                        />
                      </p>
                    </div>
                    <p className="text-[11.5px] text-slate-600 leading-relaxed mt-3 pt-2 border-t border-slate-200">
                      {zero.repairableNote}
                    </p>
                  </motion.div>

                  <motion.div
                    {...pop(0.3)}
                    className="p-4 bg-[#0B2240] text-white flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11px] font-mono font-bold text-orange-300">
                        03 · ДАНСНААС ХАСАХ САНАЛ ТӨ-12 ({pct3.toFixed(2)}%)
                      </p>
                      <p className="text-[28px] font-extrabold text-orange-300 font-mono tabular-nums mt-1 leading-none">
                        <AnimatedNumber
                          value={zero.writeOffQty}
                          formatter={(v) => `${formatInteger(Math.round(v))} ш`}
                          delayMs={320}
                        />
                      </p>
                    </div>
                    <p className="text-[12px] text-slate-200 font-mono tabular-nums mt-3 pt-2 border-t border-white/15">
                      Анхны өртөг: <strong className="text-white">{formatExactMnt(zero.writeOffCostMnt)}</strong>
                    </p>
                  </motion.div>
                </div>
              </div>

              {/* Bottom: 5.2.3 Write-off Breakdown (2025 vs 2026) */}
              <motion.div
                {...rise(0.34, 14)}
                className="flex-1 border border-slate-200 bg-white p-5 grid grid-cols-12 gap-6 items-center"
              >
                <div className="col-span-8">
                  <p className="text-[13px] font-bold text-[#0B2240] mb-2.5">
                    5.2.3 Данснаас хасах (актлах) саналын нэгтгэл — ТӨ-12
                  </p>
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead>
                      <tr className="bg-slate-100 text-[#0B2240] font-semibold">
                        <th className="py-2 px-3">Он</th>
                        <th className="py-2 px-3 text-right">Тоо ширхэг</th>
                        <th className="py-2 px-3 text-right">Анхны өртөг (төгрөг)</th>
                        <th className="py-2 px-3 text-right">Хувь</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="py-2 px-3 font-medium text-slate-700">
                          2025 онд хүргүүлсэн данснаас хасах санал
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#0B2240]">
                          {formatInteger(zero.writeOff2025Qty)} ш
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatExactMnt(zero.writeOff2025CostMnt)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                          {pct2025.toFixed(1)}%
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium text-slate-700">
                          2026 онд нэмж ирүүлсэн данснаас хасах санал
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#C2410C]">
                          {formatInteger(zero.writeOff2026Qty)} ш
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatExactMnt(zero.writeOff2026CostMnt)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#C2410C]">
                          {pct2026.toFixed(1)}%
                        </td>
                      </tr>
                      <tr className="bg-[#0B2240]/5 font-extrabold text-[#0B2240]">
                        <td className="py-2 px-3">НИЙТ ХАВСРАЛТ ТӨ-12</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {formatInteger(zero.writeOffQty)} ш
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#C2410C]">
                          {formatExactMnt(zero.writeOffCostMnt)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">100.0%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="col-span-4 flex flex-col items-center justify-center text-center border-l border-slate-200 pl-6">
                  <AnimatedRadialRing
                    percent={pct2025}
                    size={104}
                    strokeWidth={11}
                    trackColor="#EA580C"
                    fillColor="#0B2240"
                    label={`${pct2025.toFixed(0)}%`}
                    sublabel="2025 он"
                    delay={0.38}
                  />
                  <div className="mt-3 flex items-center gap-4 text-[11px] font-mono">
                    <span className="flex items-center gap-1.5 text-[#0B2240] font-semibold">
                      <span className="w-2.5 h-2.5 bg-[#0B2240] inline-block" />
                      2025 ({zero.writeOff2025Qty})
                    </span>
                    <span className="flex items-center gap-1.5 text-[#C2410C] font-semibold">
                      <span className="w-2.5 h-2.5 bg-[#EA580C] inline-block" />
                      2026 ({zero.writeOff2026Qty})
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
            {renderFooterBar('10')}
          </div>
        );
      }

      // SLIDE 11: WRITE-OFF PROPOSED ASSETS WITH ATTACHED PHOTOS
      case 10: {
        const writeOffs = data.writeOffAssets || [];
        const totalWoQty = writeOffs.reduce((s, item) => s + item.quantity, 0);
        const totalWoOrig = writeOffs.reduce((s, item) => s + item.originalCostMnt, 0);
        const photosAttached = writeOffs.filter(
          (i) => getNormalizedAssetPhotos(i).length > 0
        ).length;
        const totalWoPages = Math.max(1, Math.ceil(writeOffs.length / 6));
        const safeWoPage = Math.min(woPage, totalWoPages - 1);
        const displayItems = writeOffs.slice(safeWoPage * 6, safeWoPage * 6 + 6);
        const useThreeCols = displayItems.length > 4 || writeOffs.length > 4;

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '11',
              'Данснаас хасах хөрөнгө ба Баримтжуулалт',
              'ХАВСРАЛТ ТӨ-12 · 407 Ш'
            )}
            <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-4 min-h-0">
              {/* Unboxed Editorial Stats Strip */}
              <motion.div
                {...rise(0.08, 8)}
                className="flex items-center justify-between pb-3 border-b border-slate-200 text-[12.5px] font-mono tabular-nums"
              >
                <div className="flex items-center gap-6">
                  <span>
                    <span className="text-slate-500">ТӨ-12 нийт: </span>
                    <strong className="text-[#0B2240]">{formatInteger(zero.writeOffQty)} ш</strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    <span className="text-slate-500">Анхны өртөг: </span>
                    <strong className="text-[#C2410C]">{formatExactMnt(zero.writeOffCostMnt)}</strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>
                    <span className="text-slate-500">Бүртгэсэн жагсаалт: </span>
                    <strong className="text-[#0B2240]">
                      {writeOffs.length} нэр ({formatInteger(totalWoQty)} ш / {formatExactMntFromMillions(totalWoOrig)})
                    </strong>
                  </span>
                </div>
                <span className="text-emerald-700 font-bold">
                  Зураг: {photosAttached} / {writeOffs.length}
                </span>
              </motion.div>

              {displayItems.length === 0 ? (
                <div className="flex-1 border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Camera className="w-9 h-9 text-slate-300" />
                  <p className="text-[14.5px] font-semibold text-[#0B2240]">
                    Данснаас хасах саналтай хөрөнгийн жагсаалт хоосон байна
                  </p>
                  <p className="text-[12.5px]">
                    “Актлах санал” хэсэгт орж хөрөнгө болон фото баримтаа нэмнэ үү.
                  </p>
                </div>
              ) : (
                <div
                  className={`flex-1 grid gap-4 min-h-0 ${
                    useThreeCols ? 'grid-cols-3 grid-rows-2' : 'grid-cols-2 grid-rows-2'
                  }`}
                >
                  {displayItems.map((item, idx) => {
                    const deptTheme = getDepartmentIdentity(item.department);
                    const primaryPhoto = getNormalizedAssetPhotos(item)[0];
                    return (
                      <motion.div
                        key={item.id}
                        {...pop(0.12 + idx * 0.055)}
                        className="border border-slate-200 bg-white overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div
                          className={`flex-1 min-h-0 flex ${
                            useThreeCols ? 'flex-col' : 'flex-row'
                          }`}
                        >
                          <div
                            className={`${
                              useThreeCols ? 'h-[98px] w-full' : 'w-[195px] h-full'
                            } shrink-0 bg-slate-100 relative flex items-center justify-center border-slate-200 overflow-hidden ${
                              useThreeCols ? 'border-b' : 'border-r'
                            }`}
                          >
                            {primaryPhoto ? (
                              <img
                                src={primaryPhoto}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="text-center px-3 text-slate-400">
                                <Camera className="w-6 h-6 mx-auto mb-1 stroke-[1.5]" />
                                <p className="text-[10px] font-medium text-slate-500">Зураггүй</p>
                              </div>
                            )}
                          </div>

                          <div className="p-3.5 flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <p className="text-[10.5px] font-mono text-slate-500 mb-1 truncate">
                                <span style={{ color: `#${deptTheme.accentHex}` }} className="font-bold">
                                  {item.inventoryCode}
                                </span>{' '}
                                · {item.commissionedYear} · {item.quantity} ш
                              </p>
                              <h3 className="text-[13px] font-bold text-[#0B2240] leading-snug line-clamp-1">
                                {item.name}
                              </h3>
                              <p className="text-[10.5px] text-slate-500 truncate mt-0.5">
                                {item.department}
                              </p>
                              <p className="text-[11px] text-slate-600 leading-snug mt-1.5 line-clamp-2">
                                {item.reason}
                              </p>
                            </div>

                            <div className="pt-1.5 mt-1.5 border-t border-slate-100 flex items-center justify-between text-[10.5px] font-mono tabular-nums">
                              <span className="text-slate-500">
                                Анхны:{' '}
                                <strong className="text-[#0B2240]">
                                  {formatExactMntFromMillions(item.originalCostMnt)}
                                </strong>
                              </span>
                              <span className="text-[#C2410C] font-bold">
                                Үлд: {formatSmartMntMillions(item.netBookValueMnt)} сая ₮
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {writeOffs.length > 6 && (
                <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>
                    Нийт {writeOffs.length} нэр · PPTX дээр бүгд хуудаслагдана
                  </span>
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWoPage((p) => Math.max(0, p - 1))}
                      disabled={safeWoPage === 0}
                      className="p-1 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5 text-[#0B2240]" />
                    </button>
                    <span className="px-2 font-semibold text-[#0B2240] tabular-nums">
                      {safeWoPage * 6 + 1}–{Math.min((safeWoPage + 1) * 6, writeOffs.length)} /{' '}
                      {writeOffs.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWoPage((p) => Math.min(totalWoPages - 1, p + 1))}
                      disabled={safeWoPage >= totalWoPages - 1}
                      className="p-1 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-[#0B2240]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
            {renderFooterBar('11')}
          </div>
        );
      }

      // SLIDE 12: RECLASSIFICATION (6.1) & ASSET MERGES (6.2) WITH FULL CODES
      case 11: {
        const reclassTotalNbv = acc.reclassificationProposals.reduce(
          (sum, r) => sum + (r.netBookValueMnt || 0),
          0
        );
        const totalMergeOrig = merges.reduce((sum, m) => sum + m.originalCostMnt, 0);
        const totalMergeDep = merges.reduce((sum, m) => sum + m.accumulatedDepMnt, 0);
        const totalMergeNbv = merges.reduce((sum, m) => sum + m.netBookValueMnt, 0);

        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '12',
              'Дансны ангилал залруулах ба Нэгтгэх санал',
              'БҮЛЭГ 6.1–6.2 · БҮРТГЭЛИЙН ЗАЛРУУЛГА'
            )}
            <div className="flex-1 px-14 py-5 grid grid-cols-12 gap-6 items-stretch min-h-0">
              {/* Left 5 Cols: 6.1 Reclassification */}
              <motion.div
                {...slideX(0.1, -18)}
                className="col-span-5 border border-slate-200 bg-[#F8FAFC] p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200 mb-3">
                    <div>
                      <p className="text-[10.5px] font-mono font-bold text-[#C2410C]">
                        6.1 ДАНСНЫ АНГИЛАЛ ЗАЛРУУЛАХ САНАЛ
                      </p>
                      <h3 className="text-[16px] font-bold text-[#0B2240] mt-0.5">
                        “Барилга” → “Байгууламж” ({acc.reclassificationProposals.length})
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {acc.reclassificationProposals.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        {...rise(0.16 + idx * 0.05, 8)}
                        className="bg-white border border-slate-200 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13.5px] font-bold text-[#0B2240] leading-snug">
                            <span className="font-mono text-[#C2410C] mr-1.5">0{idx + 1}</span>
                            {item.assetName}
                          </p>
                          <div className="flex items-center gap-1 font-mono text-[10.5px] shrink-0">
                            <span className="text-slate-500">{item.fromAccount}</span>
                            <ArrowRight className="w-3 h-3 text-[#EA580C]" />
                            <span className="font-bold text-[#C2410C]">{item.toAccount}</span>
                          </div>
                        </div>
                        <p className="text-[11px] font-mono text-slate-600">{item.note}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono tabular-nums">
                  <span className="text-[11px] text-slate-500">Нийт ангилах үлдэгдэл өртөг:</span>
                  <strong className="text-[14px] text-[#0B2240]">
                    {formatExactMnt(reclassTotalNbv)}
                  </strong>
                </div>
              </motion.div>

              {/* Right 7 Cols: 6.2 Building & Foundation Merges (Full Details) */}
              <motion.div
                {...slideX(0.16, 18)}
                className="col-span-7 bg-[#0B2240] text-white p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-white/15">
                  <div>
                    <p className="text-[10.5px] font-mono font-bold text-orange-300">
                      6.2 ҮНДСЭН ХӨРӨНГӨД НЭГТГЭН БҮРТГЭХ САНАЛ
                    </p>
                    <h3 className="text-[16px] font-bold text-white mt-0.5">
                      Өргөтгөл ба барилгын суурь ({merges.length} хөрөнгө)
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-300">
                    Бие даасан бус бүтээц
                  </span>
                </div>

                <div className="divide-y divide-white/15 flex-1 flex flex-col justify-center">
                  {merges.slice(0, 3).map((item, idx) => (
                    <motion.div
                      key={item.id}
                      {...rise(0.2 + idx * 0.06, 8)}
                      className="py-2.5 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[13px] font-bold text-white leading-snug">
                          <span className="font-mono text-orange-300 mr-1.5">0{idx + 1}</span>
                          {item.assetName}
                        </p>
                        <p className="text-[11.5px] text-orange-200 font-medium">
                          → {item.targetAsset}
                        </p>
                        <p className="text-[10px] font-mono text-slate-300">
                          {[
                            item.location,
                            item.accountCategory,
                            item.areaSqm ? `${item.areaSqm} м²` : null,
                            item.assetNumber ? `Дугаар: ${item.assetNumber}` : null,
                            item.oldRegCode ? `Хуучин: ${item.oldRegCode}` : null,
                            item.newRegCode ? `Шинэ: ${item.newRegCode}` : null,
                            `Аш.орсон: ${item.commissionedDate}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <p className="text-[10.5px] text-slate-300 leading-snug">{item.note}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0 space-y-0.5">
                        <p className="text-[11.5px] font-bold text-white">
                          {formatExactMnt(item.originalCostMnt)}
                        </p>
                        <p className="text-[10px] text-slate-300">
                          Элэгдэл: {formatExactMnt(item.accumulatedDepMnt)}
                        </p>
                        <p className="text-[11px] text-orange-300 font-bold">
                          Үлд: {formatExactMnt(item.netBookValueMnt)}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-4 pt-3 border-t border-white/15 font-mono tabular-nums">
                  <div>
                    <p className="text-[10px] text-slate-400">Нийт анхны өртөг</p>
                    <p className="text-[13px] font-bold text-white mt-0.5">
                      {formatExactMnt(totalMergeOrig)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Хуримтлагдсан элэгдэл</p>
                    <p className="text-[13px] font-semibold text-slate-200 mt-0.5">
                      {formatExactMnt(totalMergeDep)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-orange-300">Нийт үлдэгдэл (NBV)</p>
                    <p className="text-[13.5px] font-extrabold text-orange-300 mt-0.5">
                      {formatExactMnt(totalMergeNbv)}
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
            {renderFooterBar('12')}
          </div>
        );
      }

      // SLIDE 13: SECTION 6.3 CONCLUSIONS (I, II, III) & ACTION PLAN
      case 12: {
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '13',
              'Бүртгэлийн дүгнэлт, Санал (6.3) ба Хэрэгжүүлэх арга хэмжээ',
              'БҮЛЭГ 6.3 · I–III САНАЛ БА ДАРААГИЙН АЛХАМ'
            )}
            <div className="flex-1 px-14 py-5 flex flex-col justify-between gap-5 min-h-0">
              {/* Top: 6.3 (I, II, III) */}
              <div className="grid grid-cols-12 gap-5 shrink-0">
                <motion.div
                  {...pop(0.08)}
                  className="col-span-3 border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[10.5px] font-mono font-bold text-[#C2410C]">
                      6.3 (НЭГ) · ДАНСНЫ АНГИЛАЛ
                    </p>
                    <p className="text-[15px] font-bold text-[#0B2240] mt-1">
                      {acc.reclassificationProposals.length} хөрөнгө шилжүүлэх
                    </p>
                    <p className="text-[11.5px] text-slate-600 mt-1.5 leading-snug">
                      Вагон пүүний барилга, Пүүний байшин/зам, Гадна цэвэрлэх санг “Байгууламж” дансанд ангилах.
                    </p>
                  </div>
                  <p className="text-[11.5px] font-mono font-bold text-[#0B2240] pt-2 mt-2 border-t border-slate-200">
                    61,296,256.20 ₮ NBV
                  </p>
                </motion.div>

                <motion.div
                  {...pop(0.14)}
                  className="col-span-3 border border-slate-200 bg-[#F8FAFC] p-4 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[10.5px] font-mono font-bold text-[#C2410C]">
                      6.3 (ХОЁР) · ХӨРӨНГӨ НЭГТГЭХ
                    </p>
                    <p className="text-[15px] font-bold text-[#0B2240] mt-1">
                      {merges.length} өргөтгөл, суурь
                    </p>
                    <p className="text-[11.5px] text-slate-600 mt-1.5 leading-snug">
                      ЦҮЦ 144 м² өргөтгөл, Гардерийн суурь, KZO-50 станцын суурийг үндсэн барилгад нэгтгэх.
                    </p>
                  </div>
                  <p className="text-[11.5px] font-mono font-bold text-[#0B2240] pt-2 mt-2 border-t border-slate-200">
                    50,201,721.95 ₮ NBV
                  </p>
                </motion.div>

                <motion.div
                  {...pop(0.2)}
                  className="col-span-6 bg-[#0B2240] text-white p-4 border-l-4 border-l-[#EA580C] flex flex-col justify-between"
                >
                  <div>
                    <p className="text-[10.5px] font-mono font-bold text-orange-300 uppercase">
                      {splitStudy.title}
                    </p>
                    <p className="text-[12.5px] text-slate-100 leading-relaxed mt-2">
                      {splitStudy.summary}
                    </p>
                  </div>
                  <p className="text-[11px] font-mono text-orange-300 pt-2 mt-2 border-t border-white/15">
                    Үндэслэл: Техникийн паспорт · Зураг төсөл · Ашиглалтын заавар · Гэрээ ба үнэлгээ
                  </p>
                </motion.div>
              </div>

              {/* Bottom: 4 Detailed Action Cards */}
              <div className="flex-1 flex flex-col justify-between min-h-0">
                <div className="flex items-baseline justify-between pb-2 border-b border-slate-200 mb-3">
                  <h3 className="text-[14px] font-bold text-[#0B2240]">
                    Тооллогын мөрөөр хэрэгжүүлэх 4 үндсэн арга хэмжээ
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    Хариуцах эзэн ба Хугацаа
                  </span>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-4">
                  {data.actions.slice(0, 4).map((act, idx) => (
                    <motion.div
                      key={act.id}
                      {...rise(0.24 + idx * 0.05, 10)}
                      className="border border-slate-200 bg-white p-4 flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-[13px] font-bold text-[#0B2240] leading-snug">
                          <span className="font-mono text-[#C2410C] mr-2">0{idx + 1}</span>
                          {act.title}
                        </p>
                        <p className="text-[11.5px] text-slate-600 leading-relaxed mt-1.5">
                          {act.detail}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono pt-2 mt-2 border-t border-slate-100">
                        <span className="font-semibold text-[#0B2240]">{act.responsible}</span>
                        <span className="text-[#C2410C] font-bold">{act.deadline}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
            {renderFooterBar('13')}
          </div>
        );
      }

      // SLIDE 14: CONCLUSION & OFFICIAL SIGN-OFF
      case 13:
      default:
        return (
          <div className="relative w-full h-full flex flex-col justify-between bg-[#07162B] text-white overflow-hidden">
            <div className="flex-1 grid grid-cols-12 min-h-0">
              <div className="col-span-8 px-14 py-10 flex flex-col justify-between bg-gradient-to-br from-[#061326] via-[#0B2240] to-[#0A1E38]">
                <motion.div {...rise(0.06, 8)} className="flex items-center gap-3.5">
                  <DmpBrandMark variant="light" size="lg" />
                  <span aria-hidden="true" className="text-white/25">|</span>
                  <span className="text-[12.5px] font-mono text-orange-300">
                    {data.meta.orderNumber} тоот тушаал · {totalSlidesCode} / {totalSlidesCode}
                  </span>
                </motion.div>

                <div className="my-auto py-4 max-w-[740px]">
                  <motion.div
                    {...lineX(0.1)}
                    style={{ transformOrigin: 'left center' }}
                    className="w-14 h-[3px] bg-[#EA580C] mb-4"
                  />
                  <motion.p
                    {...slideX(0.14, -12)}
                    className="text-[12px] font-mono uppercase tracking-wider text-orange-300 mb-2"
                  >
                    НББ ба Тооллогын нэгдсэн дүгнэлт
                  </motion.p>
                  <motion.h2
                    {...rise(0.18, 18)}
                    className="text-[38px] font-extrabold leading-tight text-white mb-4"
                  >
                    Анхаарал хандуулсанд баярлалаа
                  </motion.h2>
                  <motion.p
                    {...rise(0.24, 12)}
                    className="text-[15px] leading-relaxed text-slate-200"
                  >
                    {data.meta.closingConclusion}
                  </motion.p>
                </div>

                <motion.div
                  {...rise(0.3, 12)}
                  className="grid grid-cols-4 gap-5 pt-5 border-t border-white/15"
                >
                  <div>
                    <p className="text-[11px] text-slate-400">Данс-тооллогын тулгалт</p>
                    <p className="text-[22px] font-extrabold text-orange-300 font-mono tabular-nums mt-0.5">
                      <AnimatedNumber
                        value={recPctByCost}
                        formatter={(v) => `${v.toFixed(2)}%`}
                        delayMs={320}
                      />
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">QR & Баримтжуулалт</p>
                    <p className="text-[22px] font-extrabold text-emerald-300 font-mono tabular-nums mt-0.5">
                      <AnimatedNumber value={100} formatter={(v) => `${Math.round(v)}%`} delayMs={360} />
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">ТӨ-11 / ТӨ-9 зөрүү</p>
                    <p className="text-[22px] font-extrabold text-white font-mono tabular-nums mt-0.5">
                      {rec.disputedCount} + {rec.unregisteredCount} ш
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Данснаас хасах (ТӨ-12)</p>
                    <p className="text-[22px] font-extrabold text-orange-300 font-mono tabular-nums mt-0.5">
                      <AnimatedNumber
                        value={zero.writeOffQty}
                        formatter={(v) => `${formatInteger(Math.round(v))} ш`}
                        delayMs={420}
                      />
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* Right 4 Cols Media (Preserving Exact Photo) */}
              <div className="col-span-4 relative border-l-2 border-[#EA580C] overflow-hidden">
                <motion.div
                  initial={prefersReducedMotion ? false : { scale: 1.09, opacity: 0.78 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { duration: 1.4, ease: EASE_OUT_EXPO }
                  }
                  className="w-full h-full"
                >
                  <SlideImage
                    src={DMP_IMAGES.billets}
                    alt="Гангийн үйлдвэрийн бүтээгдэхүүн"
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#050F1E] via-[#07162B]/40 to-transparent" />
              </div>
            </div>

            <motion.div
              {...rise(0.36, 10)}
              className="relative z-10 px-14 py-5 border-t border-white/15 bg-[#050F1E] grid grid-cols-3 gap-8"
            >
              <div>
                <p className="text-[10.5px] text-slate-400 uppercase">Тайлан боловсруулсан</p>
                <p className="text-[15px] font-bold text-white mt-0.5">С.Халиун</p>
                <p className="text-[12px] text-slate-300">Тооллогын нарийн бичиг</p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-400 uppercase">Хянасан</p>
                <p className="text-[15px] font-bold text-white mt-0.5">Г.Мөнгөнцоож</p>
                <p className="text-[12px] text-slate-300">
                  Тооллогын комиссын ахлах, Гангийн үйлдвэрийн дарга
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10.5px] text-slate-400 uppercase">Тайлангийн огноо</p>
                <p className="text-[14.5px] font-bold text-orange-300 mt-0.5">
                  {data.meta.presentedDate}
                </p>
                <p className="text-[12px] text-slate-300">
                  {data.meta.companyName} · {data.meta.website}
                </p>
              </div>
            </motion.div>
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
