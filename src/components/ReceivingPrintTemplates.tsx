import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Users } from 'lucide-react';
import {
  AcceptanceLineItem,
  AssetAcceptanceActItem,
  InventoryReportData,
} from '../types/inventory';
import { formatExactMnt, formatQty } from '../data/defaultReportData';
import { getNormalizedAssetPhotos } from '../utils/imageUtils';
import { DmpPrintLogo } from './DmpBrandMark';
import { PrintPdfActionButtons } from './PrintPdfActionButtons';

function makeBlankBm1Act(companyName: string): AssetAcceptanceActItem {
  return {
    id: 'blank-bm1',
    actNo: '....',
    actDate: '20 .... он .... сар .... өдөр',
    fiscalYear: '2026',
    kind: 'Үндсэн хөрөнгө',
    department: '',
    receiveLocation: '',
    supplierName: '',
    carrierOrg: '',
    carrierName: '',
    contractNo: '',
    contractDate: '',
    contractTitle: '',
    purposeSummary:
      `“${companyName.replace(/“|”|"/g, '')}”-ийн ...................... алба, цехийн захиалгаар .......................... ХХК-тай 2026 оны ... дугаар сарын ...-ны өдөр байгуулсан №............... гэрээний дагуу нийлүүлэгдсэн үндсэн хөрөнгийг хүлээн авах комисс ажиллав.`,
    arrivedDate: '2026 оны ... дугаар сарын ...-ны өдөр',
    capitalizeDate: '2026 оны ... дугаар сарын ...-ны өдөр',
    conclusionText:
      'Тус үндсэн хөрөнгө нь бүрэн бүтэн, техникийн тодорхойлолтын шаардлагыг хангаж байгаа тул 2026 оны ... дугаар сарын ...-ны өдрөөр үндсэн хөрөнгийн орлогод авахыг шийдвэрлэв.',
    commissionDecisionBm1: '',
    declaredTotalMnt: 0,
    items: [],
    reviewedByEngineerTitle: 'Ерөнхий инженер, ҮТГазрын дарга',
    reviewedByEngineerName: 'Г.Хишигбаяр',
    approvedByTitle: 'СУГ-ын дарга',
    approvedByName: 'Х.Батболд',
    checkedEngineerName: '',
    receivedByName: '',
    commissionMembers: [
      { id: 'b-1', roleTitle: 'Ерөнхий нягтлан бодогч', name: 'Н.Цэнгэл', section: 'reviewed' },
      { id: 'b-2', roleTitle: 'ХАХ-ийн дарга', name: 'С.Өлзийбүрэн', section: 'reviewed' },
      { id: 'b-3', roleTitle: 'ТЗМХ-ийн дарга', name: 'Ч.Алтангэрэл', section: 'reviewed' },
      { id: 'b-4', roleTitle: 'Цех / Албаны дарга', name: '', section: 'reviewed' },
      { id: 'b-5', roleTitle: 'ТЗМХ-ийн ашиглалтын ахлах инженер', name: 'Г.Өлзийсайхан', section: 'member' },
      { id: 'b-6', roleTitle: 'Цех / Албаны хариуцсан инженер', name: '', section: 'member' },
      { id: 'b-7', roleTitle: 'ХАХ-ийн мэргэжилтэн', name: '', section: 'member' },
      { id: 'b-8', roleTitle: 'ГҮ-ийн Нягтлан бодогч', name: 'С.Халиун', section: 'member' },
      { id: 'b-9', roleTitle: 'ГҮ-ийн Нярав', name: 'Г.Амартүвшин', section: 'member' },
    ],
    status: 'Огноо дутуу / Бэлтгэж буй',
  };
}

function formatBm1Date(rawDate: string): string {
  const s = (rawDate || '').trim();
  if (!s || s.includes('...') || s.includes('….')) {
    return '20 .... он .... сар .... өдөр';
  }
  return s;
}

function formatMoneyCell(val: number | undefined, blankWhenZero = true): string {
  const n = Number(val) || 0;
  if (blankWhenZero && Math.abs(n) < 0.0001) return '-';
  return formatExactMnt(n, false);
}

function formatQtyCell(val: number | undefined, blankWhenZero = true): string {
  const n = Number(val) || 0;
  if (blankWhenZero && Math.abs(n) < 0.0001) return '';
  return formatQty(n);
}

interface ReceivingPrintProps {
  data: InventoryReportData;
  initialSelectedId?: string | null;
  onEditAct?: (act: AssetAcceptanceActItem) => void;
  onCreateNewAct?: () => void;
  onApplyLatestCommission?: (act: AssetAcceptanceActItem) => void;
}

export const Bm1FormPrintView: React.FC<ReceivingPrintProps> = ({
  data,
  initialSelectedId = null,
  onEditAct,
  onCreateNewAct,
}) => {
  const acts = data.acceptanceActs || [];
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || acts[0]?.id || 'BLANK'
  );
  const sheetsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSelectedId && (initialSelectedId === 'BLANK' || acts.some((a) => a.id === initialSelectedId))) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId, acts]);

  const actsToRender = useMemo<AssetAcceptanceActItem[]>(() => {
    if (selectedId === 'BLANK') {
      return [makeBlankBm1Act(data.meta.companyName)];
    }
    if (selectedId === 'ALL') {
      return acts;
    }
    const found = acts.find((a) => a.id === selectedId);
    return found ? [found] : [makeBlankBm1Act(data.meta.companyName)];
  }, [acts, selectedId, data.meta.companyName]);

  const activeSingleAct =
    selectedId !== 'ALL' && selectedId !== 'BLANK'
      ? acts.find((a) => a.id === selectedId) || null
      : null;

  const renderSingleBm1 = (act: AssetAcceptanceActItem, isLast: boolean) => {
    const isBlank = act.id === 'blank-bm1';
    const minRows = Math.max(14, act.items.length);
    const paddedRows: (AcceptanceLineItem | null)[] = Array.from(
      { length: minRows },
      (_, idx) => act.items[idx] || null
    );

    const docQtySum = act.items.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
    const docAmtSum = act.items.reduce((s, r) => s + (Number(r.totalPriceMnt) || 0), 0);
    const recQtySum = act.items.reduce(
      (s, r) => s + (Number(r.receivedQuantity ?? r.quantity) || 0),
      0
    );
    const recAmtSum = act.items.reduce(
      (s, r) => s + (Number(r.receivedAmountMnt ?? r.totalPriceMnt) || 0),
      0
    );
    const varQtySum = act.items.reduce((s, r) => s + (Number(r.varianceQuantity) || 0), 0);
    const varAmtSum = act.items.reduce((s, r) => s + (Number(r.varianceAmountMnt) || 0), 0);
    const defQtySum = act.items.reduce((s, r) => s + (Number(r.defectQuantity) || 0), 0);
    const defAmtSum = act.items.reduce((s, r) => s + (Number(r.defectAmountMnt) || 0), 0);

    const cleanCompany = data.meta.companyName.replace(/“|”|"/g, '');

    return (
      <article
        key={act.id}
        className={`font-act-arial w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-4 sm:px-7 py-6 text-[#0F172A] text-[10.5px] leading-[1.35] print:max-w-none print:border-0 print:shadow-none print:p-0 ${
          !isLast ? 'print:break-after-page mb-8 print:mb-0' : ''
        }`}
      >
        {/* Top Standard Header matching НХМаягт БМ-1 */}
        <div className="flex justify-between items-start text-[10px] mb-2">
          <span className="font-bold tracking-tight">НХМаягт БМ-1</span>
          <div className="text-right italic text-slate-800 leading-tight">
            <p>Сангийн сайдын 2017 оны</p>
            <p>347 дугаар тушаалын хавсралт</p>
          </div>
        </div>

        <h2 className="text-[13px] sm:text-[14px] font-extrabold text-center uppercase tracking-tight mb-4">
          ҮНДСЭН ХӨРӨНГӨ ХҮЛЭЭН АВАЛТЫН БАРИМТ
        </h2>

        {/* Receiver org & Right carrier/source document metadata grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-3 mb-2 items-end">
          <div className="md:col-span-5 print:col-span-5 space-y-1">
            <p className="font-bold text-[11.5px] border-b border-black pb-0.5">
              {cleanCompany}
            </p>
            <p className="text-[9.5px] italic text-center text-slate-700">
              (Хүлээн авагч байгууллагын нэр)
            </p>
            {!isBlank && (act.department || act.receiveLocation) && (
              <p className="text-[9.5px] text-slate-700 pt-1">
                Хүлээн авсан цэг:{' '}
                <span className="font-semibold">
                  {act.receiveLocation || act.department}
                </span>
              </p>
            )}
          </div>

          <div className="md:col-span-7 print:col-span-7 space-y-1.5">
            <div className="text-right font-semibold text-[11px]">
              {formatBm1Date(act.actDate)}
            </div>

            <table className="w-full border-collapse text-[10px]">
              <tbody>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold w-[44%]">
                    Тээвэрлэгч байгууллагын нэр
                  </td>
                  <td colSpan={2} className="border border-black px-2 py-1">
                    {isBlank ? '' : act.carrierOrg || act.supplierName}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Тээвэрлэгч
                  </td>
                  <td colSpan={2} className="border border-black px-2 py-1">
                    {isBlank ? '' : act.carrierName || ''}
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 font-semibold">
                    Үндэслэсэн баримтын
                  </td>
                  <td className="border border-black px-2 py-1 text-center font-semibold w-[28%]">
                    Дугаар
                  </td>
                  <td className="border border-black px-2 py-1 text-center font-semibold w-[28%]">
                    Он, сар, өдөр
                  </td>
                </tr>
                <tr>
                  <td className="border border-black px-2 py-1 text-slate-700 min-h-[20px]">
                    {isBlank ? '\u00A0' : `АКТ №${act.actNo} / Гэрээ`}
                  </td>
                  <td className="border border-black px-2 py-1 text-center font-mono text-[9.5px]">
                    {isBlank ? '' : act.contractNo}
                  </td>
                  <td className="border border-black px-2 py-1 text-center text-[9.5px]">
                    {isBlank ? '' : act.contractDate}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 13-Column BM-1 Main Table */}
        <div className="w-full overflow-x-auto print:overflow-visible -mx-1 px-1">
          <table className="w-full min-w-[740px] print:min-w-0 border-collapse text-[9.5px] leading-tight">
            <thead>
              <tr className="bg-slate-50 print:bg-white font-bold text-center">
                <th rowSpan={2} className="border border-black px-1 py-1.5 w-[26px]">
                  №
                </th>
                <th rowSpan={2} className="border border-black px-2 py-1.5 min-w-[175px]">
                  Бараа, материалын үнэт зүйлийн нэр, зэрэг
                </th>
                <th rowSpan={2} className="border border-black px-1 py-1.5 w-[44px]">
                  Код
                </th>
                <th rowSpan={2} className="border border-black px-1 py-1.5 w-[44px]">
                  хэмжих нэгж
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1.5 w-[68px]">
                  Нэг бүрийн үнэ
                </th>
                <th colSpan={2} className="border border-black px-1 py-1">
                  Баримт ёсоор
                </th>
                <th colSpan={2} className="border border-black px-1 py-1">
                  Хүлээн авсан
                </th>
                <th colSpan={2} className="border border-black px-1 py-1">
                  Илүү , дутуу
                </th>
                <th colSpan={2} className="border border-black px-1 py-1">
                  Гологдол гэмтэл
                </th>
              </tr>
              <tr className="bg-slate-50 print:bg-white font-semibold text-center">
                <th className="border border-black px-1 py-1 w-[38px]">Тоо</th>
                <th className="border border-black px-1 py-1 w-[74px]">Дүн</th>
                <th className="border border-black px-1 py-1 w-[38px]">Тоо</th>
                <th className="border border-black px-1 py-1 w-[74px]">Дүн</th>
                <th className="border border-black px-1 py-1 w-[34px]">Тоо</th>
                <th className="border border-black px-1 py-1 w-[56px]">Дүн</th>
                <th className="border border-black px-1 py-1 w-[34px]">Тоо</th>
                <th className="border border-black px-1 py-1 w-[56px]">Дүн</th>
              </tr>
              <tr className="font-bold text-center text-[9.5px]">
                <td className="border border-black py-0.5">A</td>
                <td className="border border-black py-0.5">Б</td>
                <td className="border border-black py-0.5">1</td>
                <td className="border border-black py-0.5">2</td>
                <td className="border border-black py-0.5">3</td>
                <td className="border border-black py-0.5">6</td>
                <td className="border border-black py-0.5">7</td>
                <td className="border border-black py-0.5">8</td>
                <td className="border border-black py-0.5">9</td>
                <td className="border border-black py-0.5">8</td>
                <td className="border border-black py-0.5">9</td>
                <td className="border border-black py-0.5">8</td>
                <td className="border border-black py-0.5">9</td>
              </tr>
            </thead>
            <tbody>
              {paddedRows.map((row, idx) => {
                if (!row) {
                  return (
                    <tr key={`empty-${idx}`} className="h-[20px]">
                      <td className="border border-black px-1 text-center">{idx + 1}</td>
                      <td className="border border-black px-1.5" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1 text-right text-slate-400">
                        {idx >= 4 ? '-' : ''}
                      </td>
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                      <td className="border border-black px-1" />
                    </tr>
                  );
                }

                const rQty = row.receivedQuantity ?? row.quantity;
                const rAmt = row.receivedAmountMnt ?? row.totalPriceMnt;
                const vQty = row.varianceQuantity ?? 0;
                const vAmt = row.varianceAmountMnt ?? 0;
                const dQty = row.defectQuantity ?? 0;
                const dAmt = row.defectAmountMnt ?? 0;

                return (
                  <tr key={row.id} className="min-h-[21px]">
                    <td className="border border-black px-1 py-1 text-center font-medium">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-1.5 py-1 font-medium">
                      {row.name}
                    </td>
                    <td className="border border-black px-1 py-1 text-center font-mono">
                      {row.code || ''}
                    </td>
                    <td className="border border-black px-1 py-1 text-center">
                      {row.unit}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatMoneyCell(row.unitPriceMnt)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatQtyCell(row.quantity, false)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatMoneyCell(row.totalPriceMnt)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatQtyCell(rQty, false)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatMoneyCell(rAmt)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatQtyCell(vQty)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatMoneyCell(vAmt)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatQtyCell(dQty)}
                    </td>
                    <td className="border border-black px-1 py-1 text-right tabular-nums">
                      {formatMoneyCell(dAmt)}
                    </td>
                  </tr>
                );
              })}

              {/* Summary Дүн Row */}
              <tr className="font-bold bg-slate-50/70 print:bg-white">
                <td className="border border-black px-1 py-1" />
                <td className="border border-black px-2 py-1">Дүн</td>
                <td className="border border-black px-1 py-1" />
                <td className="border border-black px-1 py-1" />
                <td className="border border-black px-1 py-1" />
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '-' : formatQtyCell(docQtySum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '-' : formatMoneyCell(docAmtSum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '-' : formatQtyCell(recQtySum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '-' : formatMoneyCell(recAmtSum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '' : formatQtyCell(varQtySum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '' : formatMoneyCell(varAmtSum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '-' : formatQtyCell(defQtySum)}
                </td>
                <td className="border border-black px-1 py-1 text-right tabular-nums">
                  {isBlank ? '' : formatMoneyCell(defAmtSum)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {!isBlank && (act.vatNote || (act.declaredTotalMnt > 0 && Math.abs(act.declaredTotalMnt - docAmtSum) > 1)) && (
          <div className="mt-1.5 text-[9.5px] text-slate-700 flex flex-wrap justify-between gap-2">
            <span>{act.vatNote ? `Тэмдэглэл: ${act.vatNote}` : ''}</span>
            <span className="font-bold">
              Актад батлагдсан нийт дүн: {formatExactMnt(act.declaredTotalMnt)}
            </span>
          </div>
        )}

        {/* Commission Decision Line */}
        <div className="mt-5 mb-6 flex items-baseline gap-2">
          <span className="font-bold text-[10.5px] shrink-0">
            Илүү, дутуу, гологдол, гэмтлийн талаархи комиссын шийдвэр
          </span>
          <span className="flex-1 border-b border-black min-h-[16px] px-1 text-[10px]">
            {isBlank ? '' : act.commissionDecisionBm1 || ''}
          </span>
        </div>

        {/* 2x2 Signature Grid matching image */}
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-8 gap-y-5 text-[10.5px] pt-1">
          <div className="flex items-baseline gap-1">
            <span className="font-bold shrink-0">Нийлүүлэгч байгууллага:</span>
            <span className="flex-1 border-b border-dotted border-black text-center text-[9.5px] truncate">
              {isBlank ? '' : act.supplierName}
            </span>
            <span>/</span>
            <span className="w-24 border-b border-dotted border-black" />
            <span>/</span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="font-bold shrink-0">Зөвшөөрсөн тээвэрлэгч:</span>
            <span className="flex-1 border-b border-dotted border-black text-center text-[9.5px] truncate">
              {isBlank ? '' : act.carrierOrg || ''}
            </span>
            <span>/</span>
            <span className="w-24 border-b border-dotted border-black" />
            <span>/</span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="font-bold shrink-0">Шалгасан инженер:</span>
            <span className="flex-1 border-b border-dotted border-black" />
            <span>/</span>
            <span className="w-28 border-b border-dotted border-black text-center font-medium">
              {isBlank ? '' : act.checkedEngineerName || ''}
            </span>
            <span>/</span>
          </div>

          <div className="flex items-baseline gap-1">
            <span className="font-bold shrink-0">Хүлээн авсан:</span>
            <span className="flex-1 border-b border-dotted border-black" />
            <span>/</span>
            <span className="w-28 border-b border-dotted border-black text-center font-medium">
              {isBlank ? '' : act.receivedByName || ''}
            </span>
            <span>/</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-2.5 sm:px-6 py-4 sm:py-6 space-y-4 print:p-0 print:max-w-none">
      {/* Toolbar */}
      <div className="v35-card rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            Маягт сонгох:
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl max-w-full sm:max-w-[440px]"
          >
            <option value="BLANK">Хоосон НХМаягт БМ-1 (Гар аргаар бөглөх загвар)</option>
            <option value="ALL">Бүх баримтууд ({acts.length} ш) — Бөөнөөр хэвлэх</option>
            {acts.map((act) => (
              <option key={act.id} value={act.id}>
                АКТ №{act.actNo} · {act.items[0]?.name || act.contractTitle} ·{' '}
                {act.declaredTotalMnt > 0 ? formatExactMnt(act.declaredTotalMnt) : 'Жин / Түүхий эд'}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSingleAct && onEditAct && (
            <button
              type="button"
              onClick={() => onEditAct(activeSingleAct)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Мэдээлэл засах</span>
            </button>
          )}
          {onCreateNewAct && (
            <button
              type="button"
              onClick={onCreateNewAct}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800/70 hover:bg-orange-100 dark:hover:bg-orange-950/80 rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Шинэ БМ-1 бэлтгэх</span>
            </button>
          )}
          <PrintPdfActionButtons
            sheetsContainerRef={sheetsRef}
            pdfFileName={
              selectedId === 'BLANK'
                ? 'BM1-Hooson-Mayagt'
                : selectedId === 'ALL'
                ? 'BM1-Buh-Barimt'
                : activeSingleAct
                ? `BM1-Act-${activeSingleAct.actNo}`
                : 'BM1-Mayagt'
            }
          />
        </div>
      </div>

      {/* Render Sheets */}
      <div ref={sheetsRef} className="space-y-6 print:space-y-0">
        {actsToRender.map((act, idx) =>
          renderSingleBm1(act, idx === actsToRender.length - 1)
        )}
      </div>
    </div>
  );
};

export const AcceptanceActPrintView: React.FC<ReceivingPrintProps> = ({
  data,
  initialSelectedId = null,
  onEditAct,
  onCreateNewAct,
  onApplyLatestCommission,
}) => {
  const acts = data.acceptanceActs || [];
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || acts[0]?.id || 'BLANK'
  );
  const [includePhotos, setIncludePhotos] = useState<boolean>(true);
  const sheetsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSelectedId && (initialSelectedId === 'BLANK' || acts.some((a) => a.id === initialSelectedId))) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId, acts]);

  const actsToRender = useMemo<AssetAcceptanceActItem[]>(() => {
    if (selectedId === 'BLANK') {
      return [makeBlankBm1Act(data.meta.companyName)];
    }
    if (selectedId === 'ALL') {
      return acts;
    }
    const found = acts.find((a) => a.id === selectedId);
    return found ? [found] : [makeBlankBm1Act(data.meta.companyName)];
  }, [acts, selectedId, data.meta.companyName]);

  const activeSingleAct =
    selectedId !== 'ALL' && selectedId !== 'BLANK'
      ? acts.find((a) => a.id === selectedId) || null
      : null;

  const renderSingleAct = (act: AssetAcceptanceActItem, isLast: boolean) => {
    const photos = getNormalizedAssetPhotos(act);
    const hasSplitSections = act.commissionMembers.some((m) => m.section === 'reviewed');
    const reviewedMembers = act.commissionMembers.filter((m) => m.section === 'reviewed');
    const generalMembers = hasSplitSections
      ? act.commissionMembers.filter((m) => m.section !== 'reviewed')
      : act.commissionMembers;

    const cleanCompany = data.meta.companyName.replace(/“|”|"/g, '');

    return (
      <article
        key={act.id}
        className={`font-act-arial w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-6 sm:px-11 py-8 text-[#0F172A] text-[12px] leading-[1.5] print:max-w-none print:border-0 print:shadow-none print:p-0 ${
          !isLast ? 'print:break-after-page mb-8 print:mb-0' : ''
        }`}
      >
        {/* Subtle top brand mark */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-4">
          <DmpPrintLogo />
          <span className="text-[10px] font-mono text-slate-500">
            АКТ №{act.actNo} · {act.department || cleanCompany}
          </span>
        </div>

        {/* Танилцсан / Батлав 2-Col Official Header */}
        <div className="grid grid-cols-2 gap-6 sm:gap-10 text-[11.5px] leading-[1.4] mb-5">
          <div>
            <p className="font-semibold">
              Танилцсан: “{cleanCompany}”-ийн {act.reviewedByEngineerTitle}
            </p>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="flex-1 border-b border-dotted border-black" />
              <span className="font-semibold shrink-0">{act.reviewedByEngineerName}</span>
            </div>
          </div>

          <div>
            <p className="font-semibold">
              Батлав: “{cleanCompany}”-ийн {act.approvedByTitle}
            </p>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="flex-1 border-b border-dotted border-black" />
              <span className="font-semibold shrink-0">{act.approvedByName}</span>
            </div>
          </div>
        </div>

        {/* Date Line */}
        <p className="text-[11.5px] font-medium mb-3">{act.actDate}</p>

        {/* Centered Act Number Heading */}
        <h2 className="text-[15px] font-extrabold text-center tracking-wide mb-4">
          АКТ №{act.actNo}
        </h2>

        {/* Purpose & Commission Narrative */}
        <div className="space-y-2.5 text-justify text-[12px] mb-4">
          <p>{act.purposeSummary}</p>
          <p>
            Комиссын бүрэлдэхүүнд{' '}
            {(hasSplitSections ? generalMembers : act.commissionMembers)
              .filter((m) => m.name.trim())
              .map((m) => `${m.roleTitle} ${m.name}`)
              .join(', ') || 'томилогдсон гишүүд'}{' '}
            нар ажиллаж, {act.receiveLocation || act.department || '....................................'}-д хүлээн авав.
          </p>
        </div>

        {/* Contract Line */}
        {act.contractNo && (
          <p className="font-bold text-[11.5px] text-center mb-3">
            Гэрээний дугаар № {act.contractNo}
            {act.contractDate ? ` (${act.contractDate})` : ''}
          </p>
        )}

        {/* Itemized Table */}
        <div className="mb-4 w-full overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[460px] print:min-w-0 border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-50 print:bg-white font-bold">
                <th className="border border-slate-700 px-2 py-1.5 w-9 text-center">№</th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-left">
                  Хөрөнгө, тоног төхөөрөмжийн нэр
                </th>
                <th className="border border-slate-700 px-2 py-1.5 w-16 text-center">Хэмжих</th>
                <th className="border border-slate-700 px-2 py-1.5 w-16 text-right">Тоо</th>
                <th className="border border-slate-700 px-2.5 py-1.5 w-28 text-right">Нэгж үнэ</th>
                <th className="border border-slate-700 px-2.5 py-1.5 w-32 text-right">Нийт дүн</th>
              </tr>
            </thead>
            <tbody>
              {act.items.length === 0 ? (
                <tr className="h-12">
                  <td className="border border-slate-700 px-2 text-center">1</td>
                  <td className="border border-slate-700 px-2.5" />
                  <td className="border border-slate-700 px-2" />
                  <td className="border border-slate-700 px-2" />
                  <td className="border border-slate-700 px-2.5" />
                  <td className="border border-slate-700 px-2.5" />
                </tr>
              ) : (
                act.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="border border-slate-700 px-2 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-700 px-2.5 py-1 font-medium">{item.name}</td>
                    <td className="border border-slate-700 px-2 py-1 text-center">{item.unit}</td>
                    <td className="border border-slate-700 px-2 py-1 text-right tabular-nums">
                      {formatQty(item.quantity)}
                    </td>
                    <td className="border border-slate-700 px-2.5 py-1 text-right tabular-nums">
                      {item.unitPriceMnt > 0 ? formatExactMnt(item.unitPriceMnt) : '-'}
                    </td>
                    <td className="border border-slate-700 px-2.5 py-1 text-right tabular-nums font-medium">
                      {item.totalPriceMnt > 0 ? formatExactMnt(item.totalPriceMnt) : '-'}
                    </td>
                  </tr>
                ))
              )}

              {act.vatNote && (
                <tr>
                  <td colSpan={5} className="border border-slate-700 px-2.5 py-1 text-right italic text-slate-700">
                    {act.vatNote}
                  </td>
                  <td className="border border-slate-700 px-2.5 py-1 text-right font-semibold tabular-nums">
                    {act.declaredTotalMnt > 0 ? formatExactMnt(act.declaredTotalMnt) : '-'}
                  </td>
                </tr>
              )}

              <tr className="font-bold bg-slate-50/70 print:bg-white">
                <td colSpan={5} className="border border-slate-700 px-2.5 py-1.5 text-right">
                  Нийт дүн:
                </td>
                <td className="border border-slate-700 px-2.5 py-1.5 text-right tabular-nums">
                  {act.declaredTotalMnt > 0
                    ? formatExactMnt(act.declaredTotalMnt)
                    : act.items[0]
                    ? `${formatQty(act.items[0].quantity)} ${act.items[0].unit}`
                    : '-'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Conclusion Paragraph */}
        <p className="text-justify text-[12px] mb-5">{act.conclusionText}</p>

        {/* Optional Photo Evidence */}
        {includePhotos && photos.length > 0 && (
          <div className="mb-5">
            <p className="text-[10.5px] font-bold mb-1.5 text-slate-700">
              Хавсаргасан фото зураг ({photos.length}):
            </p>
            <div className="grid grid-cols-2 gap-2 border border-slate-500 p-2 bg-white">
              {photos.slice(0, 4).map((src, pIdx) => (
                <div key={pIdx} className="h-[135px] border border-slate-300 flex items-center justify-center p-1 overflow-hidden">
                  <img src={src} alt={`Зураг ${pIdx + 1}`} className="w-full h-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Commission Members Signature Block */}
        <div className="space-y-2.5 text-[11.5px]">
          <p className="font-bold">Сэлбэг, бараа материал хүлээн авах комиссын гишүүд:</p>

          {hasSplitSections && reviewedMembers.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="font-semibold italic text-slate-800">Хянасан:</p>
              {reviewedMembers.map((m) => (
                <div key={m.id} className="grid grid-cols-12 items-baseline gap-2 pl-2">
                  <span className="col-span-5">{m.roleTitle}</span>
                  <span className="col-span-4 border-b border-dotted border-slate-500" />
                  <span
                    className={`col-span-3 font-medium text-right ${
                      !m.name.trim() ? 'border-b border-dotted border-slate-400 min-h-[14px]' : ''
                    }`}
                  >
                    {m.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            {hasSplitSections && (
              <p className="font-semibold italic text-slate-800">Хүлээн авсан гишүүд:</p>
            )}
            {generalMembers.map((m) => (
              <div key={m.id} className="grid grid-cols-12 items-baseline gap-2 pl-2">
                <span className="col-span-5">{m.roleTitle}</span>
                <span className="col-span-4 border-b border-dotted border-slate-500" />
                <span
                  className={`col-span-3 font-medium text-right ${
                    !m.name.trim() ? 'border-b border-dotted border-slate-400 min-h-[14px]' : ''
                  }`}
                >
                  {m.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-[1100px] mx-auto px-2.5 sm:px-6 py-4 sm:py-6 space-y-4 print:p-0 print:max-w-none">
      {/* Toolbar */}
      <div className="v35-card rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            Хүлээн авах АКТ:
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl max-w-full sm:max-w-[430px]"
          >
            <option value="BLANK">Хоосон Комиссын АКТ (Бэлэн загвар)</option>
            <option value="ALL">Бүх АКТ ({acts.length} ш) — Бөөнөөр хэвлэх</option>
            {acts.map((act) => (
              <option key={act.id} value={act.id}>
                АКТ №{act.actNo} · {act.items[0]?.name || act.contractTitle} ·{' '}
                {act.status === 'Огноо дутуу / Бэлтгэж буй' ? 'Огноо дутуу' : 'Орлогод авсан'}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 ml-1 cursor-pointer">
            <input
              type="checkbox"
              checked={includePhotos}
              onChange={(e) => setIncludePhotos(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Зураг хавсаргах</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSingleAct &&
            onApplyLatestCommission &&
            (!activeSingleAct.commissionMembers.some((m) => m.section === 'reviewed') ||
              !activeSingleAct.commissionMembers.some((m) => m.name.includes('Өлзийбүрэн'))) && (
              <button
                type="button"
                onClick={() => onApplyLatestCommission(activeSingleAct)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 rounded-xl cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Комиссыг сүүлийн актаар шинэчлэх</span>
              </button>
            )}
          {activeSingleAct && onEditAct && (
            <button
              type="button"
              onClick={() => onEditAct(activeSingleAct)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B1736] dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Мэдээлэл засах / Гүйцээх</span>
            </button>
          )}
          {onCreateNewAct && (
            <button
              type="button"
              onClick={onCreateNewAct}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800/70 hover:bg-orange-100 dark:hover:bg-orange-950/80 rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Шинэ акт бэлтгэх</span>
            </button>
          )}
          <PrintPdfActionButtons
            sheetsContainerRef={sheetsRef}
            pdfFileName={
              selectedId === 'BLANK'
                ? 'AKT-Hooson-Mayagt'
                : selectedId === 'ALL'
                ? 'AKT-Buh-Barimt'
                : activeSingleAct
                ? `AKT-${activeSingleAct.actNo}`
                : 'AKT-Mayagt'
            }
          />
        </div>
      </div>

      {/* Render Sheets */}
      <div ref={sheetsRef} className="space-y-6 print:space-y-0">
        {actsToRender.map((act, idx) =>
          renderSingleAct(act, idx === actsToRender.length - 1)
        )}
      </div>
    </div>
  );
};
