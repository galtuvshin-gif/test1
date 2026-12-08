import React, { useEffect, useRef, useState } from 'react';
import {
  AssetTransferItem,
  InventoryReportData,
  TransferFormType,
  WriteOffAssetItem,
} from '../types/inventory';
import {
  DEFAULT_ACCOUNTANT_REPORT,
  formatExactMnt,
  formatExactMntFromMillions,
  formatInteger,
  formatMntMillions,
  formatQty,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { DmpPrintLogo } from './DmpBrandMark';
import { PrintPdfActionButtons } from './PrintPdfActionButtons';
import { groupDepartmentsByUnitType } from '../utils/departmentTheme';

type CostUnitMode = 'mnt' | 'million';

function formatOfficialCost(millions: number | undefined, mode: CostUnitMode): string {
  const val = Number(millions) || 0;
  if (mode === 'million') {
    return `${formatSmartMntMillions(val)} сая ₮`;
  }
  return formatExactMntFromMillions(val);
}

function getEngineerLabelByCategory(category?: WriteOffAssetItem['assetCategoryType']): string | null {
  switch (category) {
    case 'Компьютер, дагалдах хэрэгсэл':
    case 'Оффисын тоног төхөөрөмж':
      return 'МТХ-ны компьютер сүлжээний инженер';
    case 'Барилга байгууламж':
    case 'Барилга':
    case 'Байгууламж':
      return 'Барилгын инженер';
    case 'Нийтийн эзэмшил':
    case 'Дэд бүтэц, шугам сүлжээ':
      return 'ҮШСЦ / Барилга, инженерийн шугам хариуцсан инженер';
    case 'Газар':
      return 'Өмч, газрын харилцааны мэргэжилтэн';
    case 'Тээврийн хэрэгсэл, машин механизм':
    case 'Тээврийн хэрэгсэл':
    case 'Машин, механизм':
      return 'ТЗМХ-ийн инженер';
    case 'Тавилга, эд хогшил':
      return null;
    case 'Үйлдвэрийн тоног төхөөрөмж':
    case 'Тоног төхөөрөмж':
    case 'Бусад хөрөнгө':
    default:
      return 'Тухайн тоног төхөөрөмж хариуцсан инженер';
  }
}

const PhotoPairBox: React.FC<{
  photo1?: string;
  photo2?: string;
  label1?: string;
  label2?: string;
  heightClass?: string;
}> = ({
  photo1,
  photo2,
  label1 = 'Зураг 1 (Одоогийн байдал)',
  label2 = 'Зураг 2 (2 дахь өнцөг / Бар код)',
  heightClass = 'h-[165px]',
}) => (
  <div className={`grid grid-cols-2 border border-slate-600 divide-x divide-slate-600 bg-white ${heightClass}`}>
    <div className="flex items-center justify-center p-1.5 overflow-hidden relative">
      {photo1 ? (
        <img src={photo1} alt={label1} className="w-full h-full object-contain" />
      ) : (
        <span className="text-[10px] text-slate-400 italic text-center px-2">{label1}</span>
      )}
    </div>
    <div className="flex items-center justify-center p-1.5 overflow-hidden relative">
      {photo2 ? (
        <img src={photo2} alt={label2} className="w-full h-full object-contain" />
      ) : (
        <span className="text-[10px] text-slate-400 italic text-center px-2">{label2}</span>
      )}
    </div>
  </div>
);

interface TransferActTemplateProps {
  data: InventoryReportData;
  initialSelectedId?: string | null;
}

export const TransferActTemplate: React.FC<TransferActTemplateProps> = ({
  data,
  initialSelectedId = null,
}) => {
  const transfers = data.transfers || [];
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || (transfers[0]?.id ?? 'SUMMARY')
  );
  const [formOverride, setFormOverride] = useState<'AUTO' | TransferFormType>('AUTO');
  const [includePhotos, setIncludePhotos] = useState<boolean>(true);
  const [costMode, setCostMode] = useState<CostUnitMode>('mnt');
  const sheetsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSelectedId && transfers.some((t) => t.id === initialSelectedId)) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId, transfers]);

  const singleItem =
    selectedId !== 'ALL_FORMS' && selectedId !== 'SUMMARY'
      ? transfers.find((t) => t.id === selectedId) || transfers[0] || null
      : null;

  const itemsToPrintAsForms: AssetTransferItem[] =
    selectedId === 'ALL_FORMS'
      ? transfers
      : singleItem
      ? [singleItem]
      : [];

  const renderSingleTransferSheet = (item: AssetTransferItem, isLast: boolean) => {
    const activeForm: TransferFormType =
      formOverride === 'AUTO'
        ? item.formType || 'ҮХ-4 Дотоод шилжүүлэг'
        : formOverride;

    const pageBreakClass = !isLast ? 'print:break-after-page mb-8 print:mb-0' : '';

    if (activeForm === 'ҮХ-1 Хүлээн авах, шилжүүлэх') {
      return (
        <article
          key={item.id}
          className={`w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] text-[11.5px] leading-[1.45] print:max-w-none print:border-0 print:shadow-none print:p-0 ${pageBreakClass}`}
        >
          {/* Top Standard Form Ref */}
          <div className="flex justify-between items-start text-[10px] mb-1.5">
            <span className="font-bold">НХМаягт ҮХ-1</span>
            <div className="text-right italic text-slate-700 leading-tight">
              <p>Сангийн сайдын 2017 оны</p>
              <p>347 дугаар тушаалын хавсралт</p>
            </div>
          </div>

          {/* DMP Header & Title */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-300 pb-2 mb-2.5">
            <DmpPrintLogo />
            <h2 className="text-[13.5px] font-extrabold text-[#1E3A8A] uppercase text-center flex-1 tracking-tight">
              ҮНДСЭН ХӨРӨНГӨ ХҮЛЭЭН АВАХ, ШИЛЖҮҮЛЭХ БАРИМТ № {item.transferDocNo}
            </h2>
          </div>

          {/* Org & Date */}
          <div className="flex items-start justify-between text-[11px] mb-3">
            <div>
              <p className="font-semibold">"{data.meta.companyName.replace(/“|”|"/g, '')}"</p>
              <p className="text-[9.5px] italic text-center text-slate-600">(Байгууллагын нэр)</p>
            </div>
            <p className="font-medium tabular-nums">{item.transferDate}</p>
          </div>

          {/* Numbered Lines 1-4 */}
          <div className="space-y-1.5 mb-2.5">
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-bold">
                1 &nbsp;&nbsp; Хэлтэс, цех, нэгжийн нэр:
              </span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-medium">
                {item.fromDepartment} → {item.toDepartment}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-bold">
                2 &nbsp;&nbsp; Үндсэн хөрөнгийн нэр:
              </span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-semibold text-[#0B2240]">
                {item.assetName}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-bold">
                3 &nbsp;&nbsp; Үндсэн хөрөнгийн код:
              </span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono">
                {item.assetCode}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-bold">
                4 &nbsp;&nbsp; Анхны өртөг (худалдан авсан үнэ):
              </span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono tabular-nums font-semibold">
                {formatOfficialCost(item.originalCostMnt, costMode)}
              </span>
            </div>
          </div>

          {/* Clauses 5-7 */}
          <div className="space-y-1.5 mb-3 text-[11px]">
            <p>
              <span className="font-bold mr-3">5</span>
              <span>{data.meta.orderDate}</span>-ний{' '}
              <span className="underline decoration-slate-400 px-1">{data.meta.orderNumber}</span>{' '}
              тоот тушаал (гэрээ/шийдвэр)-ийг үндэслэн{' '}
              <span className="underline decoration-slate-400 px-1">{item.fromDepartment}</span>-аас
              ашиглалтанд хүлээн авах (хүлээлгэн өгөх){' '}
              <span className="font-semibold underline decoration-slate-400 px-1">
                {item.assetName} ({item.quantity} ш)
              </span>{' '}
              үзлэг шалгалт хийв.
            </p>
            <p>
              <span className="font-bold mr-3">6</span>
              Хүлээн авах (хүлээлгэн өгөх) үед үндсэн хөрөнгө{' '}
              <span className="underline decoration-slate-400 px-1">
                {item.conditionNote || 'хэвийн ажиллагаатай, иж бүрдэл бүрэн'}, {item.quantity} ш
              </span>{' '}
              (чанар байдал, тоо бичнэ) байв.
            </p>
            <p>
              <span className="font-bold mr-3">7</span>
              Элэгдлийн дүн{' '}
              <span className="underline decoration-slate-400 font-mono tabular-nums px-2">
                {formatOfficialCost(item.accumulatedDepMnt, costMode)}
              </span>
              , үлдэгдэл өртөг{' '}
              <span className="underline decoration-slate-400 font-mono tabular-nums font-semibold px-2">
                {formatOfficialCost(item.netBookValueMnt, costMode)}
              </span>{' '}
              байв.
            </p>
          </div>

          {/* ҮХ-1 Table */}
          <table className="w-full border-collapse border border-slate-600 text-[10.5px] mb-3">
            <thead>
              <tr className="bg-slate-50 text-center">
                <th className="border border-slate-600 py-1 px-1.5 w-8">№</th>
                <th className="border border-slate-600 py-1 px-2">
                  Үйлдвэрлэсэн улс (байгууллага)
                </th>
                <th className="border border-slate-600 py-1 px-2">
                  Ашиглалтанд орсон, он, сар, өдөр
                </th>
                <th className="border border-slate-600 py-1 px-2">
                  Хөрөнгийн хувийн хэргийн дугаар /бүртгэлийн дугаар
                </th>
                <th className="border border-slate-600 py-1 px-2">
                  Элэгдэл тооцсон сүүлчийн он, сар, өдөр
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-center font-mono">
                <td className="border border-slate-600 py-1.5 px-1.5">1</td>
                <td className="border border-slate-600 py-1.5 px-2 font-sans">
                  {item.manufacturerCountry || '—'}
                </td>
                <td className="border border-slate-600 py-1.5 px-2">
                  {item.commissionedDate || '—'}
                </td>
                <td className="border border-slate-600 py-1.5 px-2">
                  {[item.dossierNo, item.registrationNo].filter(Boolean).join(' / ') || '—'}
                </td>
                <td className="border border-slate-600 py-1.5 px-2">
                  {item.lastDepDate || '—'}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-600 py-1.5 px-1.5 text-center font-mono">2</td>
                <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
                <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
                <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
                <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
              </tr>
            </tbody>
          </table>

          {/* Clause 8 & Photo Pair */}
          <div className="mb-3">
            <p className="font-bold mb-1">
              8 &nbsp;&nbsp; Хөрөнгийн шинж, чанар, техникийн үзүүлэлтийн тухай товч тодорхойлолт:
            </p>
            <p className="border-b border-slate-500 pb-1 mb-2 min-h-[18px]">
              {item.conditionNote || item.reason}
            </p>
            {includePhotos && (
              <PhotoPairBox
                photo1={item.photoDataUrl}
                photo2={item.photoDataUrl2}
                heightClass="h-[150px]"
              />
            )}
          </div>

          {/* Clauses 9-10 */}
          <div className="space-y-2 mb-5">
            <div>
              <p className="font-bold">9 &nbsp;&nbsp; Комиссын эцсийн дүгнэлт, шийдвэр:</p>
              <p className="border-b border-slate-500 pb-0.5 min-h-[18px]">
                {item.conclusionNote || item.reason}
              </p>
            </div>
            <div>
              <p className="font-bold">10 &nbsp; Хавсралт (хөрөнгийн дагалдах бичиг баримт):</p>
              <p className="border-b border-slate-500 pb-0.5 min-h-[18px]">
                {item.attachmentsNote || 'Техникийн паспорт, эд хариуцагчийн карт, фото зураг'}
              </p>
            </div>
          </div>

          {/* Signatures */}
          <div className="space-y-2 text-[11px]">
            <p className="font-bold">Танилцсан:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Гангийн үйлдвэрийн дарга</span>
              <span className="col-span-6 text-right font-medium">
                /{data.meta.plantDirector}/
              </span>
            </div>

            <p className="font-bold pt-1">Хүлээн авсан:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Хариуцсан нэгжийн дарга ({item.toDeptHead || item.toDepartment})</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Эд хариуцагч ({item.toCustodian})</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>

            <p className="font-bold pt-1">Хүлээлгэн өгсөн:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">ГҮ-ийн нягтлан бодогч</span>
              <span className="col-span-6 text-right font-medium">
                /{item.fromAccountant || 'С.Халиун'}/
              </span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">ГҮ-ийн нярав</span>
              <span className="col-span-6 text-right font-medium">
                /{data.meta.storekeeperName}/
              </span>
            </div>
          </div>
        </article>
      );
    }

    if (activeForm === 'ҮХ-2 Өргөтгөл, их засвар') {
      return (
        <article
          key={item.id}
          className={`w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] text-[11.5px] leading-[1.45] print:max-w-none print:border-0 print:shadow-none print:p-0 ${pageBreakClass}`}
        >
          {/* Top Ref */}
          <div className="flex justify-between items-start text-[10px] mb-1.5">
            <span className="font-bold">НХМаягт ҮХ-2</span>
            <div className="text-right italic text-slate-700 leading-tight">
              <p>Сангийн сайдын 2017 оны</p>
              <p>347 дугаар тушаалын хавсралт</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-b border-slate-300 pb-2 mb-2.5">
            <DmpPrintLogo />
            <h2 className="text-[12.5px] font-extrabold text-[#1E3A8A] uppercase text-center flex-1 leading-snug">
              ҮНДСЭН ХӨРӨНГИЙН ӨРГӨТГӨЛ, САЙЖРУУЛАЛТ, ИХ ЗАСВАРЫГ
              <br />
              ХҮЛЭЭН АВАХ БАРИМТ № {item.transferDocNo}
            </h2>
          </div>

          <div className="flex items-start justify-between text-[11px] mb-3">
            <div>
              <p className="font-semibold">Дарханы төмөрлөгийн үйлдвэр ХХК</p>
              <p className="text-[9.5px] italic text-center text-slate-600">(Байгууллагын нэр)</p>
            </div>
            <p className="font-medium tabular-nums">{item.transferDate}</p>
          </div>

          <div className="space-y-1.5 mb-3">
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-medium">1 &nbsp; Хэлтэс, цех, нэгжийн нэр:</span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-medium">
                {item.toDepartment}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-medium">2 &nbsp; Их засвар хийсэн хөрөнгийн нэр:</span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-semibold text-[#0B2240]">
                {item.assetName}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-medium">3 &nbsp; Их засвар хийсэн хөрөнгийн код:</span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono">
                {item.assetCode}
              </span>
            </div>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-5 font-medium">4 &nbsp; Анхны өртөг :</span>
              <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono tabular-nums font-semibold">
                {formatOfficialCost(item.originalCostMnt, costMode)}
              </span>
            </div>
          </div>

          <div className="space-y-2 mb-3 text-[11px]">
            <p className="leading-relaxed">
              <span className="font-medium mr-3">5</span>
              <span className="underline decoration-slate-400 px-1">
                {item.repairStartDate || '2026 оны __ сарын __-ны өдрөөс'}
              </span>{' '}
              <span className="underline decoration-slate-400 px-1">
                {item.repairEndDate || '2026 оны __ сарын __-ны өдөр'}
              </span>{' '}
              хүртэл{' '}
              <span className="underline decoration-slate-400 font-mono px-1">
                {item.repairDays || '__'}
              </span>{' '}
              хоног{' '}
              <span className="underline decoration-slate-400 px-1">
                {item.repairType || 'төлөвлөгөөт (төлөвлөгөөт бус) их засвар (өргөтгөл, сайжруулалт)'}
              </span>
              -ыг хийв.
            </p>

            <div>
              <p className="mb-1">
                <span className="mr-3">6</span>
                Энэ ажлыг хийсэн тухай тэмдэглэл (хэрэв бүрэн биш хийсэн бол шалтгааныг тодорхой бичнэ)
              </p>
              <p className="border-b border-slate-500 pb-1 min-h-[20px] pl-6">
                {item.reason} {item.conditionNote ? `— ${item.conditionNote}` : ''}
              </p>
              <div className="border-b border-slate-400 h-5 ml-6" />
            </div>

            <p className="leading-relaxed">
              <span className="mr-3">7</span>
              Өргөтгөл, сайжруулалт, их засвар хийсний дараа{' '}
              <span className="underline decoration-slate-400 px-1">
                {item.trialPeriod ||
                  '2026 оны .. сарын ..-ны өдрөөс 2026 оны .. сарын ..-ны өдөр хүртэл туршилт хийж ашиглалтад хүлээлгэн өгөв.'}
              </span>
            </p>
            <div className="grid grid-cols-12 items-baseline gap-2">
              <span className="col-span-4">Засвар хийсэн ашиглах хугацаа:</span>
              <span className="col-span-8 border-b border-slate-500 pb-0.5 font-medium">
                {item.extendedUsefulLife || '—'}
              </span>
            </div>
          </div>

          {/* ҮХ-2 Capitalized Costs Table */}
          <table className="w-full border-collapse border border-slate-700 text-[10.5px] mb-4">
            <thead>
              <tr>
                <th rowSpan={2} colSpan={2} className="border border-slate-700 py-1.5 px-2 text-center font-bold">
                  Үзүүлэлт
                </th>
                <th colSpan={3} className="border border-slate-700 py-1 px-2 text-center font-bold">
                  Капиталчлагдах зардлын дүн
                </th>
              </tr>
              <tr className="text-center">
                <th className="border border-slate-700 py-1 px-2 font-medium w-28">Өргөтгөл</th>
                <th className="border border-slate-700 py-1 px-2 font-medium w-28">Сайжруулалт</th>
                <th className="border border-slate-700 py-1 px-2 font-bold w-28">Их засвар</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td rowSpan={2} className="border border-slate-700 py-1.5 px-2 text-center w-32 font-medium">
                  Гүйцэтгэсэн ажил
                </td>
                <td className="border border-slate-700 py-1.5 px-2 w-24">Төлөвлөгөө</td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                  {item.plannedUpgradeCost ? formatOfficialCost(item.plannedUpgradeCost, costMode) : '-'}
                </td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                  {item.plannedImprovementCost
                    ? formatOfficialCost(item.plannedImprovementCost, costMode)
                    : '-'}
                </td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                  {item.plannedOverhaulCost ? formatOfficialCost(item.plannedOverhaulCost, costMode) : '-'}
                </td>
              </tr>
              <tr>
                <td className="border border-slate-700 py-1.5 px-2">Гүйцэтгэл</td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                  {item.actualUpgradeCost ? formatOfficialCost(item.actualUpgradeCost, costMode) : '-'}
                </td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                  {item.actualImprovementCost
                    ? formatOfficialCost(item.actualImprovementCost, costMode)
                    : '-'}
                </td>
                <td className="border border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums font-bold">
                  {item.actualOverhaulCost ? formatOfficialCost(item.actualOverhaulCost, costMode) : '-'}
                </td>
              </tr>
            </tbody>
          </table>

          {includePhotos && (item.photoDataUrl || item.photoDataUrl2) && (
            <div className="mb-3">
              <p className="font-bold text-[10.5px] mb-1">Засварын дараах фото баримт:</p>
              <PhotoPairBox
                photo1={item.photoDataUrl}
                photo2={item.photoDataUrl2}
                heightClass="h-[120px]"
              />
            </div>
          )}

          {/* ҮХ-2 Signatures */}
          <div className="space-y-1.5 text-[11px]">
            <p className="font-bold">Хянасан:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Гангийн үйлдвэрийн дарга</span>
              <span className="col-span-6 text-right font-medium">/{data.meta.plantDirector}/</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Ерөнхий инженер</span>
              <span className="col-span-6 text-right font-medium">/Г.Ундармаа/</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Ахлах эдийн засагч</span>
              <span className="col-span-6 text-right font-medium">/Ө.Заяаням/</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Ахлах нягтлан бодогч</span>
              <span className="col-span-6 text-right font-medium">/Г.Цэрэннамжил/</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Үндсэн хөрөнгө нягтлан бодогч</span>
              <span className="col-span-6 text-right font-medium">/{item.fromAccountant || 'С.Халиун'}/</span>
            </div>

            <p className="font-bold pt-1">Хүлээлгэн өгсөн:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">{item.fromDeptHead || `${item.fromDepartment} дарга`}</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Хариуцсан инженер / Гүйцэтгэгч ({item.fromCustodian})</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>

            <p className="font-bold pt-1">Хүлээн авсан:</p>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">{item.toDeptHead || `${item.toDepartment} дарга`}</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Ахлах инженер</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">Үндсэн хөрөнгө эд хариуцагч ({item.toCustodian})</span>
              <span className="col-span-6 text-right font-mono">/............................../</span>
            </div>
            <div className="grid grid-cols-12 pl-6 pt-1">
              <span className="col-span-6">Үндсэн хөрөнгийн нярав</span>
              <span className="col-span-6 text-right font-medium">/{data.meta.storekeeperName}/</span>
            </div>
          </div>
        </article>
      );
    }

    // Default: НХМаягт ҮХ-4 (Дотоод шилжүүлэг болон Салбар/Уурхай хувилбар)
    const isBranchTransfer = activeForm === 'ҮХ-4 Салбар / Уурхай шилжүүлэг';
    return (
      <article
        key={item.id}
        className={`w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] text-[11.5px] leading-[1.45] print:max-w-none print:border-0 print:shadow-none print:p-0 ${pageBreakClass}`}
      >
        {/* Top Ref */}
        <div className="flex justify-between items-start text-[10px] mb-1.5">
          <span className="font-bold">НХМаягт ҮХ-4</span>
          <div className="text-right italic text-slate-700 leading-tight">
            <p>Сангийн сайдын 2017 оны</p>
            <p>347 дугаар тушаалын хавсралт</p>
          </div>
        </div>

        {/* DMP Logo + Title */}
        <div className="flex items-center justify-between gap-4 pb-2 mb-2">
          <DmpPrintLogo />
          <div className="text-center flex-1">
            <h2 className="text-[13px] font-extrabold text-[#1E3A8A] uppercase leading-snug">
              ҮНДСЭН ХӨРӨНГИЙГ ДОТООДОД ШИЛЖҮҮЛЭХ
              <br />
              ДАГАЛДАХ ХУУДАС № <span className="text-[#DC2626]">{item.transferDocNo}</span>
            </h2>
          </div>
        </div>

        {/* Company & Date */}
        <div className="flex items-start justify-between text-[11px] mb-3">
          <div>
            <p className="font-medium">"{data.meta.companyName.replace(/“|”|"/g, '')}"</p>
            <p className="text-[9.5px] italic text-center text-slate-600">(байгууллагын нэр)</p>
            <p className="font-bold italic text-[#0B2240] mt-0.5 uppercase">ГАНГИЙН ҮЙЛДВЭР</p>
          </div>
          <p className="font-medium tabular-nums pt-0.5">{item.transferDate}</p>
        </div>

        {/* Numbered 1-5 Lines */}
        <div className="space-y-1.5 mb-2.5">
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">
              1 &nbsp;&nbsp; Хүлээлгэн өгсөн хэлтэс, цех, нэгжийн нэр:
            </span>
            <span className="col-span-7 border-b border-slate-500 pb-0.5 font-medium">
              {item.fromDepartment}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">
              2 &nbsp;&nbsp; Хүлээн авсан хэлтэс, цех, нэгжийн нэр:
            </span>
            <span className="col-span-7 border-b border-slate-500 pb-0.5 font-medium">
              {item.toDepartment}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">3 &nbsp;&nbsp; Хөрөнгийн нэр:</span>
            <span className="col-span-7 border-b border-slate-500 pb-0.5 font-semibold text-[#0B2240]">
              {item.assetName} ({item.quantity} ш)
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">4 &nbsp;&nbsp; Хөрөнгийн код:</span>
            <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono">
              {item.assetCode}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">5 &nbsp;&nbsp; Анхны өртөг:</span>
            <span className="col-span-7 border-b border-slate-500 pb-0.5 font-mono tabular-nums font-semibold">
              {formatOfficialCost(item.originalCostMnt, costMode)}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-4 pl-5 pt-0.5">
            <div className="col-span-6 flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap">Элэгдлийн дүн:</span>
              <span className="flex-1 border-b border-slate-500 text-right font-mono tabular-nums pb-0.5">
                {formatOfficialCost(item.accumulatedDepMnt, costMode)}
              </span>
            </div>
            <div className="col-span-6 flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap">Үлдэх өртөг:</span>
              <span className="flex-1 border-b border-slate-500 text-right font-mono tabular-nums font-semibold pb-0.5">
                {formatOfficialCost(item.netBookValueMnt, costMode)}
              </span>
            </div>
          </div>
        </div>

        {/* Registration Table */}
        <table className="w-full border-collapse border border-slate-600 text-[10.5px] mb-3">
          <thead>
            <tr className="bg-slate-50 text-center">
              <th className="border border-slate-600 py-1 px-1.5 w-8">№</th>
              <th className="border border-slate-600 py-1 px-2">Хөрөнгийн бүртгэлийн дугаар</th>
              <th className="border border-slate-600 py-1 px-2">
                Үйлдвэрлэсэн улс (байгууллага)
              </th>
              <th className="border border-slate-600 py-1 px-2">
                Ашиглалтанд орсон он, сар, өдөр
              </th>
              <th className="border border-slate-600 py-1 px-2">
                Хөрөнгийн хувийн хэргийн дугаар
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-center font-mono">
              <td className="border border-slate-600 py-1.5 px-1.5">1</td>
              <td className="border border-slate-600 py-1.5 px-2">
                {item.registrationNo || item.assetCode}
              </td>
              <td className="border border-slate-600 py-1.5 px-2 font-sans">
                {item.manufacturerCountry || '—'}
              </td>
              <td className="border border-slate-600 py-1.5 px-2">
                {item.commissionedDate || '—'}
              </td>
              <td className="border border-slate-600 py-1.5 px-2">{item.dossierNo || '—'}</td>
            </tr>
            <tr>
              <td className="border border-slate-600 py-1.5 px-1.5 text-center font-mono">2</td>
              <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-2">&nbsp;</td>
            </tr>
          </tbody>
        </table>

        {/* Clause 6 & 7 */}
        <div className="mb-2.5">
          <p className="font-bold">6 &nbsp;&nbsp; Шилжүүлэх үндэслэл:</p>
          <p className="border-b border-slate-500 pl-6 pb-0.5 min-h-[18px]">{item.reason}</p>
        </div>

        <div className="mb-3">
          <p className="font-bold">7 &nbsp;&nbsp; Хөрөнгийн байдлын тодорхойлолт, зураг:</p>
          <p className="border-b border-slate-500 pl-6 pb-0.5 mb-2 min-h-[18px]">
            {item.conditionNote || 'Хэвийн ажиллагаатай, иж бүрдэл бүрэн.'}
          </p>
          {includePhotos && (
            <PhotoPairBox
              photo1={item.photoDataUrl}
              photo2={item.photoDataUrl2}
              heightClass="h-[160px]"
            />
          )}
        </div>

        {/* Signatures matching НХМаягт ҮХ-4 Дотоод vs Салбар/Уурхай */}
        <div className="space-y-1.5 text-[11px] pt-1">
          <p className="font-bold">Танилцсан:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Гангийн үйлдвэрийн дарга</span>
            <span className="col-span-6 text-right font-medium">/{data.meta.plantDirector}/</span>
          </div>

          <p className="font-bold pt-1">Хүлээлгэн өгсөн:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">
              {isBranchTransfer ? 'Тухайн нэгжийн дарга:' : 'Нэгжийн дарга:'}{' '}
              <span className="text-slate-600">{item.fromDeptHead || ''}</span>
            </span>
            <span className="col-span-6 text-right font-mono">/............................../</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">
              Эд хариуцагч: <span className="font-medium">{item.fromCustodian}</span>
            </span>
            <span className="col-span-6 text-right font-mono">/............................../</span>
          </div>
          {isBranchTransfer && (
            <>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">Гангийн үйлдвэрийн нягтлан бодогч</span>
                <span className="col-span-6 text-right font-medium">
                  /{item.fromAccountant || 'С.Халиун'}/
                </span>
              </div>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">Гангийн үйлдвэрийн нярав</span>
                <span className="col-span-6 text-right font-medium">
                  /{data.meta.storekeeperName}/
                </span>
              </div>
            </>
          )}

          <p className="font-bold pt-1">Хүлээн авсан:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">
              Нэгжийн дарга: <span className="text-slate-600">{item.toDeptHead || ''}</span>
            </span>
            <span className="col-span-6 text-right font-mono">/............................../</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">
              Эд хариуцагч: <span className="font-medium">{item.toCustodian}</span>
            </span>
            <span className="col-span-6 text-right font-mono">/............................../</span>
          </div>

          {isBranchTransfer ? (
            <>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">
                  Нягтлан бодогч: <span className="text-slate-600">{item.toAccountant || ''}</span>
                </span>
                <span className="col-span-6 text-right font-mono">/............................../</span>
              </div>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">
                  Нярав: <span className="text-slate-600">{item.toStorekeeper || ''}</span>
                </span>
                <span className="col-span-6 text-right font-mono">/............................../</span>
              </div>
            </>
          ) : (
            <>
              <p className="font-bold pt-1">Хянаж хүлээн авсан:</p>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">Гангийн үйлдвэрийн нягтлан бодогч</span>
                <span className="col-span-6 text-right font-medium">
                  /{item.fromAccountant || 'С.Халиун'}/
                </span>
              </div>
              <div className="grid grid-cols-12 pl-6">
                <span className="col-span-6">Гангийн үйлдвэрийн нярав</span>
                <span className="col-span-6 text-right font-medium">
                  /{data.meta.storekeeperName}/
                </span>
              </div>
            </>
          )}
        </div>
      </article>
    );
  };

  const totalQty = transfers.reduce((s, t) => s + t.quantity, 0);
  const totalOrig = transfers.reduce((s, t) => s + t.originalCostMnt, 0);
  const totalDep = transfers.reduce((s, t) => s + t.accumulatedDepMnt, 0);
  const totalNet = transfers.reduce((s, t) => s + t.netBookValueMnt, 0);

  return (
    <div className="max-w-[1040px] mx-auto px-4 lg:px-6 py-6 space-y-5 print:p-0 print:max-w-none print:space-y-0">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Хэвлэх баримт сонгох
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 min-w-[270px]"
            >
              {transfers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.transferDocNo} ({t.formType || 'ҮХ-4 Дотоод'}) · {t.assetName}
                </option>
              ))}
              <option value="ALL_FORMS">
                Бүх баримтыг хуудас тус бүрээр хэвлэх ({transfers.length} хуудас)
              </option>
              <option value="SUMMARY">
                Нэгдсэн шилжүүлгийн товчоо хүснэгт ({transfers.length} мөр)
              </option>
            </select>
          </div>

          {selectedId !== 'SUMMARY' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Маягтын төрөл
              </label>
              <select
                value={formOverride}
                onChange={(e) =>
                  setFormOverride(e.target.value as 'AUTO' | TransferFormType)
                }
                className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                <option value="AUTO">Бүртгэлийн маягтаар</option>
                <option value="ҮХ-4 Дотоод шилжүүлэг">НХМаягт ҮХ-4 (ГҮ дотоод)</option>
                <option value="ҮХ-4 Салбар / Уурхай шилжүүлэг">
                  НХМаягт ҮХ-4 (Салбар / Төв компани)
                </option>
                <option value="ҮХ-1 Хүлээн авах, шилжүүлэх">НХМаягт ҮХ-1 (Хүлээн авах)</option>
                <option value="ҮХ-2 Өргөтгөл, их засвар">НХМаягт ҮХ-2 (Их засвар)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Дүнгийн нэгж
            </label>
            <select
              value={costMode}
              onChange={(e) => setCostMode(e.target.value as CostUnitMode)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
            >
              <option value="mnt">Төгрөгөөр (₮)</option>
              <option value="million">Сая төгрөгөөр</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pb-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includePhotos}
              onChange={(e) => setIncludePhotos(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600"
            />
            Зураг хэвлэх
          </label>
        </div>

        <PrintPdfActionButtons
          sheetsContainerRef={sheetsRef}
          pdfFileName={
            selectedId === 'SUMMARY'
              ? 'Shiljuuleg-Negdsen-Tovchoo'
              : selectedId === 'ALL_FORMS'
              ? 'Shiljuuleg-Buh-Mayagt'
              : singleItem
              ? `Shiljuuleg-${singleItem.transferDocNo || singleItem.assetCode}`
              : 'Shiljuuleg-Act'
          }
        />
      </div>

      {/* Render either Official Individual A4 Sheets OR Combined Summary Table */}
      <div ref={sheetsRef} className="space-y-5 print:space-y-0">
      {selectedId === 'SUMMARY' ? (
        <article className="w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] print:max-w-none print:border-0 print:shadow-none print:p-0">
          <div className="flex items-start justify-between border-b-2 border-[#0B2240] pb-3 mb-4 text-xs">
            <DmpPrintLogo />
            <div className="text-right">
              <p className="font-bold text-[#0B2240]">{data.meta.companyName}</p>
              <p className="text-slate-600">{data.meta.plantScope} · Шилжүүлгийн нэгдсэн товчоо</p>
              <p className="font-mono text-[11px] text-slate-500">{data.transferMeta.preparedDate}</p>
            </div>
          </div>

          <h2 className="text-center text-sm font-extrabold text-[#0B2240] uppercase mb-3">
            ҮНДСЭН ХӨРӨНГИЙН ШИЛЖҮҮЛГИЙН НЭГДСЭН БҮРТГЭЛ
          </h2>

          <table className="w-full border-collapse border border-slate-500 text-[10.5px] mb-5">
            <thead>
              <tr className="bg-slate-100 text-[#0B2240]">
                <th className="border border-slate-500 py-1.5 px-1.5">№</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Баримт / Маягт</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Хөрөнгийн код & нэр</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Хаанаас → Хаашаа</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Тоо</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Анхны өртөг</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Үлдэх өртөг</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((item, idx) => (
                <tr key={item.id}>
                  <td className="border border-slate-500 py-1 px-1.5 text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5">
                    <span className="font-mono font-semibold block">{item.transferDocNo}</span>
                    <span className="text-[9.5px] text-slate-600">{item.formType || 'ҮХ-4'}</span>
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5">
                    <span className="font-mono text-[10px] text-slate-600 block">{item.assetCode}</span>
                    <span className="font-semibold text-[#0B2240]">{item.assetName}</span>
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-[10px]">
                    {item.fromDepartment} → {item.toDepartment}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono">
                    {formatInteger(item.quantity)}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono">
                    {formatOfficialCost(item.originalCostMnt, costMode)}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono font-bold">
                    {formatOfficialCost(item.netBookValueMnt, costMode)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-[#0B2240]">
                <td colSpan={4} className="border border-slate-500 py-1.5 px-2 text-right">
                  БҮГД ДҮН (Нийт элэгдэл: {formatOfficialCost(totalDep, costMode)}):
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatInteger(totalQty)}
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatOfficialCost(totalOrig, costMode)}
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatOfficialCost(totalNet, costMode)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-8 text-xs pt-2">
            <div className="flex justify-between border-b border-dotted border-slate-400 pb-1">
              <span>Гангийн үйлдвэрийн дарга:</span>
              <span className="font-semibold">/{data.meta.plantDirector}/</span>
            </div>
            <div className="flex justify-between border-b border-dotted border-slate-400 pb-1">
              <span>{data.meta.storekeeperTitle}:</span>
              <span className="font-semibold">/{data.meta.storekeeperName}/</span>
            </div>
          </div>
        </article>
      ) : itemsToPrintAsForms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
          Хэвлэх шилжүүлгийн бүртгэл одоогоор хоосон байна.
        </div>
      ) : (
        itemsToPrintAsForms.map((item, idx) =>
          renderSingleTransferSheet(item, idx === itemsToPrintAsForms.length - 1)
        )
      )}
      </div>
    </div>
  );
};

interface WriteOffActTemplateProps {
  data: InventoryReportData;
  initialSelectedId?: string | null;
}

type WriteOffFormType = 'PROPOSAL' | 'UH3';

export const WriteOffActTemplate: React.FC<WriteOffActTemplateProps> = ({
  data,
  initialSelectedId = null,
}) => {
  const items = data.writeOffAssets || [];
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || (items[0]?.id ?? 'SUMMARY')
  );
  const [formType, setFormType] = useState<WriteOffFormType>('PROPOSAL');
  const [includePhotos, setIncludePhotos] = useState<boolean>(true);
  const [costMode, setCostMode] = useState<CostUnitMode>('mnt');
  const sheetsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSelectedId && items.some((i) => i.id === initialSelectedId)) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId, items]);

  const singleItem =
    selectedId !== 'ALL_FORMS' && selectedId !== 'SUMMARY'
      ? items.find((i) => i.id === selectedId) || items[0] || null
      : null;

  const itemsToPrintAsForms: WriteOffAssetItem[] =
    selectedId === 'ALL_FORMS' ? items : singleItem ? [singleItem] : [];

  const renderProposalSheet = (item: WriteOffAssetItem, isLast: boolean) => {
    const depMnt =
      item.accumulatedDepMnt ?? Math.max(0, item.originalCostMnt - item.netBookValueMnt);
    const engineerRole = getEngineerLabelByCategory(item.assetCategoryType);
    const pageBreakClass = !isLast ? 'print:break-after-page mb-8 print:mb-0' : '';

    return (
      <article
        key={`prop-${item.id}`}
        className={`w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] text-[11px] leading-[1.4] print:max-w-none print:border-0 print:shadow-none print:p-0 ${pageBreakClass}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-2 mb-2">
          <DmpPrintLogo />
          <h2 className="text-[13.5px] font-extrabold text-[#1E3A8A] uppercase text-center flex-1 tracking-tight">
            ҮНДСЭН ХӨРӨНГӨ АКТЛАХ САНАЛ № {item.docNumber || '2026/...'}
          </h2>
        </div>

        {/* Company & Date */}
        <div className="flex items-start justify-between text-[11px] mb-2.5">
          <div>
            <p className="font-medium">"{data.meta.companyName.replace(/“|”|"/g, '')}"</p>
            <p className="text-[9.5px] italic text-center text-slate-600">(Байгууллагын нэр)</p>
            <p className="font-bold italic text-[#0B2240] uppercase mt-0.5">ГАНГИЙН ҮЙЛДВЭР</p>
          </div>
          <p className="font-medium tabular-nums pt-0.5">
            {item.docDate || `${data.meta.fiscalYear} оны 11 сарын __-ны өдөр`}
          </p>
        </div>

        <p className="font-bold text-[11.5px] mb-2">Өмч хамгаалах байнгын зөвлөлд уламжлах нь:</p>

        {/* Clauses 1-6 */}
        <div className="space-y-1 mb-2.5">
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">1 &nbsp;&nbsp; Хэлтэс, цех, нэгжийн нэр:</span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5 font-medium">
              {item.department}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">2 &nbsp;&nbsp; Үндсэн хөрөнгийн дансны нэр:</span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5">
              {item.accountName || 'Машин, тоног төхөөрөмж'}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">3 &nbsp;&nbsp; Үндсэн хөрөнгийн нэр:</span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5 font-semibold text-[#0B2240]">
              {item.name}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">4 &nbsp;&nbsp; Үндсэн хөрөнгийн код:</span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5 font-mono">
              {item.inventoryCode}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">
              5 &nbsp;&nbsp; Төрийн өмчид бүртгэлтэй хөрөнгийн код:
            </span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5 font-mono">
              {item.stateRegCode || '—'}
            </span>
          </div>
          <div className="grid grid-cols-12 items-baseline gap-2">
            <span className="col-span-5 font-bold">6 &nbsp;&nbsp; Хөрөнгийн дүн:</span>
            <span className="col-span-7 border-b border-slate-400 pb-0.5 font-mono tabular-nums font-semibold">
              {formatOfficialCost(item.originalCostMnt, costMode)}
            </span>
          </div>
        </div>

        {/* Asset Cost Table */}
        <table className="w-full border-collapse border border-slate-600 text-[10px] mb-2.5">
          <thead>
            <tr className="bg-slate-50 text-center">
              <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-7">№</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">Хөрөнгийн нэр</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">Бүртгэлийн дугаар</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">Аш.ор огноо</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1">Хэмжих нэгж</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1">Тоо ширхэг</th>
              <th colSpan={3} className="border border-slate-600 py-0.5 px-1">Хөрөнгийн дүн</th>
            </tr>
            <tr className="bg-slate-50 text-center">
              <th className="border border-slate-600 py-0.5 px-1">Дүн</th>
              <th className="border border-slate-600 py-0.5 px-1">Хуримтлагдсан элэгдэл</th>
              <th className="border border-slate-600 py-0.5 px-1">Одоогийн өртөг</th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-center">
              <td className="border border-slate-600 py-1.5 px-1 font-mono">1</td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-left font-medium">
                {item.name}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 font-mono">
                {item.registrationNo || item.inventoryCode}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 font-mono">
                {item.commissionedYear}
              </td>
              <td className="border border-slate-600 py-1.5 px-1">{item.unit || 'ширхэг'}</td>
              <td className="border border-slate-600 py-1.5 px-1 font-mono">{item.quantity}</td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right font-mono tabular-nums">
                {formatOfficialCost(item.originalCostMnt, costMode)}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right font-mono tabular-nums">
                {formatOfficialCost(depMnt, costMode)}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right font-mono tabular-nums font-bold">
                {formatOfficialCost(item.netBookValueMnt, costMode)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Technical condition & reason */}
        <div className="mb-2.5">
          <p className="font-bold">
            6 &nbsp;&nbsp; Хөрөнгийн шинж, чанар, техникийн үзүүлэлт, ашиглалтаас хасах шалтгаан:
          </p>
          <p className="border-b border-slate-500 pb-0.5 pl-6 min-h-[18px]">
            {item.reason} {item.technicalStatus ? `(${item.technicalStatus})` : ''}
          </p>
          <div className="border-b border-slate-300 h-4 ml-6" />
        </div>

        {/* Section 7 Photo Panel */}
        <div className="mb-2.5">
          <p className="font-bold mb-1">7 &nbsp;&nbsp; Фото зураг:</p>
          {includePhotos && (
            <PhotoPairBox
              photo1={item.photoDataUrl}
              photo2={item.photoDataUrl2}
              label1="Сүүлийн эвдэрсэн зураг (Талаас)"
              label2="2 дахь талаас / Бар кодтой зураг"
              heightClass="h-[175px]"
            />
          )}
        </div>

        {/* Section 8 Proposal Table */}
        <table className="w-full border-collapse border border-slate-600 text-[11px] mb-3">
          <tbody>
            <tr>
              <td className="border border-slate-600 py-2 px-2 font-bold w-10 text-center">8</td>
              <td className="border border-slate-600 py-2 px-2.5 font-bold w-24">Санал:</td>
              <td className="border border-slate-600 py-2 px-3 font-semibold text-[#0B2240]">
                {item.disposalMethod || 'Шууд актлах / Устгах'}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Exact Signatories matching Актлах санал */}
        <div className="space-y-1 text-[10.5px]">
          <p className="font-bold">Зөвшөөрсөн:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Гангийн үйлдвэрийн дарга</span>
            <span className="col-span-6 text-right font-medium">/{data.meta.plantDirector}/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Ерөнхий инженер</span>
            <span className="col-span-6 text-right font-medium">/Г.Ундармаа/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Ахлах эдийн засагч</span>
            <span className="col-span-6 text-right font-medium">/Ө.Заяаням/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Ахлах нягтлан бодогч</span>
            <span className="col-span-6 text-right font-medium">/Г.Цэрэннамжил/</span>
          </div>

          <p className="font-bold pt-1">Актлах санал гаргасан:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Тухайн нэгж хариуцсан цех хэлтсийн дарга</span>
            <span className="col-span-6 text-right font-medium">
              {item.departmentLeader || '________________'}
            </span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Эд хариуцагч:</span>
            <span className="col-span-6 text-right font-medium">
              {item.custodianName || '________________'}
            </span>
          </div>
          {engineerRole && (
            <div className="grid grid-cols-12 pl-6">
              <span className="col-span-6">{engineerRole}</span>
              <span className="col-span-6 text-right font-medium">
                {item.engineerName || '________________'}
              </span>
            </div>
          )}
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Үндсэн хөрөнгийн нягтлан бодогч</span>
            <span className="col-span-6 text-right font-medium">/С.Халиун/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-6">Үндсэн хөрөнгийн нярав</span>
            <span className="col-span-6 text-right font-medium">/{data.meta.storekeeperName}/</span>
          </div>
        </div>
      </article>
    );
  };

  const renderUh3Sheet = (item: WriteOffAssetItem, isLast: boolean) => {
    const depMnt =
      item.accumulatedDepMnt ?? Math.max(0, item.originalCostMnt - item.netBookValueMnt);
    const pageBreakClass = !isLast ? 'print:break-after-page mb-8 print:mb-0' : '';

    return (
      <article
        key={`uh3-${item.id}`}
        className={`w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] text-[11px] leading-[1.45] print:max-w-none print:border-0 print:shadow-none print:p-0 ${pageBreakClass}`}
      >
        {/* Top Ref */}
        <div className="flex justify-between items-start text-[10px] mb-1.5">
          <span className="font-bold">НХМаягт ҮХ-3</span>
          <div className="text-right italic text-slate-700 leading-tight">
            <p>Сангийн сайдын 2017 оны</p>
            <p>347 дугаар тушаалын хавсралт</p>
          </div>
        </div>

        {/* Title */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-300 pb-2 mb-2.5">
          <DmpPrintLogo />
          <h2 className="text-[13px] font-extrabold text-[#1E3A8A] uppercase text-center flex-1 tracking-tight">
            ҮНДСЭН ХӨРӨНГӨ АШИГЛАЛТААС ХАСАХ БАРИМТ № {item.docNumber || '....'}
          </h2>
        </div>

        {/* Company & Date */}
        <div className="flex items-start justify-between text-[11px] mb-3">
          <div>
            <p className="font-semibold">Дарханы төмөрлөгийн үйлдвэр ХХК</p>
            <p className="text-[9.5px] italic text-center text-slate-600">(Байгууллагын нэр)</p>
          </div>
          <p className="font-medium tabular-nums">
            {item.docDate || `${data.meta.fiscalYear} оны 12 сарын __-ны өдөр`}
          </p>
        </div>

        {/* Clause 1 */}
        <div className="mb-3 space-y-1">
          <p>
            <span className="font-bold mr-3">1</span>
            "Дарханы Төмөрлөгийн Үйлдвэр" ХХК-ийн гүйцэтгэх захирлын{' '}
            <span className="underline decoration-slate-400 px-1">{data.meta.orderDate}</span>-ний{' '}
            <span className="underline decoration-slate-400 px-1">{data.meta.orderNumber}</span>{' '}
            тушаал (шийдвэр)-аар томилогдсон комисс бид
          </p>
          <p className="pl-6">
            <span className="border-b border-slate-500 inline-block min-w-[320px] font-semibold text-[#0B2240] px-1">
              {item.name} ({item.quantity} {item.unit || 'ш'})
            </span>
            -д үзлэг хийж ашиглалтаас хасахаар тогтов.
          </p>
          <p className="pl-20 text-[9.5px] italic text-slate-600">(хөрөнгийн нэр)</p>
        </div>

        {/* Clause 2 & Table */}
        <p className="font-bold mb-1">2</p>
        <table className="w-full border-collapse border border-slate-600 text-[10px] mb-3">
          <thead>
            <tr className="bg-slate-50 text-center">
              <th rowSpan={2} className="border border-slate-600 py-1 px-1 w-7">№</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">Хөрөнгийн код</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">Бүртгэлийн дугаар</th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">
                Үйлдвэрлэсэн улс (байгууллага) он
              </th>
              <th rowSpan={2} className="border border-slate-600 py-1 px-1.5">
                Ашиглалтанд орсон он, сар, өдөр
              </th>
              <th colSpan={3} className="border border-slate-600 py-0.5 px-1">Дүн</th>
            </tr>
            <tr className="bg-slate-50 text-center">
              <th className="border border-slate-600 py-0.5 px-1">Анхны өртөг</th>
              <th className="border border-slate-600 py-0.5 px-1">Хуримтлагдсан элэгдэл</th>
              <th className="border border-slate-600 py-0.5 px-1">Үлдэх өртөг</th>
            </tr>
          </thead>
          <tbody>
            <tr className="text-center font-mono">
              <td className="border border-slate-600 py-1.5 px-1">1</td>
              <td className="border border-slate-600 py-1.5 px-1.5">{item.inventoryCode}</td>
              <td className="border border-slate-600 py-1.5 px-1.5">
                {item.registrationNo || item.inventoryCode}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 font-sans">
                {item.manufacturerCountry || '—'}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5">{item.commissionedYear}</td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right tabular-nums">
                {formatOfficialCost(item.originalCostMnt, costMode)}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right tabular-nums">
                {formatOfficialCost(depMnt, costMode)}
              </td>
              <td className="border border-slate-600 py-1.5 px-1.5 text-right tabular-nums font-bold">
                {formatOfficialCost(item.netBookValueMnt, costMode)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-600 py-1.5 px-1 text-center font-mono">2</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
              <td className="border border-slate-600 py-1.5 px-1.5">&nbsp;</td>
            </tr>
          </tbody>
        </table>

        {/* Clause 3 */}
        <div className="mb-3">
          <p className="font-bold">3 &nbsp;&nbsp; Техникийн байдал, ашиглалтаас хасах шалтгаан:</p>
          <p className="border-b border-slate-500 pl-6 pb-0.5 min-h-[18px]">
            {item.reason} {item.technicalStatus ? `(${item.technicalStatus})` : ''}
          </p>
        </div>

        {/* Clause 4 Attachments & Photos */}
        <div className="mb-4 space-y-2">
          <p className="font-bold">4 &nbsp;&nbsp; Хавсаргасан баримт бичгийн жагсаалт:</p>
          <div className="pl-5 space-y-2">
            <p className="font-bold">4.1 Фото зураг:</p>
            {includePhotos && (
              <PhotoPairBox
                photo1={item.photoDataUrl}
                photo2={item.photoDataUrl2}
                heightClass="h-[155px]"
              />
            )}
            <div>
              <p className="font-bold">4.2</p>
              <p className="border-b border-slate-500 pl-6 pb-0.5 min-h-[16px]">
                {item.attachmentsNote || 'Хөрөнгийн актлах санал, техникийн үзлэгийн дүгнэлт'}
              </p>
            </div>
            <div>
              <p className="font-bold">4.3</p>
              <p className="border-b border-slate-500 pl-6 pb-0.5 min-h-[16px]">
                {item.disposalMethod ? `Шийдвэрийн санал: ${item.disposalMethod}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Commission & Posting Signers */}
        <div className="space-y-1 text-[10.5px]">
          <p className="font-bold">Комиссын гишүүд:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">ӨХБЗ-ийн дарга, Үйлдвэрлэл технологийн газрын дарга</span>
            <span className="col-span-4 text-right font-mono">//</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">Санхүүгийн удирдлагын газрын дарга</span>
            <span className="col-span-4 text-right font-mono">/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">Ерөнхий нягтлан бодогч бөгөөд НББХ-ийн дарга</span>
            <span className="col-span-4 text-right font-mono">//</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">Хариуцсан хэлстийн дарга /ГҮТХ, УУҮТХ, ТХ, ЗХНХ/</span>
            <span className="col-span-4 text-right font-mono">/........................../</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">{item.department}-ийн дарга</span>
            <span className="col-span-4 text-right font-medium">
              {item.departmentLeader || '/........................../'}
            </span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">{item.department}-ийн инженер, механик</span>
            <span className="col-span-4 text-right font-medium">
              {item.engineerName || '/........................../'}
            </span>
          </div>

          <p className="font-bold pt-1.5">Үндсэн хөрөнгийн бүртгэлд данснаас хасалтыг бичсэн:</p>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">ГҮ-ийн нягтлан бодогч</span>
            <span className="col-span-4 text-right font-medium">/С.Халиун/</span>
          </div>
          <div className="grid grid-cols-12 pl-6">
            <span className="col-span-8">ГҮ-ийн нярав</span>
            <span className="col-span-4 text-right font-medium">/{data.meta.storekeeperName}/</span>
          </div>

          <p className="text-center font-medium pt-3 tabular-nums">
            {item.docDate || data.writeOffMeta.councilDate}
          </p>
        </div>
      </article>
    );
  };

  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalOrig = items.reduce((s, i) => s + i.originalCostMnt, 0);
  const totalNet = items.reduce((s, i) => s + i.netBookValueMnt, 0);
  const totalDep = items.reduce(
    (s, i) => s + (i.accumulatedDepMnt ?? Math.max(0, i.originalCostMnt - i.netBookValueMnt)),
    0
  );

  return (
    <div className="max-w-[1040px] mx-auto px-4 lg:px-6 py-6 space-y-5 print:p-0 print:max-w-none print:space-y-0">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Хэвлэх хөрөнгө сонгох
            </label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 min-w-[270px]"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.docNumber || item.inventoryCode} · {item.name}
                </option>
              ))}
              <option value="ALL_FORMS">
                Бүх хөрөнгийн акт хуудас тус бүрээр ({items.length} хуудас)
              </option>
              <option value="SUMMARY">
                Нэгдсэн актлах саналын жагсаалт ({items.length} мөр)
              </option>
            </select>
          </div>

          {selectedId !== 'SUMMARY' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Баримтын загвар
              </label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as WriteOffFormType)}
                className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                <option value="PROPOSAL">Үндсэн хөрөнгө актлах санал (Зөвлөлд)</option>
                <option value="UH3">НХМаягт ҮХ-3 (Ашиглалтаас хасах баримт)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Дүнгийн нэгж
            </label>
            <select
              value={costMode}
              onChange={(e) => setCostMode(e.target.value as CostUnitMode)}
              className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
            >
              <option value="mnt">Төгрөгөөр (₮)</option>
              <option value="million">Сая төгрөгөөр</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pb-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includePhotos}
              onChange={(e) => setIncludePhotos(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600"
            />
            Фото зураг хэвлэх
          </label>
        </div>

        <PrintPdfActionButtons
          sheetsContainerRef={sheetsRef}
          pdfFileName={
            selectedId === 'SUMMARY'
              ? 'Aktlah-Negdsen-Jagsaalt'
              : selectedId === 'ALL_FORMS'
              ? `Aktlah-${formType}-Buh`
              : singleItem
              ? `Aktlah-${formType}-${singleItem.inventoryCode}`
              : 'Aktlah-Mayagt'
          }
        />
      </div>

      <div ref={sheetsRef} className="space-y-5 print:space-y-0">
      {selectedId === 'SUMMARY' ? (
        <article className="w-full max-w-[210mm] mx-auto bg-white border border-slate-300 shadow-sm px-9 py-7 text-[#0F172A] print:max-w-none print:border-0 print:shadow-none print:p-0">
          <div className="flex items-start justify-between border-b-2 border-[#0B2240] pb-3 mb-4 text-xs">
            <DmpPrintLogo />
            <div className="text-right">
              <p className="font-bold text-[#0B2240]">{data.writeOffMeta.councilName}</p>
              <p className="text-slate-600">{data.writeOffMeta.orderRef}</p>
              <p className="font-mono text-[11px] text-slate-500">{data.writeOffMeta.councilDate}</p>
            </div>
          </div>

          <h2 className="text-center text-sm font-extrabold text-[#0B2240] uppercase mb-3">
            ҮНДСЭН ХӨРӨНГӨ АКТЛАХ САНАЛЫН НЭГДСЭН ЖАГСААЛТ
          </h2>

          <table className="w-full border-collapse border border-slate-500 text-[10.5px] mb-5">
            <thead>
              <tr className="bg-slate-100 text-[#0B2240]">
                <th className="border border-slate-500 py-1.5 px-1.5">№</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Баримт / Код</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Үндсэн хөрөнгийн нэр</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Цех / Аш.ор он</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Тоо</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Анхны өртөг</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-right">Үлдэгдэл</th>
                <th className="border border-slate-500 py-1.5 px-1.5 text-left">Санал</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="border border-slate-500 py-1 px-1.5 text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 font-mono">
                    <span className="block font-semibold">{item.inventoryCode}</span>
                    <span className="text-[9px] text-slate-600">
                      {item.registrationNo || item.docNumber || '—'}
                    </span>
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 font-semibold text-[#0B2240]">
                    {item.name}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-[10px]">
                    {item.department}
                    <span className="block font-mono text-slate-500">
                      {item.commissionedYear}
                      {item.custodianName ? ` · ${item.custodianName}` : ''}
                    </span>
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono">
                    {formatInteger(item.quantity)}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono">
                    {formatOfficialCost(item.originalCostMnt, costMode)}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-right font-mono font-bold">
                    {formatOfficialCost(item.netBookValueMnt, costMode)}
                  </td>
                  <td className="border border-slate-500 py-1 px-1.5 text-[10px]">
                    {item.disposalMethod || 'Шууд актлах / Устгах'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-[#0B2240]">
                <td colSpan={4} className="border border-slate-500 py-1.5 px-2 text-right">
                  НИЙТ (Элэгдэл: {formatOfficialCost(totalDep, costMode)}):
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatInteger(totalQty)}
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatOfficialCost(totalOrig, costMode)}
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5 text-right font-mono">
                  {formatOfficialCost(totalNet, costMode)}
                </td>
                <td className="border border-slate-500 py-1.5 px-1.5" />
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-8 text-xs pt-2">
            <div className="flex justify-between border-b border-dotted border-slate-400 pb-1">
              <span>Гангийн үйлдвэрийн дарга:</span>
              <span className="font-semibold">/{data.meta.plantDirector}/</span>
            </div>
            <div className="flex justify-between border-b border-dotted border-slate-400 pb-1">
              <span>{data.meta.storekeeperTitle}:</span>
              <span className="font-semibold">/{data.meta.storekeeperName}/</span>
            </div>
          </div>
        </article>
      ) : itemsToPrintAsForms.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Актлах саналтай хөрөнгийн бүртгэл одоогоор хоосон байна.
        </div>
      ) : (
        itemsToPrintAsForms.map((item, idx) =>
          formType === 'UH3'
            ? renderUh3Sheet(item, idx === itemsToPrintAsForms.length - 1)
            : renderProposalSheet(item, idx === itemsToPrintAsForms.length - 1)
        )
      )}
      </div>
    </div>
  );
};

export const InventorySummaryPrintView: React.FC<{ data: InventoryReportData }> = ({
  data,
}) => {
  const sheetsRef = useRef<HTMLDivElement>(null);
  const grouped = groupDepartmentsByUnitType(data.departments);
  const totalOrig = data.categories.reduce((s, c) => s + c.originalCostMnt, 0);
  const totalDep = data.categories.reduce((s, c) => s + c.accumulatedDepMnt, 0);
  const totalNet = data.categories.reduce((s, c) => s + c.netBookValueMnt, 0);
  const acc = data.accountantReport ?? DEFAULT_ACCOUNTANT_REPORT;
  const merges =
    acc.buildingMergeProposals && acc.buildingMergeProposals.length > 0
      ? acc.buildingMergeProposals
      : [acc.buildingMergeProposal];
  const splitStudy =
    acc.equipmentSplitStudy ?? DEFAULT_ACCOUNTANT_REPORT.equipmentSplitStudy!;

  return (
    <div className="w-full min-w-0 max-w-[1040px] mx-auto px-2.5 sm:px-5 lg:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5 print:p-0 print:max-w-none print:space-y-0">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 print:hidden">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
            Хавсралт №9 · Тооллогын нэгдсэн тайлан (Хэвлэх бэлэн загвар)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Цех, албадын дүн, ТӨХ ангилал ба зөрүүний нэгдсэн А4 маягтыг шууд хэвлэх буюу PDF болгон хадгална уу.
          </p>
          <p className="sm:hidden text-[11px] font-medium text-[#C2410C] dark:text-orange-400 mt-1">
            Зөвлөмж: Утас дээр хүснэгтүүдийг хажуу тийш гүйлгэж бүх баганыг харна уу.
          </p>
        </div>
        <PrintPdfActionButtons
          sheetsContainerRef={sheetsRef}
          pdfFileName={`Havralt-9-Toollogo-${data.meta.presentedDate || '2026'}`}
        />
      </div>

      <div ref={sheetsRef}>
      <article className="w-full max-w-[210mm] min-w-0 mx-auto bg-white border border-slate-300 rounded-lg shadow-sm px-3.5 sm:px-9 py-4 sm:py-7 text-[#0F172A] print:max-w-none print:border-0 print:shadow-none print:rounded-none print:p-0 space-y-4">
        <div className="flex flex-col sm:flex-row print:flex-row items-start justify-between border-b-2 border-[#0B2240] pb-3 text-xs gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <DmpPrintLogo />
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#0B2240]">{data.meta.companyName}</p>
              <p className="text-slate-600 font-semibold">{data.meta.plantScope}</p>
              <p className="text-[10.5px] text-slate-500 mt-0.5">
                {data.meta.orderNumber} дүгээр тушаал ({data.meta.orderDate}) · Хугацаа:{' '}
                {data.meta.inventoryPeriod}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right print:text-right font-mono text-[11px] text-slate-600 shrink-0">
            <p className="font-bold text-[#0B2240]">Хавсралт №9 · Нэгдсэн товчоо</p>
            <p>{data.meta.presentedDate}</p>
          </div>
        </div>

        <div className="text-center">
          <h2 className="text-sm font-extrabold text-[#0B2240] uppercase">
            {data.meta.reportTitle}
          </h2>
          <p className="text-[11px] text-slate-600 mt-1">{data.meta.executiveSummary}</p>
        </div>

        {/* 1. Комиссын бүрэлдэхүүн (Хавсралт 1) */}
        {(data.subGroups || []).length > 0 && (
          <div>
            <p className="text-xs font-bold text-[#0B2240] mb-1.5">
              1. Тооллогын комиссын бүрэлдэхүүн ({acc.commissionAttachment} · Нийт{' '}
              {acc.commissionCount} гишүүн)
            </p>
            <div className="w-full overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[540px] print:min-w-0 border-collapse border border-slate-500 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-[#0B2240]">
                    <th className="border border-slate-500 py-1 px-2 text-left">Ажлын хэсэг / Чиглэл</th>
                    <th className="border border-slate-500 py-1 px-2 text-center">Хугацаа</th>
                    <th className="border border-slate-500 py-1 px-2 text-left">Ахлах</th>
                    <th className="border border-slate-500 py-1 px-2 text-left">Нарийн бичиг</th>
                    <th className="border border-slate-500 py-1 px-2 text-right">Бүрэлдэхүүн</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subGroups.map((sg) => (
                    <tr key={sg.id}>
                      <td className="border border-slate-500 py-1 px-2 font-semibold">{sg.name}</td>
                      <td className="border border-slate-500 py-1 px-2 text-center font-mono">
                        {sg.period}
                      </td>
                      <td className="border border-slate-500 py-1 px-2">{sg.leader}</td>
                      <td className="border border-slate-500 py-1 px-2">{sg.secretary}</td>
                      <td className="border border-slate-500 py-1 px-2 text-right font-mono">
                        {sg.memberCount} хүн
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. Бүлэг 3.1 Үндсэн хөрөнгийн хөдөлгөөн ба Баланс */}
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-[#0B2240]">
            2. Үндсэн хөрөнгийн хөдөлгөөн, өөрчлөлт (3.1) ба {acc.balanceSheet.asOfDate}-ний Баланс
          </p>
          <div className="grid grid-cols-1 md:grid-cols-12 print:grid-cols-12 gap-2.5">
            <div className="md:col-span-8 print:col-span-8 min-w-0 overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[420px] print:min-w-0 border-collapse border border-slate-500 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-[#0B2240]">
                    <th className="border border-slate-500 py-1 px-2 text-left">Үзүүлэлт</th>
                    <th className="border border-slate-500 py-1 px-2 text-right">Тоо хэмжээ</th>
                    <th className="border border-slate-500 py-1 px-2 text-right">Дүн (төгрөг)</th>
                  </tr>
                </thead>
                <tbody>
                  {acc.movementRows.map((row) => (
                    <tr
                      key={row.id}
                      className={row.isSummary ? 'bg-slate-50 font-bold text-[#0B2240]' : ''}
                    >
                      <td className="border border-slate-500 py-1 px-2">{row.label}</td>
                      <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                        {formatQty(row.quantity)}
                      </td>
                      <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                        {formatExactMnt(row.amountMnt, false)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:col-span-4 print:col-span-4 border border-slate-500 bg-slate-50 p-2.5 text-[10px] space-y-1.5">
              <p className="font-bold text-[#0B2240] border-b border-slate-300 pb-1">
                {acc.balanceSheet.asOfDate} Балансын нэгтгэл
              </p>
              <div className="flex justify-between gap-2">
                <span>Нийт тоо хэмжээ:</span>
                <span className="font-mono font-bold">{formatQty(acc.balanceSheet.totalQty)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Балансын дүн:</span>
                <span className="font-mono font-bold">
                  {formatExactMnt(acc.balanceSheet.originalCostMnt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Хуримтлагдсан элэгдэл:</span>
                <span className="font-mono">
                  {formatExactMnt(acc.balanceSheet.accumulatedDepMnt)}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-t border-slate-300 pt-1 text-[#0B2240] font-bold">
                <span>Үлдэгдэл өртөг:</span>
                <span className="font-mono">{formatExactMnt(acc.balanceSheet.netBookValueMnt)}</span>
              </div>
              <p className="text-[9.5px] text-slate-600 leading-snug pt-1">{acc.movementNote}</p>
            </div>
          </div>
        </div>

        {/* ТӨХ ангиллын хүснэгт */}
        <div>
          <p className="text-xs font-bold text-[#0B2240] mb-1.5">
            3. Хөрөнгийн ангиллаарх нэгдсэн дүн (ТӨХ маягт)
          </p>
          <div className="w-full overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[600px] print:min-w-0 border-collapse border border-slate-500 text-[10.5px]">
              <thead>
                <tr className="bg-slate-100 text-[#0B2240]">
                  <th className="border border-slate-500 py-1.5 px-2 text-left">ТӨХ</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-left">Хөрөнгийн бүлэг</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-right">Бүртгэл</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-right">Тоолсон</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-right">Анхны өртөг</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-right">Элэгдэл</th>
                  <th className="border border-slate-500 py-1.5 px-2 text-right">Үлдэгдэл өртөг</th>
                </tr>
              </thead>
              <tbody>
                {data.categories.map((c) => (
                  <tr key={c.id}>
                    <td className="border border-slate-500 py-1 px-2 font-mono">{c.tehForm}</td>
                    <td className="border border-slate-500 py-1 px-2 font-semibold">{c.name}</td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatQty(c.count)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatQty(c.countedCount)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatMntMillions(c.originalCostMnt)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatMntMillions(c.accumulatedDepMnt)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums font-bold">
                      {formatMntMillions(c.netBookValueMnt)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-100 font-bold text-[#0B2240]">
                  <td colSpan={2} className="border border-slate-500 py-1.5 px-2 text-right">
                    НИЙТ ДҮН (сая ₮):
                  </td>
                  <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                    {formatQty(data.categories.reduce((s, c) => s + c.count, 0))}
                  </td>
                  <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                    {formatQty(data.categories.reduce((s, c) => s + c.countedCount, 0))}
                  </td>
                  <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                    {formatMntMillions(totalOrig)}
                  </td>
                  <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                    {formatMntMillions(totalDep)}
                  </td>
                  <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                    {formatMntMillions(totalNet)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Цех, Хэлтэс, Албаар бүлэглэсэн хүснэгт */}
        <div>
          <p className="text-xs font-bold text-[#0B2240] mb-1.5">
            4. Нийт хөрөнгийг Цех, Хэлтэс, Албаар бүлэглэсэн тооллогын үр дүн
          </p>
          <div className="w-full overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[580px] print:min-w-0 border-collapse border border-slate-500 text-[10.5px]">
            <thead>
              <tr className="bg-slate-100 text-[#0B2240]">
                <th className="border border-slate-500 py-1.5 px-2 text-left">Цех / Хэлтэс / Алба</th>
                <th className="border border-slate-500 py-1.5 px-2 text-right">Бүртгэл</th>
                <th className="border border-slate-500 py-1.5 px-2 text-right">Тоолсон</th>
                <th className="border border-slate-500 py-1.5 px-2 text-right">Нийт өртөг (сая ₮)</th>
                <th className="border border-slate-500 py-1.5 px-2 text-right">Хувь %</th>
                <th className="border border-slate-500 py-1.5 px-2 text-right">Зөрүү</th>
              </tr>
            </thead>
            <tbody>
              {grouped.groups.map((grp) => (
                <React.Fragment key={grp.groupType}>
                  <tr className="bg-slate-100/80 font-bold text-[#0B2240]">
                    <td className="border border-slate-500 py-1 px-2">
                      {grp.meta.label} · {grp.meta.pluralLabel} ({grp.items.length} нэгж)
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatQty(grp.bookCount)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatQty(grp.countedCount)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {formatMntMillions(grp.totalValueMnt)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {grp.sharePercent.toFixed(1)}%
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                      {grp.varianceCount}
                    </td>
                  </tr>
                  {grp.items.map((d) => {
                    const share =
                      grouped.totalValueMnt > 0
                        ? (d.totalValueMnt / grouped.totalValueMnt) * 100
                        : 0;
                    return (
                      <tr key={d.id}>
                        <td className="border border-slate-500 py-1 px-2 pl-4">{d.name}</td>
                        <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                          {formatQty(d.bookCount)}
                        </td>
                        <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                          {formatQty(d.countedCount)}
                        </td>
                        <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                          {formatMntMillions(d.totalValueMnt)}
                        </td>
                        <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                          {share.toFixed(1)}%
                        </td>
                        <td className="border border-slate-500 py-1 px-2 text-right font-mono tabular-nums">
                          {d.varianceCount}
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-200 font-bold text-[#0B2240]">
                <td className="border border-slate-500 py-1.5 px-2 text-right">
                  НИЙТ ХӨРӨНГӨ (Цех · Хэлтэс · Алба):
                </td>
                <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatQty(grouped.totalBook)}
                </td>
                <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatQty(grouped.totalCounted)}
                </td>
                <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                  {formatMntMillions(grouped.totalValueMnt)}
                </td>
                <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                  100.0%
                </td>
                <td className="border border-slate-500 py-1.5 px-2 text-right font-mono tabular-nums">
                  {grouped.totalVariance}
                </td>
              </tr>
            </tfoot>
          </table>
          </div>
        </div>

        {/* 5. Бүлэг 4.2 Бүртгэл ба тооллогын зөрүү (ТӨ-11 / ТӨ-9) ба Бүлэг 5 Үлдэх өртөггүй хөрөнгө */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#0B2240]">
            5. Тооллогын тулгалтын зөрүү (4.2 · ТӨ-11 / ТӨ-9) ба Үлдэх өртөггүй хөрөнгө (5.1–5.2 · ТӨ-12)
          </p>
          <p className="text-[10px] text-slate-700 bg-slate-50 border border-slate-300 px-2.5 py-1.5">
            {acc.reconciliation.reconcileNote} Маргаантай/дутагдалтай (ТӨ-11):{' '}
            <strong>{acc.reconciliation.disputedCount} ш</strong> (Анхны өртөг{' '}
            {formatExactMnt(acc.reconciliation.disputedOrigCostMnt)}, үлдэх өртөг{' '}
            {formatExactMnt(acc.reconciliation.disputedNetBookValueMnt)}), бүртгэлгүй илэрсэн (ТӨ-9):{' '}
            <strong>{acc.reconciliation.unregisteredCount} ш</strong>.
          </p>
          {data.variances.length > 0 && (
            <div className="w-full overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[600px] print:min-w-0 border-collapse border border-slate-500 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-[#0B2240]">
                    <th className="border border-slate-500 py-1 px-2 text-left">Маягт / Ангилал</th>
                    <th className="border border-slate-500 py-1 px-2 text-left">Код</th>
                    <th className="border border-slate-500 py-1 px-2 text-left">Хөрөнгийн нэр ба тайлбар</th>
                    <th className="border border-slate-500 py-1 px-2 text-left">Нэгж</th>
                    <th className="border border-slate-500 py-1 px-2 text-right">Тоо</th>
                    <th className="border border-slate-500 py-1 px-2 text-right">Анхны өртөг</th>
                  </tr>
                </thead>
                <tbody>
                  {data.variances.map((v) => (
                    <tr key={v.id}>
                      <td className="border border-slate-500 py-1 px-2 font-semibold">{v.type}</td>
                      <td className="border border-slate-500 py-1 px-2 font-mono">{v.assetCode}</td>
                      <td className="border border-slate-500 py-1 px-2">
                        <span className="font-semibold">{v.assetName}</span>{' '}
                        <span className="text-slate-600">— {v.finding}</span>
                      </td>
                      <td className="border border-slate-500 py-1 px-2">{v.department}</td>
                      <td className="border border-slate-500 py-1 px-2 text-right font-mono">
                        {formatQty(v.quantity)}
                      </td>
                      <td className="border border-slate-500 py-1 px-2 text-right font-mono">
                        {v.amountMnt > 0 ? formatExactMntFromMillions(v.amountMnt) : 'Үнэлээгүй'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="border border-slate-500 p-2.5 text-[10px] space-y-1 bg-slate-50/60">
            <p className="font-bold text-[#0B2240]">
              5.1–5.2 Үлдэх өртөггүй (100% элэгдсэн) хөрөнгийн судалгаа ба ТӨ-12 актлах нэгтгэл ({acc.zeroNbvStudy.yearRange}):
            </p>
            <p className="text-slate-700 leading-snug">
              Нийт <strong>{formatQty(acc.zeroNbvStudy.totalQty)}</strong> хөрөнгө ({acc.zeroNbvStudy.qtySharePct}%), анхны өртөг{' '}
              <strong>{formatExactMnt(acc.zeroNbvStudy.originalCostMnt)}</strong> ({acc.zeroNbvStudy.costSharePct}%). Үүнээс хэвийн ашиглагдах{' '}
              <strong>{formatQty(acc.zeroNbvStudy.continuedUseQty)} ш</strong> + засварлан ашиглах{' '}
              <strong>{formatQty(acc.zeroNbvStudy.repairableQty)} ш</strong> = 12,276.33 ш хөрөнгийг тэг үлдэгдэлтэй бүртгэнэ. Актлах санал (ТӨ-12):{' '}
              <strong>{formatInteger(acc.zeroNbvStudy.writeOffQty)} ш</strong> буюу{' '}
              <strong>{formatExactMnt(acc.zeroNbvStudy.writeOffCostMnt)}</strong> (2025 онд хүргүүлсэн{' '}
              {formatInteger(acc.zeroNbvStudy.writeOff2025Qty)} ш / {formatExactMnt(acc.zeroNbvStudy.writeOff2025CostMnt)} + 2026 онд нэмсэн{' '}
              {formatInteger(acc.zeroNbvStudy.writeOff2026Qty)} ш / {formatExactMnt(acc.zeroNbvStudy.writeOff2026CostMnt)}).
            </p>
          </div>
        </div>

        {/* Бүлэг 6.1–6.3 Бүртгэлийн залруулга, нэгтгэл ба санал */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-[#0B2240]">
            6. Дансны ангилал залруулах (6.1), Үндсэн хөрөнгө нэгтгэх (6.2) ба Дүгнэлт санал (6.3)
          </p>
          <div className="w-full overflow-x-auto print:overflow-visible">
            <table className="w-full min-w-[600px] print:min-w-0 border-collapse border border-slate-500 text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-[#0B2240]">
                  <th className="border border-slate-500 py-1 px-2 text-left">Хэсэг</th>
                  <th className="border border-slate-500 py-1 px-2 text-left">Үндсэн хөрөнгийн нэр</th>
                  <th className="border border-slate-500 py-1 px-2 text-left">Шилжүүлэг / Нэгтгэх үндсэн хөрөнгө</th>
                  <th className="border border-slate-500 py-1 px-2 text-right">Анхны өртөг (₮)</th>
                  <th className="border border-slate-500 py-1 px-2 text-right">Үлдэгдэл өртөг (₮)</th>
                </tr>
              </thead>
              <tbody>
                {acc.reclassificationProposals.map((item) => (
                  <tr key={item.id}>
                    <td className="border border-slate-500 py-1 px-2 font-mono">6.1</td>
                    <td className="border border-slate-500 py-1 px-2 font-semibold">
                      {item.assetName}{' '}
                      {item.commissionedYear ? `(${item.commissionedYear}${item.areaSqm ? `, ${item.areaSqm} м²` : ''})` : ''}
                    </td>
                    <td className="border border-slate-500 py-1 px-2">
                      {item.fromAccount} → {item.toAccount}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono">—</td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono">
                      {item.netBookValueMnt ? formatExactMnt(item.netBookValueMnt) : '—'}
                    </td>
                  </tr>
                ))}
                {merges.map((item) => (
                  <tr key={item.id}>
                    <td className="border border-slate-500 py-1 px-2 font-mono">6.2</td>
                    <td className="border border-slate-500 py-1 px-2 font-semibold">
                      {item.assetName}{' '}
                      <span className="font-normal text-slate-600">
                        ({[item.accountCategory, item.areaSqm ? `${item.areaSqm} м²` : null, item.oldRegCode, item.assetNumber, item.commissionedDate].filter(Boolean).join(', ')})
                      </span>
                    </td>
                    <td className="border border-slate-500 py-1 px-2">→ {item.targetAsset}</td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono">
                      {formatExactMnt(item.originalCostMnt)}
                    </td>
                    <td className="border border-slate-500 py-1 px-2 text-right font-mono font-bold">
                      {formatExactMnt(item.netBookValueMnt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[10.5px] text-slate-700 leading-relaxed bg-slate-50 border border-slate-300 px-3 py-2">
            <span className="font-bold text-[#0B2240]">{splitStudy.title}: </span>
            {splitStudy.summary}
          </p>
        </div>

        <p className="text-[11px] text-slate-700 leading-relaxed border-t border-slate-200 pt-2">
          <span className="font-semibold">Дүгнэлт: </span>
          {data.meta.closingConclusion}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-10 gap-y-4 text-xs pt-2">
          <div className="flex items-end justify-between border-b border-dotted border-slate-400 pb-1">
            <span>Тайлан бэлтгэсэн ({data.meta.storekeeperTitle}):</span>
            <span className="font-semibold">{data.meta.storekeeperName}</span>
          </div>
          <div className="flex items-end justify-between border-b border-dotted border-slate-400 pb-1">
            <span>Хянасан ({data.meta.plantDirector}):</span>
            <span>________________________</span>
          </div>
          <div className="flex items-end justify-between border-b border-dotted border-slate-400 pb-1">
            <span>НББХ ({data.meta.chiefAccountant}):</span>
            <span>________________________</span>
          </div>
          <div className="flex items-end justify-between border-b border-dotted border-slate-400 pb-1">
            <span>Комиссын дарга ({data.meta.commissionChair}):</span>
            <span>________________________</span>
          </div>
        </div>
      </article>
      </div>
    </div>
  );
};
