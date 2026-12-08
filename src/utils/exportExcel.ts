import JSZip from 'jszip';
import { getMasterAssetCategory } from '../data/masterAssets2026';
import {
  AssetAcceptanceActItem,
  MasterAssetItem,
  WriteOffAssetItem,
} from '../types/inventory';

type ExcelCellValue = string | number | null | undefined;

interface ExcelSheetSpec {
  name: string;
  headers: string[];
  rows: ExcelCellValue[][];
  colWidths?: number[];
}

function sanitizeXmlText(raw: string): string {
  // Remove invalid XML 1.0 control characters and escape XML entities
  return raw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(indexZeroBased: number): string {
  let n = indexZeroBased + 1;
  let col = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function sanitizeSheetName(name: string, index: number): string {
  const cleaned = name
    .replace(/[\\/*?:[\]]/g, ' ')
    .trim()
    .slice(0, 31);
  return cleaned || `Sheet${index + 1}`;
}

function buildWorksheetXml(sheet: ExcelSheetSpec): string {
  const colCount = sheet.headers.length;
  const colsXml = Array.from({ length: colCount }, (_, idx) => {
    const width = sheet.colWidths?.[idx] ?? 18;
    return `<col min="${idx + 1}" max="${idx + 1}" width="${width}" customWidth="1"/>`;
  }).join('');

  const buildRowXml = (
    rowValues: ExcelCellValue[],
    rowIdxOneBased: number,
    isHeader: boolean
  ): string => {
    const cells = rowValues
      .map((val, colIdx) => {
        const ref = `${colIndexToLetter(colIdx)}${rowIdxOneBased}`;
        if (isHeader) {
          const text = sanitizeXmlText(String(val ?? ''));
          return `<c r="${ref}" t="inlineStr" s="1"><is><t xml:space="preserve">${text}</t></is></c>`;
        }
        if (typeof val === 'number' && Number.isFinite(val)) {
          const styleIdx = Number.isInteger(val) ? '3' : '4';
          return `<c r="${ref}" s="${styleIdx}"><v>${val}</v></c>`;
        }
        const text = sanitizeXmlText(String(val ?? ''));
        return `<c r="${ref}" t="inlineStr" s="2"><is><t xml:space="preserve">${text}</t></is></c>`;
      })
      .join('');
    const ht = isHeader ? ' ht="24" customHeight="1"' : ' ht="19" customHeight="1"';
    return `<row r="${rowIdxOneBased}"${ht}>${cells}</row>`;
  };

  const allRowsXml = [
    buildRowXml(sheet.headers, 1, true),
    ...sheet.rows.map((r, i) => buildRowXml(r, i + 2, false)),
  ].join('');

  const lastCol = colIndexToLetter(Math.max(0, colCount - 1));
  const lastRow = sheet.rows.length + 1;

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    `<dimension ref="A1:${lastCol}${lastRow}"/>`,
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
    '<sheetFormatPr defaultRowHeight="19"/>',
    `<cols>${colsXml}</cols>`,
    `<sheetData>${allRowsXml}</sheetData>`,
    `<autoFilter ref="A1:${lastCol}${lastRow}"/>`,
    '</worksheet>',
  ].join('');
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="#,##0.00"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Arial"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0B2240"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

async function buildXlsxBlob(sheets: ExcelSheetSpec[]): Promise<Blob> {
  const zip = new JSZip();

  const normalizedSheets = sheets.map((s, idx) => ({
    ...s,
    safeName: sanitizeSheetName(s.name, idx),
  }));

  const overrideEntries = normalizedSheets
    .map(
      (_s, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${overrideEntries}
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  const sheetNodes = normalizedSheets
    .map(
      (s, idx) =>
        `<sheet name="${sanitizeXmlText(s.safeName)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`
    )
    .join('');

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetNodes}</sheets>
</workbook>`
  );

  const sheetRels = normalizedSheets
    .map(
      (_s, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    )
    .join('');

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheetRels}
  <Relationship Id="rId${normalizedSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file('xl/styles.xml', STYLES_XML);

  normalizedSheets.forEach((s, idx) => {
    zip.file(`xl/worksheets/sheet${idx + 1}.xml`, buildWorksheetXml(s));
  });

  return zip.generateAsync({
    type: 'blob',
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportReceivingActsExcel(
  acts: AssetAcceptanceActItem[],
  fileName = 'DMP_Huleen_Avah_Akt_2026.xlsx'
): Promise<void> {
  const summaryRows: ExcelCellValue[][] = acts.map((act, idx) => [
    idx + 1,
    `№${act.actNo}`,
    act.actDate,
    act.fiscalYear,
    act.kind,
    act.supplierName,
    act.contractNo || '—',
    act.department,
    act.receiveLocation,
    Number(act.declaredTotalMnt) || 0,
    act.vatNote || '',
    act.items.length,
    act.status,
  ]);

  const itemRows: ExcelCellValue[][] = [];
  acts.forEach((act) => {
    act.items.forEach((it) => {
      itemRows.push([
        `№${act.actNo}`,
        it.name,
        it.code || '',
        it.unit,
        Number(it.quantity) || 0,
        Number(it.unitPriceMnt) || 0,
        Number(it.totalPriceMnt) || 0,
        Number(it.receivedQuantity ?? it.quantity) || 0,
        Number(it.varianceQuantity ?? 0) || 0,
        Number(it.defectQuantity ?? 0) || 0,
        act.department,
        act.supplierName,
      ]);
    });
  });

  const blob = await buildXlsxBlob([
    {
      name: 'Хүлээн авсан актууд',
      headers: [
        '№',
        'АКТ №',
        'Актын огноо',
        'Он',
        'Төрөл',
        'Нийлүүлэгч байгууллага',
        'Гэрээ №',
        'Захиалагч нэгж',
        'Хүлээн авсан цэг',
        'Нийт дүн (₮)',
        'НӨАТ тайлбар',
        'Мөрийн тоо',
        'Төлөв',
      ],
      rows: summaryRows,
      colWidths: [6, 12, 26, 8, 22, 28, 22, 28, 24, 18, 20, 12, 22],
    },
    {
      name: 'Бараа хөрөнгийн мөр',
      headers: [
        'АКТ №',
        'Хөрөнгө / Тоног төхөөрөмжийн нэр',
        'Код (БМ-1)',
        'Нэгж',
        'Тоо хэмжээ',
        'Нэгж үнэ (₮)',
        'Нийт дүн (₮)',
        'Хүлээн авсан тоо',
        'Илүү/Дутуу',
        'Гологдол',
        'Захиалагч нэгж',
        'Нийлүүлэгч',
      ],
      rows: itemRows,
      colWidths: [12, 36, 16, 10, 13, 18, 18, 16, 12, 12, 26, 26],
    },
  ]);

  triggerBlobDownload(blob, fileName);
}

export async function exportMasterAssetsExcel(
  assets: MasterAssetItem[],
  writeOffMatchByAssetId?: Map<string, WriteOffAssetItem>,
  fileName = 'DMP_Buh_Horongo_2026_10_31.xlsx'
): Promise<void> {
  const rows: ExcelCellValue[][] = assets.map((a) => {
    const woMatch = writeOffMatchByAssetId?.get(a.id);
    const cleanNote =
      a.note && !a.note.toLowerCase().includes('актлах') ? a.note : '';
    const statusText = woMatch
      ? `Актлах саналтай (№${woMatch.docNumber})`
      : cleanNote;

    return [
      a.rowNo,
      getMasterAssetCategory(a),
      a.locationRaw,
      a.departmentName,
      a.accountCode,
      a.assetId,
      a.assetCode,
      a.stateFinCode,
      a.name,
      a.commissionedDate,
      a.custodian,
      a.unit,
      a.bookQty,
      a.countedQty,
      a.originalCostMnt,
      a.accumulatedDepMnt,
      a.netBookValueMnt,
      statusText,
    ];
  });

  const blob = await buildXlsxBlob([
    {
      name: 'Бүх хөрөнгө',
      headers: [
        '№',
        'Категори',
        'Байршил',
        'Нэгж',
        'Данс',
        'Хөрөнгө ID',
        'Хөрөнгө код',
        'Санхүүгийн шинэ код',
        'Хөрөнгийн нэр',
        'Аш.ор огноо',
        'Эд хариуцагч',
        'Хэмжих нэгж',
        'Баазад байгаа тоо',
        'Тооллого тоо',
        'Анхны өртөг (₮)',
        'Хуримтлагдсан элэгдэл (₮)',
        'Одоогийн өртөг (₮)',
        'Тэмдэглэл',
      ],
      rows,
      colWidths: [7, 24, 24, 26, 22, 16, 16, 18, 38, 14, 20, 12, 14, 14, 18, 20, 18, 26],
    },
  ]);

  triggerBlobDownload(blob, fileName);
}
