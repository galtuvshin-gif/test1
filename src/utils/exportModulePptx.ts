import PptxGenJS from 'pptxgenjs';
import { InventoryReportData } from '../types/inventory';
import {
  DMP_IMAGES,
  formatExactMntFromMillions,
  formatInteger,
  formatMntMillions,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import { getDepartmentIdentity } from './departmentTheme';
import { writeAnimatedPptxFile } from './pptxAnimations';

const COLORS = {
  navy: '0B2240',
  darkNavy: '07162B',
  copper: 'EA580C',
  copperDark: 'C2410C',
  slate900: '0F172A',
  slate600: '475569',
  slate400: '94A3B8',
  slate200: 'E2E8F0',
  slate50: 'F8FAFC',
  white: 'FFFFFF',
};

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function addStandardChrome(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  logoImg: string | null,
  num: string,
  kicker: string,
  title: string,
  footerLeft: string,
  footerRight: string
) {
  slide.background = { color: COLORS.white };
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 8.2,
    h: 0.06,
    fill: { color: COLORS.navy },
    line: { color: COLORS.navy, width: 0 },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 8.2,
    y: 0,
    w: 1.8,
    h: 0.06,
    fill: { color: COLORS.copper },
    line: { color: COLORS.copper, width: 0 },
  });
  slide.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 1.05,
    w: 8.8,
    h: 0,
    line: { color: COLORS.slate200, width: 1 },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 0.34,
    w: 0.36,
    h: 0.36,
    fill: { color: COLORS.navy },
    line: { color: COLORS.navy, width: 0 },
  });
  slide.addText(num, {
    x: 0.6,
    y: 0.34,
    w: 0.36,
    h: 0.36,
    fontSize: 11,
    bold: true,
    align: 'center',
    valign: 'middle',
    color: 'FDBA74',
    fontFace: 'Calibri',
  });
  slide.addText(kicker, {
    x: 1.06,
    y: 0.28,
    w: 5.3,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: COLORS.slate600,
    fontFace: 'Calibri',
  });
  slide.addText(title, {
    x: 1.06,
    y: 0.5,
    w: 5.8,
    h: 0.45,
    fontSize: 16.5,
    bold: true,
    color: COLORS.navy,
    fontFace: 'Calibri',
  });
  if (logoImg) {
    slide.addImage({
      data: logoImg,
      x: 7.95,
      y: 0.24,
      w: 1.45,
      h: 0.34,
      sizing: { type: 'contain', w: 1.45, h: 0.34 },
    });
  }
  slide.addText('ДАРХАНЫ ТӨМӨРЛӨГИЙН ҮЙЛДВЭР ХХК · ГАНГИЙН ҮЙЛДВЭР', {
    x: 6.4,
    y: 0.63,
    w: 3.0,
    h: 0.2,
    fontSize: 8,
    bold: true,
    align: 'right',
    color: COLORS.navy,
    fontFace: 'Calibri',
  });

  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 5.18,
    w: 10,
    h: 0.445,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 0.5 },
  });
  slide.addText(footerLeft, {
    x: 0.6,
    y: 5.25,
    w: 6.8,
    h: 0.3,
    fontSize: 8.5,
    color: COLORS.slate600,
    fontFace: 'Calibri',
  });
  slide.addText(footerRight, {
    x: 7.4,
    y: 5.25,
    w: 2.0,
    h: 0.3,
    fontSize: 8.5,
    bold: true,
    align: 'right',
    color: COLORS.navy,
    fontFace: 'Calibri',
  });
}

export async function exportTransferPptx(data: InventoryReportData): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = data.meta.storekeeperName;
  pptx.company = data.meta.companyName;
  pptx.title = data.transferMeta.docTitle;

  const [logoImg, logoColorImg, billetsImg] = await Promise.all([
    fetchImageAsDataUri(DMP_IMAGES.logoWhite),
    fetchImageAsDataUri(DMP_IMAGES.logoColor),
    fetchImageAsDataUri(DMP_IMAGES.billets),
  ]);

  const transfers = data.transfers || [];
  const totalQty = transfers.reduce((s, t) => s + t.quantity, 0);
  const totalOrig = transfers.reduce((s, t) => s + t.originalCostMnt, 0);
  const totalDep = transfers.reduce((s, t) => s + t.accumulatedDepMnt, 0);
  const totalNet = transfers.reduce((s, t) => s + t.netBookValueMnt, 0);
  const footerLeft = `${data.meta.companyName} · Гангийн үйлдвэр · Үндсэн хөрөнгийн шилжүүлэг`;

  // Slide 01: Cover
  const s1 = pptx.addSlide();
  s1.background = { color: COLORS.darkNavy };
  if (billetsImg) {
    s1.addImage({
      data: billetsImg,
      x: 0,
      y: 0,
      w: 10,
      h: 5.625,
      sizing: { type: 'cover', w: 10, h: 5.625 },
    });
  }
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 5.625,
    fill: { color: COLORS.darkNavy, transparency: 22 },
  });
  if (logoImg) {
    s1.addImage({
      data: logoImg,
      x: 0.6,
      y: 0.36,
      w: 1.9,
      h: 0.42,
      sizing: { type: 'contain', w: 1.9, h: 0.42 },
    });
  }
  s1.addText(`${data.meta.companyName}\nГАНГИЙН ҮЙЛДВЭР · ҮНДСЭН ХӨРӨНГӨ ШИЛЖҮҮЛЭГ`, {
    x: logoImg ? 2.65 : 0.6,
    y: 0.36,
    w: 4.5,
    h: 0.48,
    fontSize: 10.5,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`${data.meta.orderNumber} дүгээр тушаал\n${data.transferMeta.preparedDate}`, {
    x: 6.8,
    y: 0.4,
    w: 2.6,
    h: 0.45,
    fontSize: 10,
    align: 'right',
    color: 'FDBA74',
  });
  s1.addText(data.transferMeta.orderRef, {
    x: 0.6,
    y: 1.65,
    w: 8.6,
    h: 0.3,
    fontSize: 11,
    bold: true,
    color: 'FDBA74',
  });
  s1.addText(data.transferMeta.docTitle, {
    x: 0.6,
    y: 2.02,
    w: 8.8,
    h: 1.2,
    fontSize: 28,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(data.transferMeta.summaryNote, {
    x: 0.6,
    y: 3.3,
    w: 8.5,
    h: 0.8,
    fontSize: 12.5,
    color: 'E2E8F0',
  });
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 4.55,
    w: 10,
    h: 1.075,
    fill: { color: '061326', transparency: 15 },
  });
  s1.addText(`Нийт шилжүүлэг:\n${transfers.length} баримт (${formatInteger(totalQty)} ш)`, {
    x: 0.6,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`Анхны өртөг:\n${formatMntMillions(totalOrig)} сая ₮`, {
    x: 3.0,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`Үлдэгдэл өртөг:\n${formatMntMillions(totalNet)} сая ₮`, {
    x: 5.4,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: 'FDBA74',
  });
  s1.addText(`${data.meta.storekeeperName}\n${data.meta.storekeeperTitle}`, {
    x: 7.7,
    y: 4.72,
    w: 1.7,
    h: 0.7,
    fontSize: 10,
    align: 'right',
    color: COLORS.white,
  });

  // Slide 02: KPI + Flows
  const s2 = pptx.addSlide();
  addStandardChrome(
    pptx,
    s2,
    logoColorImg,
    '02',
    'Үндсэн хөрөнгө шилжүүлэг · Гангийн үйлдвэр',
    'Шилжүүлгийн нэгдсэн товчоо ба Цех хоорондын урсгал',
    footerLeft,
    `${data.transferMeta.preparedDate}   |   02 / 04`
  );
  const kpis = [
    { label: 'Нийт баримт / Тоо', val: `${transfers.length} (${formatInteger(totalQty)} ш)` },
    { label: 'Нийт анхны өртөг', val: `${formatMntMillions(totalOrig)} сая ₮` },
    { label: 'Хуримтлагдсан элэгдэл', val: `${formatMntMillions(totalDep)} сая ₮` },
    { label: 'Үлдэгдэл өртөг', val: `${formatMntMillions(totalNet)} сая ₮` },
  ];
  kpis.forEach((k, idx) => {
    const x = 0.6 + idx * 2.25;
    s2.addShape(pptx.ShapeType.rect, {
      x,
      y: 1.25,
      w: 2.05,
      h: 1.0,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s2.addText(k.label, { x: x + 0.12, y: 1.35, w: 1.8, h: 0.25, fontSize: 9, color: COLORS.slate600 });
    s2.addText(k.val, {
      x: x + 0.12,
      y: 1.65,
      w: 1.8,
      h: 0.45,
      fontSize: 15,
      bold: true,
      color: idx === 3 ? COLORS.copperDark : COLORS.navy,
    });
  });

  transfers.slice(0, 5).forEach((item, idx) => {
    const y = 2.45 + idx * 0.52;
    const fromT = getDepartmentIdentity(item.fromDepartment);
    const toT = getDepartmentIdentity(item.toDepartment);
    s2.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y,
      w: 8.8,
      h: 0.44,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 0.5 },
    });
    s2.addText(`${item.transferDocNo}  ·  ${item.assetCode}`, {
      x: 0.72,
      y: y + 0.08,
      w: 2.0,
      h: 0.28,
      fontSize: 9,
      bold: true,
      color: COLORS.copperDark,
    });
    s2.addText(item.assetName, {
      x: 2.75,
      y: y + 0.08,
      w: 3.1,
      h: 0.28,
      fontSize: 9.5,
      bold: true,
      color: COLORS.navy,
    });
    s2.addText(`${fromT.code} (${item.fromCustodian})  →  ${toT.code} (${item.toCustodian})`, {
      x: 5.9,
      y: y + 0.08,
      w: 2.1,
      h: 0.28,
      fontSize: 8.5,
      color: COLORS.slate600,
    });
    s2.addText(`${formatMntMillions(item.netBookValueMnt)} сая ₮`, {
      x: 8.05,
      y: y + 0.08,
      w: 1.2,
      h: 0.28,
      fontSize: 9.5,
      bold: true,
      align: 'right',
      color: COLORS.navy,
    });
  });

  // Slide 03: Detailed Table
  const s3 = pptx.addSlide();
  addStandardChrome(
    pptx,
    s3,
    logoColorImg,
    '03',
    'ТӨХ шилжүүлгийн бүртгэл',
    'Шилжүүлсэн үндсэн хөрөнгийн дэлгэрэнгүй жагсаалт',
    footerLeft,
    `${data.transferMeta.preparedDate}   |   03 / 04`
  );
  const trRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Баримт №', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хөрөнгийн код & Нэр', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хаанаас → Хаашаа', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Анхны (сая ₮)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Үлдэгдэл (сая ₮)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Төлөв', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'center' } },
    ],
    ...transfers.slice(0, 8).map((t) => {
      const fromT = getDepartmentIdentity(t.fromDepartment);
      const toT = getDepartmentIdentity(t.toDepartment);
      return [
        { text: `${t.transferDocNo}\n${t.transferDate}` },
        { text: `${t.assetCode} — ${t.assetName}` },
        { text: `${fromT.code} (${t.fromCustodian}) → ${toT.code} (${t.toCustodian})` },
        { text: formatMntMillions(t.originalCostMnt), options: { align: 'right' as const } },
        { text: formatMntMillions(t.netBookValueMnt), options: { align: 'right' as const, bold: true } },
        { text: t.status, options: { align: 'center' as const } },
      ];
    }),
  ];
  s3.addTable(trRows, {
    x: 0.6,
    y: 1.25,
    w: 8.8,
    colW: [1.15, 2.75, 2.15, 0.95, 0.95, 0.85],
    fontSize: 8.5,
    fontFace: 'Calibri',
    border: { pt: 0.5, color: COLORS.slate200 },
    valign: 'middle',
  });

  // Slide 04: Photo Evidence & Sign-off
  const s4 = pptx.addSlide();
  addStandardChrome(
    pptx,
    s4,
    logoColorImg,
    '04',
    'Эд хариуцагчийн картын баталгаажуулалт',
    'Фото баримт ба Гарын үсэг',
    footerLeft,
    `${data.transferMeta.preparedDate}   |   04 / 04`
  );
  transfers.slice(0, 4).forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * 4.5;
    const y = 1.25 + row * 1.45;
    s4.addShape(pptx.ShapeType.rect, {
      x,
      y,
      w: 4.3,
      h: 1.3,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    if (item.photoDataUrl) {
      s4.addImage({
        data: item.photoDataUrl,
        x: x + 0.1,
        y: y + 0.1,
        w: 1.45,
        h: 1.1,
        sizing: { type: 'cover', w: 1.45, h: 1.1 },
      });
    } else {
      s4.addShape(pptx.ShapeType.rect, {
        x: x + 0.1,
        y: y + 0.1,
        w: 1.45,
        h: 1.1,
        fill: { color: COLORS.white },
        line: { color: COLORS.slate200, width: 0.5 },
      });
      s4.addText('Зураггүй', {
        x: x + 0.1,
        y: y + 0.5,
        w: 1.45,
        h: 0.3,
        fontSize: 8.5,
        align: 'center',
        color: COLORS.slate400,
      });
    }
    s4.addText(`${item.assetCode} · ${item.transferDocNo}`, {
      x: x + 1.68,
      y: y + 0.12,
      w: 2.5,
      h: 0.22,
      fontSize: 8.5,
      bold: true,
      color: COLORS.copperDark,
    });
    s4.addText(item.assetName, {
      x: x + 1.68,
      y: y + 0.35,
      w: 2.5,
      h: 0.36,
      fontSize: 9.5,
      bold: true,
      color: COLORS.navy,
    });
    s4.addText(
      `${getDepartmentIdentity(item.fromDepartment).code} → ${getDepartmentIdentity(item.toDepartment).code} | Үлдэгдэл: ${formatMntMillions(item.netBookValueMnt)} сая ₮`,
      {
        x: x + 1.68,
        y: y + 0.8,
        w: 2.5,
        h: 0.35,
        fontSize: 8.5,
        color: COLORS.slate600,
      }
    );
  });

  s4.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 4.2,
    w: 8.8,
    h: 0.8,
    fill: { color: COLORS.navy },
    line: { color: COLORS.navy, width: 0 },
  });
  s4.addText(`БҮРТГЭСЭН:\n${data.meta.storekeeperName}\n${data.meta.storekeeperTitle}`, {
    x: 0.8,
    y: 4.3,
    w: 2.6,
    h: 0.6,
    fontSize: 9,
    color: COLORS.white,
  });
  s4.addText(`ХЯНАСАН:\n${data.meta.plantDirector}\n${data.meta.chiefAccountant}`, {
    x: 3.6,
    y: 4.3,
    w: 2.8,
    h: 0.6,
    fontSize: 9,
    color: COLORS.white,
  });
  s4.addText(`БАТАЛГААЖУУЛСАН:\n${data.meta.commissionChair}\n${data.transferMeta.preparedDate}`, {
    x: 6.6,
    y: 4.3,
    w: 2.6,
    h: 0.6,
    fontSize: 9,
    align: 'right',
    color: 'FDBA74',
  });

  await writeAnimatedPptxFile(pptx, 'DMP_Undsen_Horongo_Shiljuuleg_2026.pptx');
}

export async function exportWriteOffProposalPptx(data: InventoryReportData): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = data.meta.storekeeperName;
  pptx.company = data.meta.companyName;
  pptx.title = 'Үндсэн хөрөнгө актлах санал';

  const [logoImg, logoColorImg, heroImg] = await Promise.all([
    fetchImageAsDataUri(DMP_IMAGES.logoWhite),
    fetchImageAsDataUri(DMP_IMAGES.logoColor),
    fetchImageAsDataUri(DMP_IMAGES.steelHero),
  ]);

  const items = data.writeOffAssets || [];
  const totalQty = items.reduce((s, i) => s + i.quantity, 0);
  const totalOrig = items.reduce((s, i) => s + i.originalCostMnt, 0);
  const totalNet = items.reduce((s, i) => s + i.netBookValueMnt, 0);
  const totalDep = Math.max(0, totalOrig - totalNet);
  const footerLeft = `${data.meta.companyName} · Өмч хамгаалах байнгын зөвлөлд оруулах актлах санал`;

  const chunks: typeof items[] = [];
  for (let i = 0; i < items.length; i += 4) {
    chunks.push(items.slice(i, i + 4));
  }
  if (chunks.length === 0) chunks.push([]);
  const totalSlides = 3 + chunks.length;
  const totalStr = String(totalSlides).padStart(2, '0');

  // Slide 01: Cover
  const s1 = pptx.addSlide();
  s1.background = { color: COLORS.darkNavy };
  if (heroImg) {
    s1.addImage({
      data: heroImg,
      x: 0,
      y: 0,
      w: 10,
      h: 5.625,
      sizing: { type: 'cover', w: 10, h: 5.625 },
    });
  }
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 10,
    h: 5.625,
    fill: { color: COLORS.darkNavy, transparency: 22 },
  });
  if (logoImg) {
    s1.addImage({
      data: logoImg,
      x: 0.6,
      y: 0.36,
      w: 1.9,
      h: 0.42,
      sizing: { type: 'contain', w: 1.9, h: 0.42 },
    });
  }
  s1.addText(`${data.meta.companyName}\nГАНГИЙН ҮЙЛДВЭР · ҮНДСЭН ХӨРӨНГӨ АКТЛАХ САНАЛ`, {
    x: logoImg ? 2.65 : 0.6,
    y: 0.36,
    w: 4.5,
    h: 0.48,
    fontSize: 10.5,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`${data.meta.orderNumber} дүгээр тушаал\nХуралдаан: ${data.writeOffMeta.councilDate}`, {
    x: 6.7,
    y: 0.4,
    w: 2.7,
    h: 0.45,
    fontSize: 10,
    align: 'right',
    color: 'FDBA74',
  });
  s1.addText(data.writeOffMeta.orderRef, {
    x: 0.6,
    y: 1.65,
    w: 8.6,
    h: 0.3,
    fontSize: 11,
    bold: true,
    color: 'FDBA74',
  });
  s1.addText('Үндсэн хөрөнгө актлах санал ба Техникийн дүгнэлт', {
    x: 0.6,
    y: 2.02,
    w: 8.8,
    h: 1.2,
    fontSize: 28,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(data.writeOffMeta.proposalSummary, {
    x: 0.6,
    y: 3.3,
    w: 8.5,
    h: 0.85,
    fontSize: 12.5,
    color: 'E2E8F0',
  });
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 4.55,
    w: 10,
    h: 1.075,
    fill: { color: '061326', transparency: 15 },
  });
  s1.addText(`Актлах хөрөнгө:\n${items.length} нэр (${formatInteger(totalQty)} ш)`, {
    x: 0.6,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`Анхны өртөг:\n${formatExactMntFromMillions(totalOrig)}`, {
    x: 3.0,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: COLORS.white,
  });
  s1.addText(`Үлдэгдэл өртөг:\n${formatExactMntFromMillions(totalNet)}`, {
    x: 5.4,
    y: 4.72,
    w: 2.3,
    h: 0.7,
    fontSize: 11,
    bold: true,
    color: 'FDBA74',
  });
  s1.addText(`${data.meta.storekeeperName}\n${data.meta.storekeeperTitle}`, {
    x: 7.7,
    y: 4.72,
    w: 1.7,
    h: 0.7,
    fontSize: 10,
    align: 'right',
    color: COLORS.white,
  });

  // Slide 02: Summary & Disposal Breakdown
  const s2 = pptx.addSlide();
  addStandardChrome(
    pptx,
    s2,
    logoColorImg,
    '02',
    'Өмч хамгаалах байнгын зөвлөлд оруулах товчоо',
    'Актлах саналын нэгдсэн дүн ба Шийдвэрийн чиглэл',
    footerLeft,
    `${data.writeOffMeta.councilDate}   |   02 / ${totalStr}`
  );
  const summaryStats = [
    { label: 'Актлах саналтай хөрөнгө', val: `${formatInteger(totalQty)} ш (${items.length} нэр)` },
    { label: 'Анхны өртөг (Нийт)', val: `${formatExactMntFromMillions(totalOrig)} (${formatSmartMntMillions(totalOrig)} сая)` },
    { label: 'Хуримтлагдсан элэгдэл', val: `${formatExactMntFromMillions(totalDep)}` },
    { label: 'Цэвэр үлдэгдэл өртөг', val: `${formatExactMntFromMillions(totalNet)}` },
  ];
  summaryStats.forEach((st, idx) => {
    const y = 1.25 + idx * 0.92;
    s2.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y,
      w: 3.6,
      h: 0.78,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s2.addText(st.label, { x: 0.75, y: y + 0.08, w: 3.3, h: 0.22, fontSize: 9, color: COLORS.slate600 });
    s2.addText(st.val, {
      x: 0.75,
      y: y + 0.34,
      w: 3.3,
      h: 0.34,
      fontSize: 14,
      bold: true,
      color: idx === 3 ? COLORS.copperDark : COLORS.navy,
    });
  });

  const byMethod = Object.entries(
    items.reduce<Record<string, { count: number; orig: number }>>((acc, i) => {
      const k = i.disposalMethod || 'Хаягдал төмөр (БҮЦ)';
      if (!acc[k]) acc[k] = { count: 0, orig: 0 };
      acc[k].count += i.quantity;
      acc[k].orig += i.originalCostMnt;
      return acc;
    }, {})
  );
  const mRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Актласны дараах шийдвэр', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Тоо', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Анхны өртөг (сая ₮)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
    ],
    ...byMethod.map(([method, stat]) => [
      { text: method, options: { bold: true } },
      { text: `${stat.count} ш`, options: { align: 'right' as const } },
      { text: formatExactMntFromMillions(stat.orig), options: { align: 'right' as const, bold: true } },
    ]),
  ];
  s2.addTable(mRows, {
    x: 4.5,
    y: 1.25,
    w: 4.9,
    colW: [2.7, 0.8, 1.4],
    fontSize: 9.5,
    fontFace: 'Calibri',
    border: { pt: 0.5, color: COLORS.slate200 },
  });
  s2.addShape(pptx.ShapeType.rect, {
    x: 4.5,
    y: 3.35,
    w: 4.9,
    h: 1.5,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 0.75 },
  });
  s2.addText(data.writeOffMeta.councilName, {
    x: 4.7,
    y: 3.5,
    w: 4.5,
    h: 0.3,
    fontSize: 10.5,
    bold: true,
    color: COLORS.copperDark,
  });
  s2.addText(data.writeOffMeta.proposalSummary, {
    x: 4.7,
    y: 3.85,
    w: 4.5,
    h: 0.85,
    fontSize: 9.5,
    color: COLORS.slate600,
  });

  // Paginated Photo Slides
  chunks.forEach((chunk, chunkIdx) => {
    const slideNum = String(3 + chunkIdx).padStart(2, '0');
    const sw = pptx.addSlide();
    addStandardChrome(
      pptx,
      sw,
      logoColorImg,
      slideNum,
      'Хөрөнгийн код, өртөг ба Фото баримт',
      chunks.length > 1
        ? `Актлах саналтай хөрөнгийн жагсаалт (${chunkIdx + 1}/${chunks.length})`
        : 'Актлах саналтай хөрөнгийн жагсаалт ба Техникийн дүгнэлт',
      footerLeft,
      `${data.writeOffMeta.councilDate}   |   ${slideNum} / ${totalStr}`
    );

    chunk.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 4.5;
      const y = 1.22 + row * 1.9;
      sw.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 4.3,
        h: 1.74,
        fill: { color: COLORS.slate50 },
        line: { color: COLORS.slate200, width: 0.75 },
      });
      if (item.photoDataUrl) {
        sw.addImage({
          data: item.photoDataUrl,
          x: x + 0.12,
          y: y + 0.12,
          w: 1.55,
          h: 1.5,
          sizing: { type: 'cover', w: 1.55, h: 1.5 },
        });
      } else {
        sw.addShape(pptx.ShapeType.rect, {
          x: x + 0.12,
          y: y + 0.12,
          w: 1.55,
          h: 1.5,
          fill: { color: COLORS.white },
          line: { color: COLORS.slate200, width: 0.5 },
        });
        sw.addText('Зураггүй', {
          x: x + 0.12,
          y: y + 0.7,
          w: 1.55,
          h: 0.3,
          fontSize: 8.5,
          align: 'center',
          color: COLORS.slate400,
        });
      }
      sw.addText(`${item.inventoryCode} · ${item.commissionedYear} он · ${item.quantity} ш`, {
        x: x + 1.8,
        y: y + 0.12,
        w: 2.35,
        h: 0.22,
        fontSize: 8.5,
        bold: true,
        color: COLORS.copperDark,
      });
      sw.addText(item.name, {
        x: x + 1.8,
        y: y + 0.34,
        w: 2.35,
        h: 0.38,
        fontSize: 9.5,
        bold: true,
        color: COLORS.navy,
      });
      sw.addText(`${item.disposalMethod || 'Хаягдал төмөр (БҮЦ)'}\n${item.reason}`, {
        x: x + 1.8,
        y: y + 0.75,
        w: 2.35,
        h: 0.55,
        fontSize: 8,
        color: COLORS.slate600,
      });
      sw.addText(
        `Анхны: ${formatExactMntFromMillions(item.originalCostMnt)} / Үлд: ${formatExactMntFromMillions(item.netBookValueMnt)}`,
        {
          x: x + 1.8,
          y: y + 1.36,
          w: 2.35,
          h: 0.25,
          fontSize: 8.5,
          bold: true,
          color: COLORS.navy,
        }
      );
    });
  });

  // Final Slide: Decision & Sign-off
  const sf = pptx.addSlide();
  addStandardChrome(
    pptx,
    sf,
    logoColorImg,
    totalStr,
    'Өмч хамгаалах зөвлөлд өргөн барих',
    'Шийдвэрийн төсөл ба Баталгаажуулалт',
    footerLeft,
    `${data.writeOffMeta.councilDate}   |   ${totalStr} / ${totalStr}`
  );
  const proposals = [
    `1. Нийт ${items.length} нэр төрлийн ${formatInteger(totalQty)} ш үндсэн хөрөнгийг акталж данснаас хасах.`,
    `2. Дахин ашиглах эд ангийг ЗҮА-д, хаягдал металлыг ТБЦ-д жинлэн хүлээлгэн өгөх.`,
    `3. Батлагдсан тогтоол, актыг ТӨБЗГ-ын ТӨХ цахим системд 100% бүртгэн хавсаргах.`,
  ];
  proposals.forEach((p, idx) => {
    const y = 1.35 + idx * 0.78;
    sf.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y,
      w: 8.8,
      h: 0.64,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    sf.addText(p, {
      x: 0.8,
      y: y + 0.14,
      w: 8.4,
      h: 0.36,
      fontSize: 11,
      bold: true,
      color: COLORS.navy,
    });
  });

  sf.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 4.05,
    w: 8.8,
    h: 0.9,
    fill: { color: COLORS.navy },
  });
  sf.addText(`САНАЛ ОРУУЛСАН:\n${data.meta.storekeeperName}\n${data.meta.storekeeperTitle}`, {
    x: 0.8,
    y: 4.18,
    w: 2.6,
    h: 0.65,
    fontSize: 9.5,
    color: COLORS.white,
  });
  sf.addText(`ХЯНАСАН:\n${data.meta.plantDirector}\n${data.meta.chiefAccountant}`, {
    x: 3.6,
    y: 4.18,
    w: 2.8,
    h: 0.65,
    fontSize: 9.5,
    color: COLORS.white,
  });
  sf.addText(`ЗӨВЛӨЛИЙН ДАРГА:\n${data.meta.commissionChair}\n${data.writeOffMeta.councilDate}`, {
    x: 6.6,
    y: 4.18,
    w: 2.6,
    h: 0.65,
    fontSize: 9.5,
    align: 'right',
    color: 'FDBA74',
  });

  await writeAnimatedPptxFile(pptx, 'DMP_Undsen_Horongo_Aktlah_Sanal_2026.pptx');
}
