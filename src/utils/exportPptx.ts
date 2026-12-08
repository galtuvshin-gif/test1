import PptxGenJS from 'pptxgenjs';
import { InventoryReportData } from '../types/inventory';
import {
  DEFAULT_ACCOUNTANT_REPORT,
  DMP_IMAGES,
  findMatchingSubGroup,
  formatExactMnt,
  formatExactMntFromMillions,
  formatInteger,
  formatMntMillions,
  formatQty,
  formatSmartMntMillions,
} from '../data/defaultReportData';
import {
  getDepartmentIdentity,
  groupDepartmentsByUnitType,
} from './departmentTheme';
import { getNormalizedAssetPhotos } from './imageUtils';
import { writeAnimatedPptxFile } from './pptxAnimations';

const COLORS = {
  navy: '0B2240',
  darkNavy: '07162B',
  copper: 'EA580C',
  copperDark: 'C2410C',
  teal: '0F766E',
  slate900: '0F172A',
  slate700: '334155',
  slate600: '475569',
  slate400: '94A3B8',
  slate300: 'CBD5E1',
  slate200: 'E2E8F0',
  slate100: 'F1F5F9',
  slate50: 'F8FAFC',
  white: 'FFFFFF',
  green: '15803D',
  orangeLight: 'FFF7ED',
  orangeSoft: 'FDBA74',
  skySoft: '38BDF8',
};

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type');
    if (ct && !ct.startsWith('image/')) return null;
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

export async function exportInventoryPptx(data: InventoryReportData): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9'; // 10" x 5.625"
  pptx.author = data.meta.storekeeperName;
  pptx.company = data.meta.companyName;
  pptx.title = `${data.meta.reportTitle} (${data.meta.fiscalYear})`;
  pptx.subject = '2026 оны жилийн эцсийн үндсэн хөрөнгийн тооллогын тайлан';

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

  const writeOffs = data.writeOffAssets || [];
  const writeOffChunks: typeof writeOffs[] = [];
  for (let i = 0; i < writeOffs.length; i += 4) {
    writeOffChunks.push(writeOffs.slice(i, i + 4));
  }
  if (writeOffChunks.length === 0) {
    writeOffChunks.push([]);
  }
  const totalSlidesCount = 13 + writeOffChunks.length;
  const totalSlidesStr = String(totalSlidesCount).padStart(2, '0');

  const primaryWriteOffPhotoUrls = Array.from(
    new Set(
      writeOffs
        .map((item) => getNormalizedAssetPhotos(item)[0])
        .filter((u): u is string => Boolean(u))
    )
  );

  const [logoImg, logoColorImg, heroImg, billetsImg, ...woPhotoEntries] = await Promise.all([
    fetchImageAsDataUri(DMP_IMAGES.logoWhite),
    fetchImageAsDataUri(DMP_IMAGES.logoColor),
    fetchImageAsDataUri(DMP_IMAGES.steelHero),
    fetchImageAsDataUri(DMP_IMAGES.billets),
    ...primaryWriteOffPhotoUrls.map(async (url) => [url, await fetchImageAsDataUri(url)] as const),
  ]);

  const woPhotoMap = new Map<string, string>();
  woPhotoEntries.forEach(([url, resolved]) => {
    if (resolved) woPhotoMap.set(url, resolved);
  });

  const addSlideChrome = (
    slide: PptxGenJS.Slide,
    num: string,
    kicker: string,
    title: string,
    pageNumStr?: string
  ) => {
    const displayPage = pageNumStr || num;
    slide.background = { color: COLORS.white };
    slide.addShape(pptx.ShapeType.line, {
      x: 0.6,
      y: 0.96,
      w: 8.8,
      h: 0,
      line: { color: COLORS.slate200, width: 1 },
    });
    slide.addText(num, {
      x: 0.56,
      y: 0.25,
      w: 0.5,
      h: 0.55,
      fontSize: 22,
      bold: true,
      color: COLORS.slate300,
      fontFace: 'Calibri',
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 1.12,
      y: 0.3,
      w: 0.03,
      h: 0.46,
      fill: { color: COLORS.copper },
      line: { color: COLORS.copper, width: 0 },
    });
    slide.addText(kicker, {
      x: 1.24,
      y: 0.24,
      w: 5.2,
      h: 0.2,
      fontSize: 8.5,
      bold: true,
      color: COLORS.copperDark,
      fontFace: 'Calibri',
    });
    slide.addText(title, {
      x: 1.24,
      y: 0.44,
      w: 5.5,
      h: 0.4,
      fontSize: 16.5,
      bold: true,
      color: COLORS.navy,
      fontFace: 'Calibri',
    });
    if (logoColorImg) {
      slide.addImage({
        data: logoColorImg,
        x: 6.9,
        y: 0.25,
        w: 1.32,
        h: 0.46,
        sizing: { type: 'contain', w: 1.32, h: 0.46 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 8.3,
        y: 0.34,
        w: 0.015,
        h: 0.3,
        fill: { color: COLORS.slate300 },
        line: { color: COLORS.slate300, width: 0 },
      });
      slide.addText(`${data.meta.orderNumber}\n${bs.asOfDate}`, {
        x: 8.36,
        y: 0.3,
        w: 1.04,
        h: 0.38,
        fontSize: 8,
        bold: true,
        align: 'right',
        color: COLORS.slate600,
        fontFace: 'Calibri',
      });
    } else {
      slide.addText('ДАРХАНЫ ТӨМӨРЛӨГИЙН ҮЙЛДВЭР ХХК', {
        x: 6.7,
        y: 0.32,
        w: 2.7,
        h: 0.22,
        fontSize: 8,
        bold: true,
        align: 'right',
        color: COLORS.navy,
        fontFace: 'Calibri',
      });
      slide.addText(`${data.meta.orderNumber} · ${bs.asOfDate}`, {
        x: 6.7,
        y: 0.52,
        w: 2.7,
        h: 0.2,
        fontSize: 8,
        align: 'right',
        color: COLORS.slate600,
        fontFace: 'Calibri',
      });
    }

    // Clean White Hairline Footer
    slide.addShape(pptx.ShapeType.line, {
      x: 0.6,
      y: 5.2,
      w: 8.8,
      h: 0,
      line: { color: COLORS.slate200, width: 0.75 },
    });
    slide.addText(`${data.meta.companyName} · Гангийн үйлдвэр · ${data.meta.orderNumber}`, {
      x: 0.6,
      y: 5.25,
      w: 6.4,
      h: 0.28,
      fontSize: 8.5,
      color: COLORS.slate600,
      fontFace: 'Calibri',
    });
    slide.addText(`${data.meta.presentedDate}   |   ${displayPage} / ${totalSlidesStr}`, {
      x: 7.2,
      y: 5.25,
      w: 2.2,
      h: 0.28,
      fontSize: 8.5,
      bold: true,
      align: 'right',
      color: COLORS.navy,
      fontFace: 'Calibri',
    });
  };

  // SLIDE 01: ASYMMETRIC ARCHITECTURAL COVER
  const s1 = pptx.addSlide();
  s1.background = { color: COLORS.darkNavy };
  if (heroImg) {
    s1.addImage({
      data: heroImg,
      x: 6.4,
      y: 0,
      w: 3.6,
      h: 4.58,
      sizing: { type: 'cover', w: 3.6, h: 4.58 },
    });
    s1.addShape(pptx.ShapeType.rect, {
      x: 6.4,
      y: 0,
      w: 3.6,
      h: 4.58,
      fill: { color: '061326', transparency: 42 },
    });
  }
  s1.addShape(pptx.ShapeType.rect, {
    x: 6.38,
    y: 0,
    w: 0.04,
    h: 4.58,
    fill: { color: COLORS.copper },
  });
  if (logoImg) {
    s1.addImage({
      data: logoImg,
      x: 0.6,
      y: 0.36,
      w: 1.75,
      h: 0.4,
      sizing: { type: 'contain', w: 1.75, h: 0.4 },
    });
  }
  s1.addText(`${data.meta.companyName}\n${data.meta.plantScope}`, {
    x: logoImg ? 2.48 : 0.6,
    y: 0.36,
    w: 3.7,
    h: 0.44,
    fontSize: 9.5,
    bold: true,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText(
    `${data.meta.orderDate} · ${data.meta.orderNumber} тоот тушаал · ${data.meta.inventoryPeriod}`,
    {
      x: 0.6,
      y: 1.24,
      w: 5.5,
      h: 0.24,
      fontSize: 9.5,
      bold: true,
      color: COLORS.orangeSoft,
      fontFace: 'Calibri',
    }
  );
  s1.addText(data.meta.reportTitle, {
    x: 0.6,
    y: 1.54,
    w: 5.5,
    h: 1.45,
    fontSize: 25,
    bold: true,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText(data.meta.reportSubtitle, {
    x: 0.6,
    y: 3.04,
    w: 5.5,
    h: 0.34,
    fontSize: 11.5,
    bold: true,
    color: COLORS.slate200,
    fontFace: 'Calibri',
  });
  s1.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 3.46,
    w: 5.4,
    h: 0,
    line: { color: COLORS.slate600, width: 0.75 },
  });
  s1.addText(acc.accountClassifications.join(' · '), {
    x: 0.6,
    y: 3.52,
    w: 5.5,
    h: 0.68,
    fontSize: 8.5,
    color: COLORS.slate300,
    fontFace: 'Calibri',
  });
  s1.addText(
    `${acc.commissionCount} хүний комисс · ${rec.accountTypesCount} төрлийн данс · 100% QR & баримтжуулалт`,
    {
      x: 0.6,
      y: 4.24,
      w: 5.5,
      h: 0.24,
      fontSize: 8.5,
      color: COLORS.slate400,
      fontFace: 'Calibri',
    }
  );

  // Right photo balance callout
  s1.addShape(pptx.ShapeType.line, {
    x: 6.72,
    y: 3.12,
    w: 2.95,
    h: 0,
    line: { color: COLORS.orangeSoft, width: 1 },
  });
  s1.addText(`НББ-ИЙН ${bs.asOfDate}-НИЙ ДАНСНЫ ҮЛДЭГДЭЛ`, {
    x: 6.72,
    y: 3.2,
    w: 2.95,
    h: 0.22,
    fontSize: 8.5,
    bold: true,
    color: COLORS.orangeSoft,
    fontFace: 'Calibri',
  });
  s1.addText(`${formatMntMillions(bs.originalCostMnt / 1_000_000)} сая ₮`, {
    x: 6.72,
    y: 3.44,
    w: 2.95,
    h: 0.42,
    fontSize: 19,
    bold: true,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText(`${formatQty(bs.totalQty)} тоо хэмжээ (Анхны өртөг)`, {
    x: 6.72,
    y: 3.88,
    w: 2.95,
    h: 0.24,
    fontSize: 9.5,
    color: COLORS.slate200,
    fontFace: 'Calibri',
  });

  // Bottom strip
  s1.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 4.58,
    w: 10,
    h: 1.045,
    fill: { color: '050F1E' },
  });
  s1.addText('Тайлан боловсруулсан\nС.Халиун\nТооллогын нарийн бичиг', {
    x: 0.6,
    y: 4.7,
    w: 2.2,
    h: 0.82,
    fontSize: 9.5,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText('Хянасан\nГ.Мөнгөнцоож\nКомиссын ахлах · Үйлдвэрийн дарга', {
    x: 2.95,
    y: 4.7,
    w: 2.55,
    h: 0.82,
    fontSize: 9.5,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText(`Бүрэлдэхүүн\n${acc.commissionCount} хүн (Хавсралт 1)\nЦех, нэгжийн удирдлага, ИТА`, {
    x: 5.65,
    y: 4.7,
    w: 2.2,
    h: 0.82,
    fontSize: 9.5,
    color: COLORS.white,
    fontFace: 'Calibri',
  });
  s1.addText(`Тайлангийн огноо\n${data.meta.presentedDate}\n${data.meta.website}`, {
    x: 7.9,
    y: 4.7,
    w: 1.5,
    h: 0.82,
    fontSize: 9.5,
    align: 'right',
    color: COLORS.orangeSoft,
    fontFace: 'Calibri',
  });
  if (data.speakerNotes[0]) s1.addNotes(data.speakerNotes[0]);

  // SLIDE 02: LEGAL BASIS & ORGANIZATION (DARK ANCHOR + EDITORIAL MATRIX)
  const s2 = pptx.addSlide();
  addSlideChrome(s2, '02', 'БҮЛЭГ 1–2 · ХУУЛЬ ЭРХ ЗҮЙ', 'Эрх зүйн үндэслэл ба Зохион байгуулалт');
  s2.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.08,
    w: 3.7,
    h: 4.0,
    fill: { color: COLORS.navy },
  });
  const subGroups = data.subGroups || [];
  s2.addText(
    `КОМИССЫН БҮРЭЛДЭХҮҮН\n${acc.commissionCount} хүн\nХавсралт 1 · ${subGroups.length} хэсэг (${subGroups.map((s) => s.memberCount).join('+')})`,
    {
      x: 0.82,
      y: 1.22,
      w: 1.7,
      h: 0.85,
      fontSize: 9.2,
      bold: true,
      color: COLORS.orangeSoft,
    }
  );
  s2.addText(
    `НББ-ИЙН ТАСАЛБАР\n${bs.asOfDate}\nБиет: ${data.meta.inventoryPeriod}`,
    {
      x: 2.55,
      y: 1.22,
      w: 1.6,
      h: 0.85,
      fontSize: 9.5,
      bold: true,
      color: COLORS.white,
    }
  );
  s2.addShape(pptx.ShapeType.line, {
    x: 0.82,
    y: 2.12,
    w: 3.26,
    h: 0,
    line: { color: COLORS.slate600, width: 0.75 },
  });
  s2.addText('НЭГ. НББ, ӨМЧИЙН ЭРХ ЗҮЙН ҮНДЭСЛЭЛ', {
    x: 0.82,
    y: 2.22,
    w: 3.26,
    h: 0.22,
    fontSize: 8.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s2.addText(acc.legalBasis, {
    x: 0.82,
    y: 2.46,
    w: 3.26,
    h: 1.0,
    fontSize: 8.2,
    color: COLORS.slate200,
  });
  s2.addShape(pptx.ShapeType.line, {
    x: 0.82,
    y: 3.55,
    w: 3.26,
    h: 0,
    line: { color: COLORS.slate600, width: 0.75 },
  });
  s2.addText('ТООЛЛОГЫН ЗОРИЛГО', {
    x: 0.82,
    y: 3.64,
    w: 3.26,
    h: 0.22,
    fontSize: 8.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s2.addText(acc.purpose, {
    x: 0.82,
    y: 3.88,
    w: 3.26,
    h: 1.05,
    fontSize: 8.2,
    color: COLORS.slate200,
  });

  // Right editorial panel
  s2.addShape(pptx.ShapeType.rect, {
    x: 4.46,
    y: 1.08,
    w: 4.94,
    h: 4.0,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s2.addText('Хоёр. Биет тооллогын үндсэн ажил', {
    x: 4.66,
    y: 1.2,
    w: 4.54,
    h: 0.25,
    fontSize: 10.5,
    bold: true,
    color: COLORS.navy,
  });
  acc.inventoryTasks.slice(0, 6).forEach((task, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const tx = 4.66 + col * 2.3;
    const ty = 1.54 + row * 0.56;
    s2.addText(`0${idx + 1}.  ${task}`, {
      x: tx,
      y: ty,
      w: 2.2,
      h: 0.5,
      fontSize: 8.2,
      color: COLORS.slate700,
    });
  });

  s2.addText(`Үндсэн хөрөнгийн дансны ${acc.accountClassifications.length} ангилал`, {
    x: 4.66,
    y: 3.24,
    w: 4.54,
    h: 0.24,
    fontSize: 10.5,
    bold: true,
    color: COLORS.navy,
  });
  const classCount = acc.accountClassifications.length;
  const classRows = Math.max(1, Math.ceil(classCount / 4));
  const availH = 1.48;
  const rowStep = classRows > 1 ? Math.min(0.66, availH / classRows) : 0.62;
  const cardH = Math.max(0.38, rowStep - 0.06);
  acc.accountClassifications.forEach((cls, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = 4.66 + col * 1.15;
    const cy = 3.52 + row * rowStep;
    s2.addShape(pptx.ShapeType.rect, {
      x: cx,
      y: cy,
      w: 1.08,
      h: cardH,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s2.addText(`${String(idx + 1).padStart(2, '0')}\n${cls}`, {
      x: cx + 0.05,
      y: cy + 0.04,
      w: 0.98,
      h: cardH - 0.08,
      fontSize: classRows >= 3 ? 7.2 : 8,
      bold: true,
      color: COLORS.navy,
      valign: 'top',
    });
  });
  if (data.speakerNotes[1]) s2.addNotes(data.speakerNotes[1]);

  // SLIDE 03: COMMISSION COMPOSITION & 5 SUB-WORKING GROUPS (ХАВСРАЛТ 1)
  const s3Sub = pptx.addSlide();
  addSlideChrome(
    s3Sub,
    '03',
    `БҮЛЭГ 2 · ${data.meta.orderNumber} ТУШААЛ · ${acc.commissionCount} ГИШҮҮН`,
    'Тооллогын комиссын бүрэлдэхүүн (Хавсралт 1)'
  );
  const totalSubMembers = subGroups.reduce((sum, sg) => sum + (sg.memberCount || 0), 0);

  // Top 4 summary tiles
  s3Sub.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.06,
    w: 2.08,
    h: 0.86,
    fill: { color: COLORS.navy },
  });
  s3Sub.addText(
    `НИЙТ БҮРЭЛДЭХҮҮН\n${acc.commissionCount} хүн\n${subGroups.length} ажлын хэсэг (${totalSubMembers})`,
    {
      x: 0.72,
      y: 1.12,
      w: 1.84,
      h: 0.74,
      fontSize: 9.5,
      bold: true,
      color: COLORS.white,
    }
  );

  const subMetaCards = [
    {
      kicker: 'КОМИССЫН АХЛАХ',
      main: data.meta.commissionChair,
      sub: 'Гангийн үйлдвэрийн дарга',
    },
    {
      kicker: 'НАРИЙН БИЧИГ',
      main: data.meta.commissionSecretary,
      sub: 'Үндсэн хөрөнгийн нягтлан',
    },
    {
      kicker: 'ТООЛЛОГЫН ХУГАЦАА',
      main: data.meta.inventoryPeriod,
      sub: `Тасалбар: ${bs.asOfDate} · ${data.meta.orderNumber}`,
    },
  ];
  subMetaCards.forEach((card, idx) => {
    const cx = 2.8 + idx * 2.24;
    s3Sub.addShape(pptx.ShapeType.rect, {
      x: cx,
      y: 1.06,
      w: 2.12,
      h: 0.86,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s3Sub.addText(card.kicker, {
      x: cx + 0.1,
      y: 1.11,
      w: 1.92,
      h: 0.18,
      fontSize: 7.5,
      bold: true,
      color: COLORS.copperDark,
    });
    s3Sub.addText(card.main, {
      x: cx + 0.1,
      y: 1.3,
      w: 1.92,
      h: 0.34,
      fontSize: 8.8,
      bold: true,
      color: COLORS.navy,
    });
    s3Sub.addText(card.sub, {
      x: cx + 0.1,
      y: 1.66,
      w: 1.92,
      h: 0.2,
      fontSize: 7.3,
      color: COLORS.slate600,
    });
  });

  const subGroupRows: PptxGenJS.TableRow[] = [
    [
      { text: '№', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Ажлын хэсгийн хариуцах хөрөнгийн ангилал', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хугацаа', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хэсгийн ахлагч', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Нарийн бичиг', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Бүрэлдэхүүн', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хувь', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
    ],
    ...subGroups.map((sg, idx) => {
      const share = totalSubMembers > 0 ? (sg.memberCount / totalSubMembers) * 100 : 0;
      const fill = idx % 2 === 1 ? COLORS.slate50 : COLORS.white;
      return [
        { text: `0${idx + 1}`, options: { bold: true, color: COLORS.copperDark, fill: { color: fill } } },
        { text: sg.name, options: { bold: true, color: COLORS.navy, fill: { color: fill } } },
        { text: sg.period, options: { color: COLORS.slate600, fill: { color: fill } } },
        { text: sg.leader, options: { color: COLORS.navy, fill: { color: fill } } },
        { text: sg.secretary, options: { color: COLORS.slate600, fill: { color: fill } } },
        { text: `${sg.memberCount} хүн`, options: { bold: true, align: 'right' as const, color: COLORS.navy, fill: { color: fill } } },
        { text: `${share.toFixed(1)}%`, options: { align: 'right' as const, color: COLORS.slate600, fill: { color: fill } } },
      ];
    }),
    [
      {
        text: `НИЙТ ТООЛЛОГЫН КОМИСС (${subGroups.length} ажлын хэсэг · Хавсралт 1):`,
        options: { colspan: 5, bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white },
      },
      {
        text: `${totalSubMembers} хүн`,
        options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.orangeSoft },
      },
      {
        text: '100.0%',
        options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white },
      },
    ],
  ];
  s3Sub.addTable(subGroupRows, {
    x: 0.6,
    y: 2.02,
    w: 8.8,
    fontSize: 8.2,
    border: { pt: 0.5, color: COLORS.slate200 },
    colW: [0.36, 2.38, 1.15, 1.82, 1.75, 0.78, 0.56],
    rowH: [0.32, 0.38, 0.38, 0.38, 0.38, 0.38, 0.34],
  });
  s3Sub.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 4.66,
    w: 8.8,
    h: 0.44,
    fill: { color: COLORS.orangeLight },
    line: { color: COLORS.copper, width: 0.5 },
  });
  s3Sub.addText(`Зохион байгуулалт: ${data.meta.methodologyNote}`, {
    x: 0.72,
    y: 4.7,
    w: 8.56,
    h: 0.36,
    fontSize: 7.6,
    color: COLORS.slate700,
  });
  if (data.speakerNotes[2]) s3Sub.addNotes(data.speakerNotes[2]);

  // SLIDE 04: ASSET MOVEMENT & BALANCE SHEET (LEDGER + DARK DOUGHNUT PANEL)
  const s3 = pptx.addSlide();
  addSlideChrome(s3, '04', 'БҮЛЭГ 3.1 · САНХҮҮГИЙН МЭДЭЭЛЭЛ', 'Хөрөнгийн хөдөлгөөн ба Балансын үлдэгдэл');

  const movementTableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Үзүүлэлт (Хөрөнгийн хөдөлгөөн, өөрчлөлт)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Тоо хэмжээ', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Дүн (төгрөг)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
    ],
    ...acc.movementRows.map((row) => {
      const isFinal = row.id === 'mv-8';
      const fillColor = isFinal ? COLORS.navy : row.isSummary ? COLORS.slate50 : COLORS.white;
      const textColor = isFinal
        ? COLORS.white
        : row.isNegative
        ? COLORS.copperDark
        : COLORS.navy;
      return [
        {
          text: row.label,
          options: {
            bold: Boolean(row.isSummary || isFinal),
            fill: { color: fillColor },
            color: textColor,
          },
        },
        {
          text: formatQty(row.quantity),
          options: {
            bold: Boolean(row.isSummary || isFinal),
            align: 'right' as const,
            fill: { color: fillColor },
            color: textColor,
          },
        },
        {
          text: formatExactMnt(row.amountMnt, false),
          options: {
            bold: Boolean(row.isSummary || isFinal),
            align: 'right' as const,
            fill: { color: fillColor },
            color: isFinal ? COLORS.orangeSoft : textColor,
          },
        },
      ];
    }),
  ];
  s3.addTable(movementTableRows, {
    x: 0.6,
    y: 1.1,
    w: 5.35,
    fontSize: 8.5,
    border: { pt: 0.5, color: COLORS.slate200 },
    colW: [2.85, 0.95, 1.55],
    rowH: 0.36,
  });
  s3.addText(acc.movementNote, {
    x: 0.6,
    y: 4.42,
    w: 5.35,
    h: 0.66,
    fontSize: 8.5,
    color: COLORS.slate600,
  });

  // Right dark navy balance panel
  s3.addShape(pptx.ShapeType.rect, {
    x: 6.12,
    y: 1.1,
    w: 3.28,
    h: 3.98,
    fill: { color: COLORS.navy },
  });
  s3.addText(`НББ-ИЙН БАЛАНСЫН ДҮН (${bs.asOfDate})`, {
    x: 6.32,
    y: 1.24,
    w: 2.1,
    h: 0.2,
    fontSize: 8,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s3.addText('Цэвэр өсөлт\n+4.82%', {
    x: 8.35,
    y: 1.24,
    w: 0.85,
    h: 0.38,
    fontSize: 9,
    bold: true,
    align: 'right',
    color: '6EE7B7',
  });
  s3.addText(formatExactMnt(bs.originalCostMnt), {
    x: 6.32,
    y: 1.46,
    w: 2.88,
    h: 0.34,
    fontSize: 15,
    bold: true,
    color: COLORS.white,
  });
  s3.addText(`Нийт ${formatQty(bs.totalQty)} тоо хэмжээ`, {
    x: 6.32,
    y: 1.82,
    w: 2.88,
    h: 0.2,
    fontSize: 8.5,
    color: COLORS.slate300,
  });

  s3.addChart(
    pptx.ChartType.doughnut,
    [
      {
        name: 'Өртгийн бүтэц',
        labels: [
          `Хуримтлагдсан элэгдэл (${depSharePct.toFixed(1)}%)`,
          `Үлдэгдэл өртөг (NBV) (${nbvSharePct.toFixed(1)}%)`,
        ],
        values: [bs.accumulatedDepMnt, bs.netBookValueMnt],
      },
    ],
    {
      x: 6.32,
      y: 2.08,
      w: 2.88,
      h: 1.65,
      chartColors: [COLORS.copper, COLORS.skySoft],
      showLegend: true,
      legendPos: 'b',
      legendColor: COLORS.white,
      showPercent: true,
      dataLabelColor: COLORS.white,
    }
  );

  s3.addText(
    `Хуримтлагдсан элэгдэл: ${formatExactMnt(bs.accumulatedDepMnt)}\nҮлдэгдэл өртөг (NBV): ${formatExactMnt(bs.netBookValueMnt)}`,
    {
      x: 6.32,
      y: 3.85,
      w: 2.88,
      h: 0.56,
      fontSize: 9,
      bold: true,
      color: COLORS.white,
    }
  );
  s3.addText('2026 оны цэвэр өсөлт: +6,496,805,214.81 ₮ (+107 ш).', {
    x: 6.32,
    y: 4.5,
    w: 2.88,
    h: 0.44,
    fontSize: 8,
    color: COLORS.slate300,
  });
  if (data.speakerNotes[3]) s3.addNotes(data.speakerNotes[3]);

  // SLIDE 05: ТӨХ-4..7 ASSET CATEGORIES BREAKDOWN
  const sCat = pptx.addSlide();
  addSlideChrome(
    sCat,
    '05',
    'БҮЛЭГ 3.2 · ХӨРӨНГИЙН БҮТЭЦ (САЯ ₮)',
    'ТӨХ-4..7 Маягтаарх Хөрөнгийн ангилал'
  );
  const catTotalBook = data.categories.reduce((s, c) => s + c.count, 0);
  const catTotalCounted = data.categories.reduce((s, c) => s + c.countedCount, 0);
  const catTotalOrig = data.categories.reduce((s, c) => s + c.originalCostMnt, 0);
  const catTotalDep = data.categories.reduce((s, c) => s + c.accumulatedDepMnt, 0);
  const catTotalNbv = data.categories.reduce((s, c) => s + c.netBookValueMnt, 0);

  const catRows: PptxGenJS.TableRow[] = [
    [
      { text: 'ТӨХ', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Данс', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хөрөнгийн ангилал', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Бүртгэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Тоолсон', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Анхны', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Элэгдэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Үлдэгдэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
    ],
    ...data.categories.map((cat, idx) => {
      const fill = idx % 2 === 1 ? COLORS.slate50 : COLORS.white;
      return [
        { text: cat.tehForm, options: { bold: true, color: COLORS.copperDark, fill: { color: fill } } },
        { text: cat.accountCode, options: { color: COLORS.slate600, fill: { color: fill } } },
        { text: cat.name, options: { bold: true, color: COLORS.navy, fill: { color: fill } } },
        { text: formatQty(cat.count), options: { align: 'right' as const, fill: { color: fill }, color: COLORS.navy } },
        { text: formatQty(cat.countedCount), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: COLORS.green } },
        { text: formatMntMillions(cat.originalCostMnt), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: COLORS.navy } },
        { text: formatMntMillions(cat.accumulatedDepMnt), options: { align: 'right' as const, fill: { color: fill }, color: COLORS.slate600 } },
        { text: formatMntMillions(cat.netBookValueMnt), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: COLORS.navy } },
      ];
    }),
    [
      { text: 'НИЙТ ДҮН (сая ₮):', options: { colspan: 3, bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: formatQty(catTotalBook), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: formatQty(catTotalCounted), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: '6EE7B7' } },
      { text: formatMntMillions(catTotalOrig), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.orangeSoft } },
      { text: formatMntMillions(catTotalDep), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: formatMntMillions(catTotalNbv), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.skySoft } },
    ],
  ];
  sCat.addTable(catRows, {
    x: 0.6,
    y: 1.08,
    w: 5.85,
    fontSize: 7.7,
    border: { pt: 0.5, color: COLORS.slate200 },
    colW: [0.54, 0.58, 1.65, 0.62, 0.62, 0.64, 0.6, 0.6],
    rowH: [0.34, 0.54, 0.54, 0.54, 0.54, 0.54, 0.36],
  });
  sCat.addText(
    `Бүртгэлийн дүн: ${formatQty(catTotalBook)} · Биетээр тоологдсон: ${formatQty(catTotalCounted)} · Зөрүү: ТӨ-4 бүлэгт 2 ш (ТӨ-11).`,
    { x: 0.6, y: 4.72, w: 5.85, h: 0.32, fontSize: 8.2, color: COLORS.slate600 }
  );

  // Right dark category weight panel
  sCat.addShape(pptx.ShapeType.rect, {
    x: 6.62,
    y: 1.08,
    w: 2.78,
    h: 4.0,
    fill: { color: COLORS.navy },
  });
  sCat.addText('АНХНЫ ӨРТГИЙН ХУВИАРЛАЛТ', {
    x: 6.78,
    y: 1.18,
    w: 2.46,
    h: 0.18,
    fontSize: 7.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  sCat.addText('ТӨХ бүлгүүдийн эзлэх жин', {
    x: 6.78,
    y: 1.36,
    w: 2.46,
    h: 0.24,
    fontSize: 10.5,
    bold: true,
    color: COLORS.white,
  });
  const catPalette = [COLORS.copper, COLORS.skySoft, '34D399', 'FBBF24', 'A78BFA'];
  data.categories.forEach((cat, idx) => {
    const share = catTotalOrig > 0 ? (cat.originalCostMnt / catTotalOrig) * 100 : 0;
    const cy = 1.72 + idx * 0.58;
    const barColor = catPalette[idx % catPalette.length];
    sCat.addText(`${cat.tehForm} · ${cat.name}`, {
      x: 6.78,
      y: cy,
      w: 1.95,
      h: 0.2,
      fontSize: 7.5,
      bold: true,
      color: COLORS.white,
    });
    sCat.addText(`${share.toFixed(1)}%`, {
      x: 8.73,
      y: cy,
      w: 0.51,
      h: 0.2,
      fontSize: 7.8,
      bold: true,
      align: 'right',
      color: COLORS.orangeSoft,
    });
    sCat.addShape(pptx.ShapeType.rect, {
      x: 6.78,
      y: cy + 0.22,
      w: 2.46,
      h: 0.08,
      fill: { color: '1E3A5F' },
    });
    sCat.addShape(pptx.ShapeType.rect, {
      x: 6.78,
      y: cy + 0.22,
      w: Math.max(0.06, (2.46 * share) / 100),
      h: 0.08,
      fill: { color: barColor },
    });
    sCat.addText(
      `Анхны: ${formatMntMillions(cat.originalCostMnt)} сая · Үлд: ${formatMntMillions(cat.netBookValueMnt)} сая`,
      { x: 6.78, y: cy + 0.32, w: 2.46, h: 0.18, fontSize: 7, color: COLORS.slate300 }
    );
  });
  sCat.addText('9 төрлийн дансны балансын нийт өртөгтэй бүрэн тулгаж баталгаажуулав.', {
    x: 6.78,
    y: 4.66,
    w: 2.46,
    h: 0.34,
    fontSize: 7.4,
    color: COLORS.slate300,
  });
  if (data.speakerNotes[4]) sCat.addNotes(data.speakerNotes[4]);

  // SLIDE 06: DEPARTMENTS BREAKDOWN (ЦЕХ, ХЭЛТЭС, АЛБААР БҮЛЭГЛЭСЭН 10 НЭГЖ)
  const sDep = pptx.addSlide();
  const groupedDeps = groupDepartmentsByUnitType(data.departments);
  addSlideChrome(
    sDep,
    '06',
    `БҮЛЭГ 3.3 · ${data.departments.length} ЦЕХ, НЭГЖ`,
    'Цех, Хэлтэс, Албаар бүлэглэсэн үр дүн'
  );
  groupedDeps.groups.forEach((grp, idx) => {
    const gx = 0.6 + idx * 3.0;
    sDep.addShape(pptx.ShapeType.rect, {
      x: gx,
      y: 1.04,
      w: 2.8,
      h: 0.78,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    sDep.addText(`${grp.meta.label.toUpperCase()} · ${grp.items.length} НЭГЖ`, {
      x: gx + 0.12,
      y: 1.1,
      w: 1.9,
      h: 0.2,
      fontSize: 8.2,
      bold: true,
      color: grp.meta.accentHex,
    });
    sDep.addText(`${grp.sharePercent.toFixed(1)}%`, {
      x: gx + 2.02,
      y: 1.09,
      w: 0.66,
      h: 0.22,
      fontSize: 10.5,
      bold: true,
      align: 'right',
      color: COLORS.navy,
    });
    sDep.addShape(pptx.ShapeType.rect, {
      x: gx + 0.12,
      y: 1.35,
      w: 2.56,
      h: 0.08,
      fill: { color: COLORS.slate200 },
    });
    sDep.addShape(pptx.ShapeType.rect, {
      x: gx + 0.12,
      y: 1.35,
      w: Math.max(0.06, (2.56 * grp.sharePercent) / 100),
      h: 0.08,
      fill: { color: grp.meta.accentHex },
    });
    sDep.addText(`${formatQty(grp.countedCount)} / ${formatQty(grp.bookCount)} ш`, {
      x: gx + 0.12,
      y: 1.5,
      w: 1.38,
      h: 0.22,
      fontSize: 7.8,
      color: COLORS.slate600,
    });
    sDep.addText(`${formatMntMillions(grp.totalValueMnt)} сая ₮`, {
      x: gx + 1.5,
      y: 1.5,
      w: 1.18,
      h: 0.22,
      fontSize: 8.2,
      bold: true,
      align: 'right',
      color: COLORS.navy,
    });
  });

  const depTableRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Төрөл', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Цех / Хэлтэс / Алба', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Байршил / Чиглэл', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Бүртгэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Тоолсон', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Өртөг (сая ₮)', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Хувь', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Зөрүү', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
    ],
    ...data.departments.map((dep, idx) => {
      const share = groupedDeps.totalValueMnt > 0 ? (dep.totalValueMnt / groupedDeps.totalValueMnt) * 100 : 0;
      const idTheme = getDepartmentIdentity(dep.name);
      const fill = idx % 2 === 1 ? COLORS.slate50 : COLORS.white;
      return [
        { text: dep.unitType || 'Нэгж', options: { bold: true, color: idTheme.accentHex, fill: { color: fill } } },
        { text: dep.name, options: { bold: true, color: COLORS.navy, fill: { color: fill } } },
        { text: dep.location, options: { color: COLORS.slate600, fill: { color: fill } } },
        { text: formatQty(dep.bookCount), options: { align: 'right' as const, fill: { color: fill }, color: COLORS.navy } },
        { text: formatQty(dep.countedCount), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: COLORS.green } },
        { text: formatMntMillions(dep.totalValueMnt), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: COLORS.navy } },
        { text: `${share.toFixed(1)}%`, options: { align: 'right' as const, fill: { color: fill }, color: COLORS.slate600 } },
        { text: String(dep.varianceCount), options: { align: 'right' as const, bold: true, fill: { color: fill }, color: dep.varianceCount > 0 ? COLORS.copperDark : COLORS.slate400 } },
      ];
    }),
    [
      { text: `НИЙТ ХӨРӨНГӨ (${data.departments.length} нэгж):`, options: { colspan: 3, bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: formatQty(groupedDeps.totalBook), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: formatQty(groupedDeps.totalCounted), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: '6EE7B7' } },
      { text: `${formatMntMillions(groupedDeps.totalValueMnt)} сая`, options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.orangeSoft } },
      { text: '100.0%', options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: String(groupedDeps.totalVariance), options: { bold: true, align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.orangeSoft } },
    ],
  ];
  sDep.addTable(depTableRows, {
    x: 0.6,
    y: 1.9,
    w: 8.8,
    fontSize: 7.4,
    border: { pt: 0.5, color: COLORS.slate200 },
    colW: [0.58, 2.38, 2.15, 0.78, 0.78, 1.05, 0.58, 0.5],
    rowH: 0.265,
  });
  if (data.speakerNotes[5]) sDep.addNotes(data.speakerNotes[5]);

  // SLIDE 07: EXECUTION SCHEDULE & 4.1 RECONCILIATION
  const s4 = pptx.addSlide();
  addSlideChrome(s4, '07', 'БҮЛЭГ 4.1 · ДАНСНЫ ТУЛГАЛТ', 'Биет тооллогын гүйцэтгэл ба Тулгалт');
  s4.addText('Биет тооллогын хуваарь ба баримтжуулалт (QR код 100% · Фото баримт 100%)', {
    x: 0.6,
    y: 1.08,
    w: 8.8,
    h: 0.24,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });

  const schedCount = Math.max(1, acc.executionSchedule.length);
  const schedGap = schedCount >= 5 ? 0.12 : 0.16;
  const schedW = (8.8 - schedGap * (schedCount - 1)) / schedCount;
  acc.executionSchedule.forEach((row, idx) => {
    const cx = 0.6 + idx * (schedW + schedGap);
    const matchedSub = findMatchingSubGroup(row, subGroups);
    const shortLeader = matchedSub ? matchedSub.leader.split('(')[0].trim() : '';
    s4.addShape(pptx.ShapeType.rect, {
      x: cx,
      y: 1.36,
      w: schedW,
      h: 1.66,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 1 },
    });
    s4.addText(`${String(idx + 1).padStart(2, '0')}   ·   ${row.period}`, {
      x: cx + 0.1,
      y: 1.42,
      w: schedW - 0.2,
      h: 0.2,
      fontSize: schedCount >= 5 ? 8 : 8.5,
      bold: true,
      color: COLORS.copperDark,
    });
    s4.addText(row.category, {
      x: cx + 0.1,
      y: 1.64,
      w: schedW - 0.2,
      h: 0.56,
      fontSize: schedCount >= 5 ? 8.8 : 9.8,
      bold: true,
      color: COLORS.navy,
    });
    if (matchedSub) {
      s4.addText(`${shortLeader} · ${matchedSub.memberCount} гишүүн`, {
        x: cx + 0.1,
        y: 2.22,
        w: schedW - 0.2,
        h: 0.22,
        fontSize: 7.4,
        color: COLORS.slate600,
      });
    }
    s4.addText(`QR код: ${row.qrRate}%\nЗураг, баримт: ${row.photoRate}%`, {
      x: cx + 0.1,
      y: 2.48,
      w: schedW - 0.2,
      h: 0.46,
      fontSize: schedCount >= 5 ? 8.2 : 8.8,
      bold: true,
      color: COLORS.green,
    });
  });

  // 3-panel reconciliation strip
  const recPanelY = 3.14;
  const recPanelH = 1.62;
  s4.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: recPanelY,
    w: 3.1,
    h: recPanelH,
    fill: { color: COLORS.white },
    line: { color: COLORS.slate200, width: 1 },
  });
  s4.addText(`НББ-ИЙН БҮРТГЭЛИЙН ҮЛДЭГДЭЛ (${rec.accountTypesCount} ДАНС)`, {
    x: 0.78,
    y: recPanelY + 0.1,
    w: 2.74,
    h: 0.2,
    fontSize: 8.2,
    bold: true,
    color: COLORS.slate600,
  });
  s4.addText(`${formatQty(rec.bookQty)}`, {
    x: 0.78,
    y: recPanelY + 0.34,
    w: 2.74,
    h: 0.4,
    fontSize: 20,
    bold: true,
    color: COLORS.navy,
  });
  s4.addText(`тоо хэмжээ\n\nБалансын анхны өртөг:\n${formatExactMnt(rec.bookCostMnt)}`, {
    x: 0.78,
    y: recPanelY + 0.76,
    w: 2.74,
    h: 0.78,
    fontSize: 9,
    bold: true,
    color: COLORS.navy,
  });

  s4.addShape(pptx.ShapeType.rect, {
    x: 3.7,
    y: recPanelY,
    w: 3.1,
    h: recPanelH,
    fill: { color: COLORS.navy },
  });
  s4.addText(`БИЕТ ТООЛЛОГЫН БОДИТ ДҮН · ${recPctByCost.toFixed(2)}%`, {
    x: 3.88,
    y: recPanelY + 0.1,
    w: 2.74,
    h: 0.2,
    fontSize: 8.2,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s4.addText(`${formatQty(rec.countedQty)}`, {
    x: 3.88,
    y: recPanelY + 0.34,
    w: 2.74,
    h: 0.4,
    fontSize: 20,
    bold: true,
    color: COLORS.white,
  });
  s4.addText(`биетээр тоологдсон\n\nТоологдсон анхны өртөг:\n${formatExactMnt(rec.countedCostMnt)}`, {
    x: 3.88,
    y: recPanelY + 0.76,
    w: 2.74,
    h: 0.78,
    fontSize: 9,
    bold: true,
    color: COLORS.orangeSoft,
  });

  s4.addShape(pptx.ShapeType.rect, {
    x: 6.8,
    y: recPanelY,
    w: 2.6,
    h: recPanelH,
    fill: { color: COLORS.orangeLight },
    line: { color: COLORS.copper, width: 1 },
  });
  s4.addText('ТООЛЛОГЫН ЗӨРҮҮ (ТӨ-11 / ТӨ-9)', {
    x: 6.96,
    y: recPanelY + 0.1,
    w: 2.28,
    h: 0.2,
    fontSize: 8.2,
    bold: true,
    color: COLORS.copperDark,
  });
  s4.addText(
    `ТӨ-11 Дутагдал: ${rec.disputedCount} ш\nТӨ-9 Бүртгэлгүй: ${rec.unregisteredCount} ш\n\nЗөрүү анхны:\n${formatExactMnt(rec.disputedOrigCostMnt)}\nҮлдэгдэл өртөг: ${formatExactMnt(rec.disputedNetBookValueMnt)}`,
    {
      x: 6.96,
      y: recPanelY + 0.34,
      w: 2.28,
      h: 1.2,
      fontSize: 8.6,
      bold: true,
      color: COLORS.navy,
    }
  );
  if (rec.reconcileNote) {
    s4.addText(rec.reconcileNote, {
      x: 0.6,
      y: 4.84,
      w: 8.8,
      h: 0.3,
      fontSize: 8.2,
      color: COLORS.slate600,
    });
  }
  if (data.speakerNotes[6]) s4.addNotes(data.speakerNotes[6]);

  // SLIDE 08: DISCREPANCIES DOSSIER (ТӨ-11 & ТӨ-9)
  const s5 = pptx.addSlide();
  addSlideChrome(s5, '08', 'МАЯГТ ТӨ-11, ТӨ-9 · ЗӨРҮҮ', 'Бүртгэл ба Тооллогын зөрүү');
  const disputedItems = data.variances.filter((v) => v.type !== 'Илүүдэл (ТӨ-9)');
  const unregisteredItems = data.variances.filter((v) => v.type === 'Илүүдэл (ТӨ-9)');

  s5.addText(`МАЯГТ ТӨ-11 · Дутагдал (${rec.disputedCount} хөрөнгө)`, {
    x: 0.6,
    y: 1.08,
    w: 3.4,
    h: 0.25,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });
  s5.addText(
    `${formatExactMnt(rec.disputedOrigCostMnt)} (Үлдэгдэл: ${formatExactMnt(rec.disputedNetBookValueMnt)})`,
    {
      x: 3.4,
      y: 1.08,
      w: 2.55,
      h: 0.25,
      fontSize: 9,
      bold: true,
      align: 'right',
      color: COLORS.copperDark,
    }
  );

  disputedItems.slice(0, 2).forEach((item, idx) => {
    const dy = 1.4 + idx * 1.82;
    s5.addShape(pptx.ShapeType.rect, {
      x: 0.6,
      y: dy,
      w: 5.35,
      h: 1.66,
      fill: { color: COLORS.slate50 },
      line: { color: COLORS.slate200, width: 1 },
    });
    s5.addText(`0${idx + 1} · ${item.assetCode} · ${item.department}`, {
      x: 0.78,
      y: dy + 0.1,
      w: 3.4,
      h: 0.2,
      fontSize: 8.5,
      color: COLORS.slate600,
    });
    s5.addText(formatExactMntFromMillions(item.amountMnt), {
      x: 4.18,
      y: dy + 0.1,
      w: 1.6,
      h: 0.24,
      fontSize: 10.5,
      bold: true,
      align: 'right',
      color: COLORS.copperDark,
    });
    s5.addText(item.assetName, {
      x: 0.78,
      y: dy + 0.34,
      w: 5.0,
      h: 0.28,
      fontSize: 12,
      bold: true,
      color: COLORS.navy,
    });
    s5.addText(item.finding, {
      x: 0.78,
      y: dy + 0.68,
      w: 5.0,
      h: 0.88,
      fontSize: 8.5,
      color: COLORS.slate700,
    });
  });

  // Right dark panel for ТӨ-9
  s5.addShape(pptx.ShapeType.rect, {
    x: 6.12,
    y: 1.1,
    w: 3.28,
    h: 3.96,
    fill: { color: COLORS.navy },
  });
  s5.addText(`МАЯГТ ТӨ-9 · ДАНСАНД БҮРТГЭЛГҮЙ ХӨРӨНГӨ\nБүртгэлгүй илүүдэл (${rec.unregisteredCount} ш)`, {
    x: 6.32,
    y: 1.24,
    w: 2.88,
    h: 0.56,
    fontSize: 10.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  const unreg = unregisteredItems[0];
  if (unreg) {
    s5.addText(
      `Улсын дугаар: ${unreg.assetCode}\n${unreg.assetName}\n${unreg.department}`,
      {
        x: 6.32,
        y: 1.94,
        w: 2.88,
        h: 0.85,
        fontSize: 11,
        bold: true,
        color: COLORS.white,
      }
    );
    s5.addText(unreg.finding, {
      x: 6.32,
      y: 2.86,
      w: 2.88,
      h: 1.4,
      fontSize: 8.8,
      color: COLORS.slate200,
    });
  }
  s5.addText('Үндэслэл: 2019.04.02 №2019/11   |   29 хуудас баримт, зураг', {
    x: 6.32,
    y: 4.56,
    w: 2.88,
    h: 0.34,
    fontSize: 8.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  if (data.speakerNotes[7]) s5.addNotes(data.speakerNotes[7]);

  // SLIDE 09: ZERO-NBV STUDY (ТАВ · 5.1)
  const s6 = pptx.addSlide();
  addSlideChrome(s6, '09', 'БҮЛЭГ 5.1 · БҮРЭН ЭЛЭГДСЭН ХӨРӨНГӨ', 'Үлдэх өртөггүй хөрөнгийн судалгаа');

  s6.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.1,
    w: 2.35,
    h: 1.75,
    fill: { color: COLORS.navy },
  });
  s6.addText(`ТОО ХЭМЖЭЭНИЙ ХУВЬ\n${zero.qtySharePct.toFixed(2)}%`, {
    x: 0.74,
    y: 1.24,
    w: 2.07,
    h: 0.56,
    fontSize: 13,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s6.addText(`${formatQty(zero.totalQty)}\nНийт ${formatQty(bs.totalQty)} тоо хэмжээнээс`, {
    x: 0.74,
    y: 1.95,
    w: 2.07,
    h: 0.72,
    fontSize: 12,
    bold: true,
    color: COLORS.white,
  });

  s6.addShape(pptx.ShapeType.rect, {
    x: 3.1,
    y: 1.1,
    w: 2.65,
    h: 1.75,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s6.addText(`АНХНЫ ӨРТГИЙН ХУВЬ\n${zero.costSharePct.toFixed(2)}%`, {
    x: 3.24,
    y: 1.24,
    w: 2.37,
    h: 0.56,
    fontSize: 13,
    bold: true,
    color: COLORS.navy,
  });
  s6.addText(`${formatExactMnt(zero.originalCostMnt)}\nНийт 141.35 тэрбум ₮-өөс`, {
    x: 3.24,
    y: 1.95,
    w: 2.37,
    h: 0.72,
    fontSize: 10.5,
    bold: true,
    color: COLORS.copperDark,
  });

  const activeCountPct = Math.max(0, 100 - zero.qtySharePct);
  const activeCostPct = Math.max(0, 100 - zero.costSharePct);
  s6.addChart(
    pptx.ChartType.bar,
    [
      {
        name: 'Үлдэх өртөггүй (%)',
        labels: ['Тоо хэмжээ (%)', 'Анхны өртөг (%)'],
        values: [zero.qtySharePct, zero.costSharePct],
      },
      {
        name: 'Үлдэгдэл өртөгтэй (%)',
        labels: ['Тоо хэмжээ (%)', 'Анхны өртөг (%)'],
        values: [activeCountPct, activeCostPct],
      },
    ],
    {
      x: 0.6,
      y: 2.95,
      w: 5.15,
      h: 2.1,
      barDir: 'bar',
      barGrouping: 'percentStacked',
      chartColors: [COLORS.copper, COLORS.navy],
      showLegend: true,
      legendPos: 'b',
      showTitle: true,
      title: `Ашиглалтад орсон он (насжилт): ${zero.yearRange}`,
      titleFontSize: 9.5,
      valAxisLabelFontSize: 8,
      catAxisLabelFontSize: 8.5,
    }
  );

  s6.addShape(pptx.ShapeType.rect, {
    x: 5.95,
    y: 1.1,
    w: 3.45,
    h: 3.95,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s6.addText(`Бүрэн элэгдсэн хөрөнгө бүхий ${zero.departmentsCovered.length} цех, нэгж`, {
    x: 6.12,
    y: 1.22,
    w: 3.12,
    h: 0.26,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });
  zero.departmentsCovered.slice(0, 10).forEach((code, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ux = 6.12 + col * 1.6;
    const uy = 1.56 + row * 0.44;
    s6.addShape(pptx.ShapeType.rect, {
      x: ux,
      y: uy,
      w: 1.5,
      h: 0.36,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s6.addText(`${code} (${String(idx + 1).padStart(2, '0')})`, {
      x: ux + 0.1,
      y: uy + 0.06,
      w: 1.3,
      h: 0.24,
      fontSize: 9,
      bold: true,
      color: COLORS.navy,
    });
  });
  s6.addText(
    `Үр дүнд үргэлжлэн ашиглах ${formatQty(zero.continuedUseQty)}, сэргээн засварлах ${formatQty(zero.repairableQty)}, данснаас хасах ${formatInteger(zero.writeOffQty)} ш хөрөнгө тодорхойлов.`,
    {
      x: 6.12,
      y: 3.92,
      w: 3.12,
      h: 0.96,
      fontSize: 8.5,
      color: COLORS.slate700,
    }
  );
  if (data.speakerNotes[8]) s6.addNotes(data.speakerNotes[8]);

  // SLIDE 10: ZERO-NBV CONCLUSIONS — 3 GROUPS & ТӨ-12 (5.2)
  const s7 = pptx.addSlide();
  const pct1 = zero.totalQty > 0 ? (zero.continuedUseQty / zero.totalQty) * 100 : 0;
  const pct2 = zero.totalQty > 0 ? (zero.repairableQty / zero.totalQty) * 100 : 0;
  const pct3 = zero.totalQty > 0 ? (zero.writeOffQty / zero.totalQty) * 100 : 0;
  const pct2025 =
    zero.writeOffCostMnt > 0 ? (zero.writeOff2025CostMnt / zero.writeOffCostMnt) * 100 : 0;
  const pct2026 = Math.max(0, 100 - pct2025);

  addSlideChrome(s7, '10', 'БҮЛЭГ 5.2 · АНГИЛАЛТ БА ТӨ-12', 'Ашиглалтын үнэлгээ ба Актлах нэгтгэл');

  // 3 Outcome Columns
  s7.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.1,
    w: 2.8,
    h: 1.72,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s7.addText(`01 · ҮЙЛДВЭРЛЭЛД ҮРГЭЛЖЛЭН АШИГЛАХ (${pct1.toFixed(2)}%)`, {
    x: 0.74,
    y: 1.2,
    w: 2.52,
    h: 0.22,
    fontSize: 8,
    bold: true,
    color: COLORS.navy,
  });
  s7.addText(`${formatQty(zero.continuedUseQty)}`, {
    x: 0.74,
    y: 1.46,
    w: 2.52,
    h: 0.36,
    fontSize: 19,
    bold: true,
    color: COLORS.navy,
  });
  s7.addText(zero.continuedUseNote, {
    x: 0.74,
    y: 1.9,
    w: 2.52,
    h: 0.82,
    fontSize: 8,
    color: COLORS.slate600,
  });

  s7.addShape(pptx.ShapeType.rect, {
    x: 3.6,
    y: 1.1,
    w: 2.8,
    h: 1.72,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s7.addText(`02 · ЗАСВАРААР СЭРГЭЭН АШИГЛАХ (${pct2.toFixed(2)}%)`, {
    x: 3.74,
    y: 1.2,
    w: 2.52,
    h: 0.22,
    fontSize: 8,
    bold: true,
    color: COLORS.teal,
  });
  s7.addText(`${formatQty(zero.repairableQty)}`, {
    x: 3.74,
    y: 1.46,
    w: 2.52,
    h: 0.36,
    fontSize: 19,
    bold: true,
    color: COLORS.teal,
  });
  s7.addText(zero.repairableNote, {
    x: 3.74,
    y: 1.9,
    w: 2.52,
    h: 0.82,
    fontSize: 8,
    color: COLORS.slate600,
  });

  s7.addShape(pptx.ShapeType.rect, {
    x: 6.6,
    y: 1.1,
    w: 2.8,
    h: 1.72,
    fill: { color: COLORS.navy },
  });
  s7.addText(`03 · ДАНСНААС ХАСАХ САНАЛ ТӨ-12 (${pct3.toFixed(2)}%)`, {
    x: 6.74,
    y: 1.2,
    w: 2.52,
    h: 0.22,
    fontSize: 8,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s7.addText(`${formatInteger(zero.writeOffQty)} ш`, {
    x: 6.74,
    y: 1.46,
    w: 2.52,
    h: 0.36,
    fontSize: 19,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s7.addText(`Анхны өртөг:\n${formatExactMnt(zero.writeOffCostMnt)}`, {
    x: 6.74,
    y: 2.02,
    w: 2.52,
    h: 0.65,
    fontSize: 10,
    bold: true,
    color: COLORS.white,
  });

  // Bottom 5.2.3 Write-off Breakdown Table + Doughnut Chart
  s7.addText('5.2.3 Данснаас хасах (актлах) саналын нэгтгэл — ТӨ-12', {
    x: 0.6,
    y: 2.96,
    w: 5.8,
    h: 0.24,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });
  const woBreakdownRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Он', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white } },
      { text: 'Тоо', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Анхны өртөг (төгрөг)', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
      { text: 'Хувь', options: { bold: true, fill: { color: COLORS.navy }, color: COLORS.white, align: 'right' } },
    ],
    [
      { text: '2025 онд хүргүүлсэн данснаас хасах санал' },
      { text: `${formatInteger(zero.writeOff2025Qty)} ш`, options: { align: 'right' as const, bold: true, color: COLORS.navy } },
      { text: formatExactMnt(zero.writeOff2025CostMnt), options: { align: 'right' as const } },
      { text: `${pct2025.toFixed(1)}%`, options: { align: 'right' as const, bold: true } },
    ],
    [
      { text: '2026 онд нэмж ирүүлсэн данснаас хасах санал' },
      { text: `${formatInteger(zero.writeOff2026Qty)} ш`, options: { align: 'right' as const, bold: true, color: COLORS.copperDark } },
      { text: formatExactMnt(zero.writeOff2026CostMnt), options: { align: 'right' as const } },
      { text: `${pct2026.toFixed(1)}%`, options: { align: 'right' as const, bold: true, color: COLORS.copperDark } },
    ],
    [
      { text: 'НИЙТ ХАВСРАЛТ ТӨ-12', options: { bold: true, fill: { color: COLORS.orangeLight }, color: COLORS.navy } },
      { text: `${formatInteger(zero.writeOffQty)} ш`, options: { align: 'right' as const, bold: true, fill: { color: COLORS.orangeLight }, color: COLORS.navy } },
      { text: formatExactMnt(zero.writeOffCostMnt), options: { align: 'right' as const, bold: true, fill: { color: COLORS.orangeLight }, color: COLORS.copperDark } },
      { text: '100.0%', options: { align: 'right' as const, bold: true, fill: { color: COLORS.orangeLight }, color: COLORS.navy } },
    ],
  ];
  s7.addTable(woBreakdownRows, {
    x: 0.6,
    y: 3.26,
    w: 5.8,
    fontSize: 9,
    border: { pt: 0.5, color: COLORS.slate200 },
    colW: [2.6, 0.85, 1.65, 0.7],
    rowH: 0.42,
  });

  s7.addChart(
    pptx.ChartType.doughnut,
    [
      {
        name: 'ТӨ-12',
        labels: [`2025 (${zero.writeOff2025Qty})`, `2026 (${zero.writeOff2026Qty})`],
        values: [zero.writeOff2025CostMnt, zero.writeOff2026CostMnt],
      },
    ],
    {
      x: 6.6,
      y: 3.04,
      w: 2.8,
      h: 2.0,
      chartColors: [COLORS.navy, COLORS.copper],
      showLegend: true,
      legendPos: 'b',
      showPercent: true,
      dataLabelColor: COLORS.white,
    }
  );
  if (data.speakerNotes[9]) s7.addNotes(data.speakerNotes[9]);

  // SLIDE 11+: WRITE-OFF PROPOSED ASSETS WITH ATTACHED PHOTOS
  const totalWoQty = writeOffs.reduce((s, item) => s + item.quantity, 0);
  const totalWoOrig = writeOffs.reduce((s, item) => s + item.originalCostMnt, 0);
  const totalWoPhotos = writeOffs.filter((item) => getNormalizedAssetPhotos(item).length > 0).length;

  writeOffChunks.forEach((chunk, chunkIdx) => {
    const pageNumStr = String(11 + chunkIdx).padStart(2, '0');
    const sw = pptx.addSlide();
    addSlideChrome(
      sw,
      '11',
      'ХАВСРАЛТ ТӨ-12 · 407 Ш',
      chunkIdx === 0
        ? 'Данснаас хасах хөрөнгө ба Баримтжуулалт'
        : `Данснаас хасах хөрөнгө ба Баримтжуулалт (${chunkIdx + 1})`,
      pageNumStr
    );

    sw.addText(
      `ТӨ-12 нийт: ${formatInteger(zero.writeOffQty)} ш · ${formatExactMnt(zero.writeOffCostMnt)}   |   Бүртгэсэн жагсаалт: ${writeOffs.length} нэр (${formatInteger(totalWoQty)} ш / ${formatExactMntFromMillions(totalWoOrig)})`,
      {
        x: 0.6,
        y: 1.08,
        w: 7.3,
        h: 0.28,
        fontSize: 8.5,
        bold: true,
        color: COLORS.navy,
      }
    );
    sw.addText(`Зураг: ${totalWoPhotos} / ${writeOffs.length}`, {
      x: 7.9,
      y: 1.08,
      w: 1.5,
      h: 0.28,
      fontSize: 8.5,
      bold: true,
      align: 'right',
      color: COLORS.green,
    });
    sw.addShape(pptx.ShapeType.line, {
      x: 0.6,
      y: 1.4,
      w: 8.8,
      h: 0,
      line: { color: COLORS.slate200, width: 0.75 },
    });

    if (chunk.length === 0) {
      sw.addText('Данснаас хасах саналтай хөрөнгийн жагсаалт хоосон байна.', {
        x: 1.0,
        y: 2.8,
        w: 8.0,
        h: 0.5,
        fontSize: 13,
        align: 'center',
        color: COLORS.slate600,
      });
    } else {
      chunk.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cardX = 0.6 + col * 4.55;
        const cardY = 1.55 + row * 1.74;
        const cardW = 4.25;
        const cardH = 1.6;
        const deptTheme = getDepartmentIdentity(item.department);
        const rawPrimaryPhoto = getNormalizedAssetPhotos(item)[0];
        const resolvedPhoto = rawPrimaryPhoto
          ? rawPrimaryPhoto.startsWith('data:')
            ? rawPrimaryPhoto
            : woPhotoMap.get(rawPrimaryPhoto) || null
          : null;

        sw.addShape(pptx.ShapeType.rect, {
          x: cardX,
          y: cardY,
          w: cardW,
          h: cardH,
          fill: { color: COLORS.white },
          line: { color: COLORS.slate200, width: 1 },
        });

        const imgX = cardX + 0.08;
        const imgY = cardY + 0.08;
        const imgW = 1.55;
        const imgH = 1.44;

        if (resolvedPhoto) {
          sw.addImage({
            data: resolvedPhoto,
            x: imgX,
            y: imgY,
            w: imgW,
            h: imgH,
            sizing: { type: 'cover', w: imgW, h: imgH },
          });
        } else {
          sw.addShape(pptx.ShapeType.rect, {
            x: imgX,
            y: imgY,
            w: imgW,
            h: imgH,
            fill: { color: COLORS.slate100 },
          });
          sw.addText('Зураггүй', {
            x: imgX,
            y: imgY + 0.56,
            w: imgW,
            h: 0.3,
            fontSize: 9,
            align: 'center',
            color: COLORS.slate400,
          });
        }

        const textX = cardX + 1.75;
        const textW = cardW - 1.85;
        sw.addText(`${item.inventoryCode} · ${item.commissionedYear} · ${item.quantity} ш`, {
          x: textX,
          y: cardY + 0.1,
          w: textW,
          h: 0.2,
          fontSize: 8,
          bold: true,
          color: deptTheme.accentHex,
        });
        sw.addText(item.name, {
          x: textX,
          y: cardY + 0.32,
          w: textW,
          h: 0.28,
          fontSize: 10,
          bold: true,
          color: COLORS.navy,
        });
        sw.addText(item.department, {
          x: textX,
          y: cardY + 0.6,
          w: textW,
          h: 0.2,
          fontSize: 8,
          color: COLORS.slate600,
        });
        sw.addText(item.reason, {
          x: textX,
          y: cardY + 0.82,
          w: textW,
          h: 0.44,
          fontSize: 8,
          color: COLORS.slate900,
        });
        sw.addText(
          `Анхны: ${formatExactMntFromMillions(item.originalCostMnt)}  |  Үлд: ${formatSmartMntMillions(item.netBookValueMnt)} сая ₮`,
          {
            x: textX,
            y: cardY + 1.3,
            w: textW,
            h: 0.2,
            fontSize: 8,
            bold: true,
            color: COLORS.navy,
          }
        );
      });
    }

    if (chunkIdx === 0 && data.speakerNotes[10]) {
      sw.addNotes(data.speakerNotes[10]);
    }
  });

  // SLIDE 12: RECLASSIFICATION (6.1) & ASSET MERGES (6.2) WITH FULL CODES
  const slide12PageStr = String(11 + writeOffChunks.length).padStart(2, '0');
  const s12 = pptx.addSlide();
  addSlideChrome(
    s12,
    '12',
    'БҮЛЭГ 6.1–6.2 · БҮРТГЭЛИЙН ЗАЛРУУЛГА',
    'Дансны ангилал залруулах ба Нэгтгэх санал',
    slide12PageStr
  );

  // Left: 6.1 Reclassification (Full details + total NBV)
  const reclassTotalNbv = acc.reclassificationProposals.reduce(
    (sum, r) => sum + (r.netBookValueMnt || 0),
    0
  );
  s12.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.06,
    w: 3.65,
    h: 4.02,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 1 },
  });
  s12.addText('6.1 ДАНСНЫ АНГИЛАЛ ЗАЛРУУЛАХ САНАЛ', {
    x: 0.76,
    y: 1.16,
    w: 3.33,
    h: 0.18,
    fontSize: 8,
    bold: true,
    color: COLORS.copperDark,
  });
  s12.addText(`“Барилга” → “Байгууламж” (${acc.reclassificationProposals.length} хөрөнгө)`, {
    x: 0.76,
    y: 1.36,
    w: 3.33,
    h: 0.26,
    fontSize: 10.5,
    bold: true,
    color: COLORS.navy,
  });
  acc.reclassificationProposals.slice(0, 3).forEach((item, idx) => {
    const ry = 1.72 + idx * 0.88;
    s12.addShape(pptx.ShapeType.rect, {
      x: 0.76,
      y: ry,
      w: 3.33,
      h: 0.78,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s12.addText(`0${idx + 1}. ${item.assetName}`, {
      x: 0.86,
      y: ry + 0.08,
      w: 2.1,
      h: 0.22,
      fontSize: 9.2,
      bold: true,
      color: COLORS.navy,
    });
    s12.addText(`${item.fromAccount} → ${item.toAccount}`, {
      x: 2.98,
      y: ry + 0.08,
      w: 1.02,
      h: 0.22,
      fontSize: 7.5,
      bold: true,
      align: 'right',
      color: COLORS.copperDark,
    });
    s12.addText(item.note, {
      x: 0.86,
      y: ry + 0.34,
      w: 3.13,
      h: 0.34,
      fontSize: 8,
      color: COLORS.slate600,
    });
  });
  s12.addShape(pptx.ShapeType.line, {
    x: 0.76,
    y: 4.5,
    w: 3.33,
    h: 0,
    line: { color: COLORS.slate200, width: 0.75 },
  });
  s12.addText('Нийт ангилах үлдэгдэл өртөг:', {
    x: 0.76,
    y: 4.6,
    w: 1.85,
    h: 0.28,
    fontSize: 8,
    color: COLORS.slate600,
  });
  s12.addText(formatExactMnt(reclassTotalNbv), {
    x: 2.6,
    y: 4.58,
    w: 1.49,
    h: 0.3,
    fontSize: 9.5,
    bold: true,
    align: 'right',
    color: COLORS.navy,
  });

  // Right: 6.2 Building & Foundation Merges (Full codes & metadata)
  const totalMergeOrig = merges.reduce((sum, m) => sum + m.originalCostMnt, 0);
  const totalMergeDep = merges.reduce((sum, m) => sum + m.accumulatedDepMnt, 0);
  const totalMergeNbv = merges.reduce((sum, m) => sum + m.netBookValueMnt, 0);

  s12.addShape(pptx.ShapeType.rect, {
    x: 4.42,
    y: 1.06,
    w: 4.98,
    h: 4.02,
    fill: { color: COLORS.navy },
  });
  s12.addText('6.2 ҮНДСЭН ХӨРӨНГӨД НЭГТГЭН БҮРТГЭХ САНАЛ', {
    x: 4.6,
    y: 1.16,
    w: 4.62,
    h: 0.18,
    fontSize: 8,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s12.addText(`Өргөтгөл ба барилгын суурь (${merges.length} хөрөнгө · Бие даасан бус бүтээц)`, {
    x: 4.6,
    y: 1.36,
    w: 4.62,
    h: 0.24,
    fontSize: 10.2,
    bold: true,
    color: COLORS.white,
  });

  const mergeRows: PptxGenJS.TableRow[] = [
    [
      { text: 'Нэгтгэх хөрөнгө · Код ба Тайлбар', options: { bold: true, fill: { color: COLORS.darkNavy }, color: COLORS.orangeSoft } },
      { text: 'Анхны өртөг', options: { bold: true, align: 'right' as const, fill: { color: COLORS.darkNavy }, color: COLORS.white } },
      { text: 'Элэгдэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.darkNavy }, color: COLORS.slate300 } },
      { text: 'Үлдэгдэл', options: { bold: true, align: 'right' as const, fill: { color: COLORS.darkNavy }, color: COLORS.orangeSoft } },
    ],
    ...merges.slice(0, 3).map((item, idx) => {
      const metaTags = [
        item.location,
        item.accountCategory,
        item.areaSqm ? `${item.areaSqm} м²` : null,
        item.assetNumber ? `Дугаар: ${item.assetNumber}` : null,
        item.oldRegCode ? `Хуучин: ${item.oldRegCode}` : null,
        item.newRegCode ? `Шинэ: ${item.newRegCode}` : null,
        `Аш.орсон: ${item.commissionedDate}`,
      ]
        .filter(Boolean)
        .join(' · ');
      return [
        {
          text: `0${idx + 1}. ${item.assetName}\n→ ${item.targetAsset}\n${metaTags}\n${item.note}`,
          options: { fill: { color: COLORS.navy }, color: COLORS.white, fontSize: 6.7 },
        },
        {
          text: formatExactMnt(item.originalCostMnt, false),
          options: { align: 'right' as const, bold: true, fill: { color: COLORS.navy }, color: COLORS.white, fontSize: 7.4 },
        },
        {
          text: formatExactMnt(item.accumulatedDepMnt, false),
          options: { align: 'right' as const, fill: { color: COLORS.navy }, color: COLORS.slate300, fontSize: 7.2 },
        },
        {
          text: formatExactMnt(item.netBookValueMnt, false),
          options: { align: 'right' as const, bold: true, fill: { color: COLORS.navy }, color: COLORS.orangeSoft, fontSize: 7.4 },
        },
      ];
    }),
    [
      {
        text: 'НИЙТ ДҮН:',
        options: { bold: true, fill: { color: COLORS.darkNavy }, color: COLORS.white, fontSize: 8 },
      },
      {
        text: formatExactMnt(totalMergeOrig, false),
        options: { align: 'right' as const, bold: true, fill: { color: COLORS.darkNavy }, color: COLORS.white, fontSize: 7.8 },
      },
      {
        text: formatExactMnt(totalMergeDep, false),
        options: { align: 'right' as const, bold: true, fill: { color: COLORS.darkNavy }, color: COLORS.slate200, fontSize: 7.8 },
      },
      {
        text: formatExactMnt(totalMergeNbv, false),
        options: { align: 'right' as const, bold: true, fill: { color: COLORS.darkNavy }, color: COLORS.orangeSoft, fontSize: 7.8 },
      },
    ],
  ];
  s12.addTable(mergeRows, {
    x: 4.58,
    y: 1.68,
    w: 4.66,
    fontSize: 7.2,
    border: { pt: 0.5, color: COLORS.slate700 },
    colW: [2.26, 0.8, 0.8, 0.8],
    rowH: [0.3, 0.86, 0.86, 0.94, 0.34],
  });
  if (data.speakerNotes[11]) s12.addNotes(data.speakerNotes[11]);

  // SLIDE 13: SECTION 6.3 CONCLUSIONS (I, II, III) & 4 DETAILED ACTION CARDS
  const slide13PageStr = String(12 + writeOffChunks.length).padStart(2, '0');
  const s13 = pptx.addSlide();
  addSlideChrome(
    s13,
    '13',
    'БҮЛЭГ 6.3 · I–III САНАЛ БА ДАРААГИЙН АЛХАМ',
    'Бүртгэлийн дүгнэлт, Санал (6.3) ба Хэрэгжүүлэх арга хэмжээ',
    slide13PageStr
  );

  // Top 6.3 (I, II, III)
  s13.addShape(pptx.ShapeType.rect, {
    x: 0.6,
    y: 1.06,
    w: 2.15,
    h: 1.48,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 0.75 },
  });
  s13.addText('6.3 (НЭГ) · ДАНСНЫ АНГИЛАЛ', {
    x: 0.72,
    y: 1.13,
    w: 1.91,
    h: 0.18,
    fontSize: 7.5,
    bold: true,
    color: COLORS.copperDark,
  });
  s13.addText(`${acc.reclassificationProposals.length} хөрөнгө шилжүүлэх`, {
    x: 0.72,
    y: 1.32,
    w: 1.91,
    h: 0.24,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });
  s13.addText(
    'Вагон пүүний барилга, Пүүний байшин/зам, Гадна цэвэрлэх санг “Байгууламж” дансанд ангилах.',
    { x: 0.72, y: 1.58, w: 1.91, h: 0.64, fontSize: 7.6, color: COLORS.slate600 }
  );
  s13.addText('61,296,256.20 ₮ NBV', {
    x: 0.72,
    y: 2.28,
    w: 1.91,
    h: 0.2,
    fontSize: 8,
    bold: true,
    color: COLORS.navy,
  });

  s13.addShape(pptx.ShapeType.rect, {
    x: 2.88,
    y: 1.06,
    w: 2.15,
    h: 1.48,
    fill: { color: COLORS.slate50 },
    line: { color: COLORS.slate200, width: 0.75 },
  });
  s13.addText('6.3 (ХОЁР) · ХӨРӨНГӨ НЭГТГЭХ', {
    x: 3.0,
    y: 1.13,
    w: 1.91,
    h: 0.18,
    fontSize: 7.5,
    bold: true,
    color: COLORS.copperDark,
  });
  s13.addText(`${merges.length} өргөтгөл, суурь`, {
    x: 3.0,
    y: 1.32,
    w: 1.91,
    h: 0.24,
    fontSize: 10,
    bold: true,
    color: COLORS.navy,
  });
  s13.addText(
    'ЦҮЦ 144 м² өргөтгөл, Гардерийн суурь, KZO-50 станцын суурийг үндсэн барилгад нэгтгэх.',
    { x: 3.0, y: 1.58, w: 1.91, h: 0.64, fontSize: 7.6, color: COLORS.slate600 }
  );
  s13.addText('50,201,721.95 ₮ NBV', {
    x: 3.0,
    y: 2.28,
    w: 1.91,
    h: 0.2,
    fontSize: 8,
    bold: true,
    color: COLORS.navy,
  });

  s13.addShape(pptx.ShapeType.rect, {
    x: 5.16,
    y: 1.06,
    w: 4.24,
    h: 1.48,
    fill: { color: COLORS.navy },
  });
  s13.addShape(pptx.ShapeType.rect, {
    x: 5.16,
    y: 1.06,
    w: 0.05,
    h: 1.48,
    fill: { color: COLORS.copper },
  });
  s13.addText(splitStudy.title, {
    x: 5.32,
    y: 1.14,
    w: 3.96,
    h: 0.24,
    fontSize: 8.2,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s13.addText(splitStudy.summary, {
    x: 5.32,
    y: 1.4,
    w: 3.96,
    h: 0.82,
    fontSize: 8.2,
    color: COLORS.slate200,
  });
  s13.addText(
    'Үндэслэл: Техникийн паспорт · Зураг төсөл · Ашиглалтын заавар · Гэрээ ба үнэлгээ',
    {
      x: 5.32,
      y: 2.28,
      w: 3.96,
      h: 0.2,
      fontSize: 7.5,
      color: COLORS.orangeSoft,
    }
  );

  // Bottom 2x2 Detailed Action Cards
  s13.addText('Тооллогын мөрөөр хэрэгжүүлэх 4 үндсэн арга хэмжээ (Хариуцах эзэн ба Хугацаа)', {
    x: 0.6,
    y: 2.66,
    w: 8.8,
    h: 0.22,
    fontSize: 9.5,
    bold: true,
    color: COLORS.navy,
  });
  data.actions.slice(0, 4).forEach((act, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const ax = 0.6 + col * 4.48;
    const ay = 2.94 + row * 1.09;
    s13.addShape(pptx.ShapeType.rect, {
      x: ax,
      y: ay,
      w: 4.32,
      h: 1.0,
      fill: { color: COLORS.white },
      line: { color: COLORS.slate200, width: 0.75 },
    });
    s13.addText(`0${idx + 1}  ${act.title}`, {
      x: ax + 0.12,
      y: ay + 0.06,
      w: 4.08,
      h: 0.22,
      fontSize: 8.5,
      bold: true,
      color: COLORS.navy,
    });
    s13.addText(act.detail, {
      x: ax + 0.12,
      y: ay + 0.3,
      w: 4.08,
      h: 0.44,
      fontSize: 7.6,
      color: COLORS.slate600,
    });
    s13.addText(act.responsible, {
      x: ax + 0.12,
      y: ay + 0.76,
      w: 3.0,
      h: 0.18,
      fontSize: 7.4,
      bold: true,
      color: COLORS.navy,
    });
    s13.addText(act.deadline, {
      x: ax + 3.15,
      y: ay + 0.76,
      w: 1.05,
      h: 0.18,
      fontSize: 7.4,
      bold: true,
      align: 'right',
      color: COLORS.copperDark,
    });
  });
  if (data.speakerNotes[12]) s13.addNotes(data.speakerNotes[12]);

  // SLIDE 14: ASYMMETRIC EXECUTIVE CLOSING
  const s10 = pptx.addSlide();
  s10.background = { color: COLORS.darkNavy };
  if (billetsImg) {
    s10.addImage({
      data: billetsImg,
      x: 6.4,
      y: 0,
      w: 3.6,
      h: 4.58,
      sizing: { type: 'cover', w: 3.6, h: 4.58 },
    });
    s10.addShape(pptx.ShapeType.rect, {
      x: 6.4,
      y: 0,
      w: 3.6,
      h: 4.58,
      fill: { color: '050F1E', transparency: 40 },
    });
  }
  s10.addShape(pptx.ShapeType.rect, {
    x: 6.38,
    y: 0,
    w: 0.04,
    h: 4.58,
    fill: { color: COLORS.copper },
  });
  if (logoImg) {
    s10.addImage({
      data: logoImg,
      x: 0.6,
      y: 0.38,
      w: 1.75,
      h: 0.4,
      sizing: { type: 'contain', w: 1.75, h: 0.4 },
    });
  }
  s10.addText(`${data.meta.orderNumber} тоот тушаал · ${totalSlidesStr} / ${totalSlidesStr}`, {
    x: 2.5,
    y: 0.45,
    w: 3.6,
    h: 0.26,
    fontSize: 9.5,
    color: COLORS.orangeSoft,
  });
  s10.addText('НББ БА ТООЛЛОГЫН НЭГДСЭН ДҮГНЭЛТ', {
    x: 0.6,
    y: 1.18,
    w: 5.5,
    h: 0.24,
    fontSize: 9.5,
    bold: true,
    color: COLORS.orangeSoft,
  });
  s10.addText('Анхаарал хандуулсанд баярлалаа', {
    x: 0.6,
    y: 1.46,
    w: 5.5,
    h: 0.65,
    fontSize: 27,
    bold: true,
    color: COLORS.white,
  });
  s10.addText(data.meta.closingConclusion, {
    x: 0.6,
    y: 2.2,
    w: 5.5,
    h: 1.18,
    fontSize: 10.5,
    color: COLORS.slate200,
  });

  s10.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 3.48,
    w: 5.4,
    h: 0,
    line: { color: COLORS.slate600, width: 0.75 },
  });

  const closingKpis = [
    { label: 'Данс-тооллого', val: `${recPctByCost.toFixed(2)}%` },
    { label: 'QR & Баримт', val: '100%' },
    { label: 'ТӨ-11/9 зөрүү', val: `${rec.disputedCount} + ${rec.unregisteredCount} ш` },
    { label: 'Хасах (ТӨ-12)', val: `${formatInteger(zero.writeOffQty)} ш` },
  ];
  closingKpis.forEach((ck, i) => {
    const x = 0.6 + i * 1.38;
    s10.addText(ck.label, {
      x,
      y: 3.6,
      w: 1.3,
      h: 0.2,
      fontSize: 8,
      color: COLORS.slate400,
    });
    s10.addText(ck.val, {
      x,
      y: 3.84,
      w: 1.3,
      h: 0.34,
      fontSize: 13.5,
      bold: true,
      color: COLORS.orangeSoft,
    });
  });

  s10.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 4.58,
    w: 10,
    h: 1.045,
    fill: { color: '050F1E' },
  });
  s10.addText('ТАЙЛАН БОЛОВСРУУЛСАН\nС.Халиун\nТооллогын нарийн бичиг', {
    x: 0.6,
    y: 4.7,
    w: 2.8,
    h: 0.82,
    fontSize: 9.5,
    color: COLORS.white,
  });
  s10.addText(
    'ХЯНАСАН\nГ.Мөнгөнцоож\nТооллогын комиссын ахлах, Гангийн үйлдвэрийн дарга',
    {
      x: 3.5,
      y: 4.7,
      w: 3.3,
      h: 0.82,
      fontSize: 9.5,
      color: COLORS.white,
    }
  );
  s10.addText(
    `ТАЙЛАНГИЙН ОГНОО\n${data.meta.presentedDate}\n${data.meta.companyName} · ${data.meta.website}`,
    {
      x: 6.9,
      y: 4.7,
      w: 2.5,
      h: 0.82,
      fontSize: 9.5,
      align: 'right',
      color: COLORS.orangeSoft,
    }
  );
  if (data.speakerNotes[13]) s10.addNotes(data.speakerNotes[13]);

  const safeYear = data.meta.fiscalYear.replace(/[^0-9a-zA-Z_-]/g, '') || '2026';
  await writeAnimatedPptxFile(
    pptx,
    `DMP_Gangiin_Uildver_Undsen_Hurungiin_Toollogo_${safeYear}.pptx`
  );
}
