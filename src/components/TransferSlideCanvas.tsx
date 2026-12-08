import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Camera } from 'lucide-react';
import { InventoryReportData } from '../types/inventory';
import {
  DMP_IMAGES,
  formatInteger,
  formatMntMillions,
} from '../data/defaultReportData';
import { DmpBrandMark, SlideImage } from './DmpBrandMark';
import { getDepartmentIdentity } from '../utils/departmentTheme';
import {
  AnimatedNumber,
  EASE_OUT_EXPO,
  REDUCED_SLIDE_VARIANTS,
  SLIDE_MORPH_VARIANTS,
  useSlideAnim,
} from './SlideMotion';
import { useSlideScale } from '../hooks/useSlideDeck';

export const TRANSFER_SLIDES_META = [
  { index: 0, code: '01', title: 'Нүүр хуудас', subtitle: 'Үндсэн хөрөнгийн шилжүүлгийн тайлан' },
  { index: 1, code: '02', title: 'Шилжүүлгийн товчоо & Урсгал', subtitle: 'Цех, албад хоорондын хөдөлгөөн' },
  { index: 2, code: '03', title: 'Дэлгэрэнгүй жагсаалт', subtitle: 'Баримт №, Хөрөнгийн код, эд хариуцагч' },
  { index: 3, code: '04', title: 'Фото баримт & Баталгаажуулалт', subtitle: 'Хүлээлцсэн тэмдэглэл ба гарын үсэг' },
];

interface TransferSlideCanvasProps {
  data: InventoryReportData;
  slideIndex: number;
  direction?: number;
  animationKey: number;
  isFullscreen?: boolean;
}

export const TransferSlideCanvas: React.FC<TransferSlideCanvasProps> = ({
  data,
  slideIndex,
  direction = 1,
  animationKey,
  isFullscreen = false,
}) => {
  const { containerRef, scale } = useSlideScale(isFullscreen);
  const { prefersReducedMotion, rise, slideX, pop, lineX, lineY } = useSlideAnim();

  const transfers = data.transfers || [];
  const totalQty = transfers.reduce((s, t) => s + t.quantity, 0);
  const totalOrig = transfers.reduce((s, t) => s + t.originalCostMnt, 0);
  const totalDep = transfers.reduce((s, t) => s + t.accumulatedDepMnt, 0);
  const totalNet = transfers.reduce((s, t) => s + t.netBookValueMnt, 0);
  const approvedCount = transfers.filter((t) => t.status === 'Батлагдсан').length;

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
            {data.meta.orderNumber} · Шилжүүлэг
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
        <span>Гангийн үйлдвэр · Дотоод шилжүүлэг</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">{data.meta.orderNumber}</span>
      </div>
      <div className="flex items-center gap-4 font-mono tabular-nums">
        <span>{data.transferMeta.preparedDate}</span>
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
                src={DMP_IMAGES.billets}
                alt="Гангийн үйлдвэрийн үйлдвэрлэлийн талбай"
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
                    ГАНГИЙН ҮЙЛДВЭР · ҮНДСЭН ХӨРӨНГӨ ШИЛЖҮҮЛЭГ
                  </p>
                </div>
              </div>
              <div className="text-right font-mono text-[13px] text-slate-300 tabular-nums">
                <p>{data.meta.orderNumber} дүгээр тушаал ({data.meta.orderDate})</p>
                <p className="text-orange-300">{data.transferMeta.preparedDate}</p>
              </div>
            </motion.div>

            <div className="relative z-10 px-14 max-w-[980px]">
              <motion.div
                {...lineX(0.12)}
                style={{ transformOrigin: 'left center' }}
                className="w-16 h-1 bg-[#EA580C] mb-4"
              />
              <motion.p {...slideX(0.16, -12)} className="text-[14px] font-medium text-orange-300 mb-3">
                {data.transferMeta.orderRef}
              </motion.p>
              <motion.h1
                {...rise(0.2, 20)}
                className="text-[44px] font-extrabold leading-[1.12] tracking-tight text-white mb-4"
                style={{ textWrap: 'balance' }}
              >
                {data.transferMeta.docTitle}
              </motion.h1>
              <motion.p {...rise(0.26, 12)} className="text-[17px] leading-relaxed text-slate-200 max-w-[820px]">
                {data.transferMeta.summaryNote}
              </motion.p>
            </div>

            <motion.div
              {...rise(0.32, 12)}
              className="relative z-10 px-14 pb-9 pt-5 border-t border-white/15 bg-[#061326]/75 grid grid-cols-4 gap-6"
            >
              <div>
                <p className="text-[11px] text-slate-400 mb-1">НИЙТ ШИЛЖҮҮЛЭГ</p>
                <p className="text-[22px] font-extrabold font-mono tabular-nums text-white">
                  {transfers.length} баримт (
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
                <p className="text-[22px] font-extrabold font-mono tabular-nums text-white">
                  <AnimatedNumber
                    value={totalOrig}
                    formatter={(v) => `${formatMntMillions(v)} сая ₮`}
                    delayMs={300}
                  />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 mb-1">ҮЛДЭГДЭЛ ӨРТӨГ</p>
                <p className="text-[22px] font-extrabold font-mono tabular-nums text-orange-300">
                  <AnimatedNumber
                    value={totalNet}
                    formatter={(v) => `${formatMntMillions(v)} сая ₮`}
                    delayMs={340}
                  />
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400 mb-1">ТАЙЛАН БЭЛТГЭСЭН</p>
                <p className="text-[14px] font-semibold text-white">{data.meta.storekeeperName}</p>
                <p className="text-[12px] text-slate-300">{data.meta.storekeeperTitle}</p>
              </div>
            </motion.div>
          </div>
        );

      case 1:
        return (
          <div className="w-full h-full flex flex-col bg-white">
            {renderHeaderBar(
              '02',
              'Шилжүүлгийн нэгдсэн товчоо ба Цех хоорондын урсгал',
              'НББ-ИЙН ДОТООД ШИЛЖҮҮЛЭГ · ГАНГИЙН ҮЙЛДВЭР'
            )}
            <div className="flex-1 px-14 py-7 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-4 gap-5">
                {[
                  {
                    label: 'Нийт шилжүүлсэн хөрөнгө',
                    raw: totalQty,
                    fmt: (v: number) => `${formatInteger(Math.round(v))} ш`,
                    sub: `${transfers.length} ширхэг баримт (${approvedCount} батлагдсан)`,
                    accent: '#0B2240',
                  },
                  {
                    label: 'Нийт анхны өртөг',
                    raw: totalOrig,
                    fmt: (v: number) => `${formatMntMillions(v)} сая ₮`,
                    sub: 'Шилжүүлсэн хөрөнгийн нийт өртөг',
                    accent: '#0B2240',
                  },
                  {
                    label: 'Хуримтлагдсан элэгдэл',
                    raw: totalDep,
                    fmt: (v: number) => `${formatMntMillions(v)} сая ₮`,
                    sub: 'Өнөөдрийг хүртэл байгуулсан',
                    accent: '#475569',
                  },
                  {
                    label: 'Цэвэр үлдэгдэл өртөг (NBV)',
                    raw: totalNet,
                    fmt: (v: number) => `${formatMntMillions(v)} сая ₮`,
                    sub: 'Шинэ эд хариуцагчид шилжсэн дүн',
                    accent: '#EA580C',
                  },
                ].map((kpi, idx) => (
                  <motion.div
                    key={kpi.label}
                    {...pop(0.1 + idx * 0.06)}
                    className="bg-[#F8FAFC] border border-slate-200 overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="h-1 w-full" style={{ backgroundColor: kpi.accent }} />
                    <div className="p-4">
                      <p className="text-[12px] text-slate-500 font-medium">{kpi.label}</p>
                      <p className="text-[26px] font-extrabold font-mono tabular-nums text-[#0B2240] mt-1">
                        <AnimatedNumber
                          value={kpi.raw}
                          formatter={kpi.fmt}
                          delayMs={180 + idx * 50}
                        />
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">{kpi.sub}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="space-y-3 flex-1">
                <motion.p {...rise(0.26, 8)} className="text-[13px] font-bold text-[#0B2240]">
                  Нэгж, цех хоорондын шилжүүлгийн чиглэл ба өртөг
                </motion.p>
                <div className="grid grid-cols-1 gap-2.5">
                  {transfers.slice(0, 5).map((item, idx) => {
                    const fromTheme = getDepartmentIdentity(item.fromDepartment);
                    const toTheme = getDepartmentIdentity(item.toDepartment);
                    return (
                      <motion.div
                        key={item.id}
                        {...slideX(0.3 + idx * 0.055, -16)}
                        className="px-4 py-3 border border-slate-200 bg-white flex items-center justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="font-mono text-[11.5px] font-bold text-[#C2410C] shrink-0">
                            {item.transferDocNo}
                          </span>
                          <span className="font-mono text-[11.5px] text-slate-500 shrink-0">
                            {item.assetCode}
                          </span>
                          <span className="text-[13.5px] font-bold text-[#0B2240] truncate">
                            {item.assetName}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-[11px] font-mono font-bold">
                          <span style={{ color: `#${fromTheme.textHex}` }}>{fromTheme.code}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#EA580C]" />
                          <span style={{ color: `#${toTheme.textHex}` }}>{toTheme.code}</span>
                        </div>

                        <div className="w-[155px] text-right font-mono tabular-nums shrink-0">
                          <span className="text-[13px] font-bold text-[#0B2240]">
                            {formatMntMillions(item.netBookValueMnt)} сая ₮
                          </span>
                          <span className="block text-[10.5px] text-slate-500">
                            {item.fromCustodian} → {item.toCustodian}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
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
              'Шилжүүлсэн үндсэн хөрөнгийн дэлгэрэнгүй бүртгэл',
              'ТӨХ ШИЛЖҮҮЛГИЙН ХУУДАС · ЭД ХАРИУЦАГЧИЙН ТУЛГАЛТ'
            )}
            <div className="flex-1 px-14 py-6 flex flex-col justify-between">
              <motion.div {...rise(0.08, 12)} className="border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-[12px]">
                  <thead>
                    <tr className="bg-[#0B2240] text-white font-semibold">
                      <th className="py-2.5 px-3">Баримт № / Огноо</th>
                      <th className="py-2.5 px-3">Хөрөнгийн код & Нэр</th>
                      <th className="py-2.5 px-3">Шилжүүлсэн → Хүлээн авсан</th>
                      <th className="py-2.5 px-3">Эд хариуцагч</th>
                      <th className="py-2.5 px-3 text-right">Анхны (сая ₮)</th>
                      <th className="py-2.5 px-3 text-right">Үлдэгдэл (сая ₮)</th>
                      <th className="py-2.5 px-3 text-center">Төлөв</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {transfers.slice(0, 7).map((item, idx) => {
                      const fromT = getDepartmentIdentity(item.fromDepartment);
                      const toT = getDepartmentIdentity(item.toDepartment);
                      return (
                        <motion.tr
                          key={item.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.36, delay: 0.14 + idx * 0.045, ease: EASE_OUT_EXPO }
                          }
                          className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                        >
                          <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-[#0B2240] block">{item.transferDocNo}</span>
                            <span className="text-[11px] text-slate-500">{item.transferDate}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono text-[11px] font-semibold text-[#C2410C] block">
                              {item.assetCode}
                            </span>
                            <span className="font-semibold text-[#0B2240]">{item.assetName}</span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-mono font-bold text-[#0B2240]">
                              {fromT.code} → {toT.code}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate max-w-[230px]">
                              {item.reason}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[11.5px] text-slate-700">
                            {item.fromCustodian} →{' '}
                            <span className="font-semibold text-[#0B2240]">{item.toCustodian}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatMntMillions(item.originalCostMnt)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#0B2240]">
                            {formatMntMillions(item.netBookValueMnt)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`text-[11px] font-semibold ${
                                item.status === 'Батлагдсан'
                                  ? 'text-emerald-700'
                                  : item.status === 'Хүлээлгэн өгсөн'
                                  ? 'text-blue-700'
                                  : 'text-amber-800'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-[#0B2240] font-bold text-[#0B2240]">
                      <td colSpan={4} className="py-2.5 px-3">
                        НИЙТ ШИЛЖҮҮЛГИЙН ДҮН ({transfers.length} баримт · {formatInteger(totalQty)} ш)
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatMntMillions(totalOrig)} сая ₮
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#C2410C]">
                        {formatMntMillions(totalNet)} сая ₮
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </motion.div>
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
              'Хүлээлцэх фото баримт ба Гарын үсгийн баталгаажуулалт',
              'ЭД ХАРИУЦАГЧИЙН КАРТЫН ӨӨРЧЛӨЛТ БА ХЯНАЛТ'
            )}
            <div className="flex-1 px-14 py-6 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-2 gap-4 flex-1">
                {transfers.slice(0, 4).map((item, idx) => {
                  const fromT = getDepartmentIdentity(item.fromDepartment);
                  const toT = getDepartmentIdentity(item.toDepartment);
                  return (
                    <motion.div
                      key={item.id}
                      {...pop(0.1 + idx * 0.06)}
                      className="border border-slate-200 bg-[#F8FAFC] p-3.5 flex gap-3.5 items-stretch transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="w-[155px] h-[112px] overflow-hidden border border-slate-200 bg-white flex items-center justify-center shrink-0">
                        {item.photoDataUrl ? (
                          <img
                            src={item.photoDataUrl}
                            alt={item.assetName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center text-slate-400 px-2">
                            <Camera className="w-6 h-6 mx-auto mb-1 opacity-70" />
                            <p className="text-[10px]">Фото баримт хавсаргах</p>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="font-bold text-[#C2410C]">{item.assetCode}</span>
                            <span className="text-slate-500">{item.transferDocNo}</span>
                          </div>
                          <p className="text-[13.5px] font-bold text-[#0B2240] line-clamp-1 mt-0.5">
                            {item.assetName}
                          </p>
                          <p className="text-[11.5px] font-mono text-slate-700 mt-1">
                            {fromT.code} ({item.fromCustodian}) → {toT.code} ({item.toCustodian})
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                          <span className="text-slate-500">{item.transferDate}</span>
                          <span className="font-bold text-[#0B2240]">
                            Үлдэгдэл: {formatMntMillions(item.netBookValueMnt)} сая ₮
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              <motion.div
                {...rise(0.32, 12)}
                className="p-4 border border-slate-200 bg-[#0B2240] text-white grid grid-cols-3 gap-6 text-[12.5px]"
              >
                <div>
                  <p className="text-[10.5px] font-mono text-slate-400 mb-1">БҮРТГЭЛ ТУЛГАСАН</p>
                  <p className="font-bold text-white">{data.meta.storekeeperName}</p>
                  <p className="text-slate-300 text-[11.5px]">{data.meta.storekeeperTitle}</p>
                </div>
                <div>
                  <p className="text-[10.5px] font-mono text-slate-400 mb-1">ХЯНАСАН</p>
                  <p className="font-bold text-white">{data.meta.plantDirector}</p>
                  <p className="text-slate-300 text-[11.5px]">{data.meta.chiefAccountant}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10.5px] font-mono text-orange-300 mb-1">БАТАЛГААЖУУЛСАН</p>
                  <p className="font-bold text-white">{data.meta.commissionChair}</p>
                  <p className="text-slate-300 text-[11.5px]">{data.transferMeta.preparedDate}</p>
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
