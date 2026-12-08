import { InventoryReportData } from '../types/inventory';
import { ActivityActionType, ActivityModule } from '../types/access';
import { getNormalizedAssetPhotos } from './imageUtils';

export interface DataChangeEventSpec {
  module: ActivityModule;
  action: ActivityActionType;
  summary: string;
  details?: string;
}

function summarizeChangedFields(pairs: string[]): string {
  return pairs.slice(0, 4).join(' · ').slice(0, 300);
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areShallowRecordsEqual<T extends object>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  const aObj = a as Record<string, unknown>;
  const bObj = b as Record<string, unknown>;
  const keysA = Object.keys(aObj);
  const keysB = Object.keys(bObj);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(bObj, key)) return false;
    const valA = aObj[key];
    const valB = bObj[key];
    if (Object.is(valA, valB)) continue;
    if (
      Array.isArray(valA) &&
      Array.isArray(valB) &&
      valA.length === valB.length &&
      valA.every((item, idx) => Object.is(item, valB[idx]))
    ) {
      continue;
    }
    return false;
  }
  return true;
}

function areRecordArraysShallowEqual<T extends object>(a: T[], b: T[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!areShallowRecordsEqual(a[i], b[i])) return false;
  }
  return true;
}

export function describeInventoryDataDiff(
  prev: InventoryReportData,
  next: InventoryReportData
): DataChangeEventSpec[] {
  const events: DataChangeEventSpec[] = [];

  // 1. Transfers (Үндсэн хөрөнгө шилжүүлэг)
  if (prev.transfers !== next.transfers) {
    const prevMap = new Map(prev.transfers.map((t) => [t.id, t]));
    const nextMap = new Map(next.transfers.map((t) => [t.id, t]));

    for (const item of next.transfers) {
      if (!prevMap.has(item.id)) {
        events.push({
          module: 'Шилжүүлэг',
          action: 'create',
          summary: `Шилжүүлгийн бүртгэл нэмсэн: ${item.assetName || 'Шинэ хөрөнгө'}`,
          details: `Баримт №${item.transferDocNo || '—'} · ${item.fromDepartment || '—'} → ${item.toDepartment || '—'} · ${item.status}`,
        });
      }
    }

    for (const item of prev.transfers) {
      if (!nextMap.has(item.id)) {
        events.push({
          module: 'Шилжүүлэг',
          action: 'delete',
          summary: `Шилжүүлгийн бүртгэл устгасан: ${item.assetName || 'Баримт'}`,
          details: `Баримт №${item.transferDocNo || '—'} · Код: ${item.assetCode || '—'}`,
        });
      }
    }

    for (const item of next.transfers) {
      const old = prevMap.get(item.id);
      if (!old || old === item) continue;
      const changes: string[] = [];
      if (old.status !== item.status) {
        changes.push(`Төлөв: ${old.status} → ${item.status}`);
      }
      if (old.assetName !== item.assetName) {
        changes.push(`Нэр: ${item.assetName}`);
      }
      if (
        old.fromDepartment !== item.fromDepartment ||
        old.toDepartment !== item.toDepartment
      ) {
        changes.push(
          `Чиглэл: ${item.fromDepartment || '—'} → ${item.toDepartment || '—'}`
        );
      }
      if (
        old.originalCostMnt !== item.originalCostMnt ||
        old.netBookValueMnt !== item.netBookValueMnt
      ) {
        changes.push(
          `Үнэ: ${old.originalCostMnt} → ${item.originalCostMnt} сая ₮`
        );
      }
      if (old.transferDocNo !== item.transferDocNo) {
        changes.push(`Дугаар: №${item.transferDocNo}`);
      }
      if (old.reason !== item.reason) {
        changes.push('Үндэслэл шинэчилсэн');
      }
      if (!areStringArraysEqual(getNormalizedAssetPhotos(old), getNormalizedAssetPhotos(item))) {
        changes.push('Фото зураг шинэчилсэн');
      }
      if (changes.length > 0 || !areShallowRecordsEqual(old, item)) {
        events.push({
          module: 'Шилжүүлэг',
          action: 'update',
          summary: `Шилжүүлгийн баримт өөрчилсөн: №${item.transferDocNo || '—'} (${item.assetName || 'Хөрөнгө'})`,
          details:
            changes.length > 0
              ? summarizeChangedFields(changes)
              : 'Маягтын дэлгэрэнгүй мэдээлэл шинэчилсэн',
        });
      }
    }
  }

  // 2. Write-off Proposals (Үндсэн хөрөнгө актлах санал)
  if (prev.writeOffAssets !== next.writeOffAssets) {
    const prevMap = new Map(prev.writeOffAssets.map((w) => [w.id, w]));
    const nextMap = new Map(next.writeOffAssets.map((w) => [w.id, w]));

    for (const item of next.writeOffAssets) {
      if (!prevMap.has(item.id)) {
        events.push({
          module: 'Актлах санал',
          action: 'create',
          summary: `Актлах хөрөнгө нэмсэн: ${item.name || 'Шинэ хөрөнгө'}`,
          details: `Код: ${item.inventoryCode || '—'} · Нэгж: ${item.department || '—'} · Үлдэх: ${item.netBookValueMnt} сая ₮`,
        });
      }
    }

    for (const item of prev.writeOffAssets) {
      if (!nextMap.has(item.id)) {
        events.push({
          module: 'Актлах санал',
          action: 'delete',
          summary: `Актлах жагсаалтаас хассан: ${item.name || 'Хөрөнгө'}`,
          details: `Код: ${item.inventoryCode || '—'} · Нэгж: ${item.department || '—'}`,
        });
      }
    }

    for (const item of next.writeOffAssets) {
      const old = prevMap.get(item.id);
      if (!old || old === item) continue;
      const changes: string[] = [];
      if (old.name !== item.name) changes.push(`Нэр: ${item.name}`);
      if (old.department !== item.department)
        changes.push(`Нэгж: ${old.department} → ${item.department}`);
      if (old.disposalMethod !== item.disposalMethod)
        changes.push(`Санал: ${item.disposalMethod}`);
      if (
        old.originalCostMnt !== item.originalCostMnt ||
        old.netBookValueMnt !== item.netBookValueMnt
      ) {
        changes.push(
          `Дүн: ${old.originalCostMnt} → ${item.originalCostMnt} сая ₮`
        );
      }
      if (old.reason !== item.reason || old.technicalStatus !== item.technicalStatus) {
        changes.push('Шалтгаан / техникийн байдал зассан');
      }
      if (!areStringArraysEqual(getNormalizedAssetPhotos(old), getNormalizedAssetPhotos(item))) {
        changes.push('Фото зураг шинэчилсэн');
      }
      if (changes.length > 0 || !areShallowRecordsEqual(old, item)) {
        events.push({
          module: 'Актлах санал',
          action: 'update',
          summary: `Актлах санал өөрчилсөн: ${item.name || item.inventoryCode || 'Хөрөнгө'}`,
          details:
            changes.length > 0
              ? summarizeChangedFields(changes)
              : 'Актын талбарууд шинэчилсэн',
        });
      }
    }
  }

  // 3. Variances (Зөрүү)
  if (prev.variances !== next.variances) {
    const prevMap = new Map(prev.variances.map((v) => [v.id, v]));
    const nextMap = new Map(next.variances.map((v) => [v.id, v]));

    for (const item of next.variances) {
      if (!prevMap.has(item.id)) {
        events.push({
          module: 'Тооллого',
          action: 'create',
          summary: `Тооллогын зөрүү нэмсэн: ${item.assetName || 'Зөрүү'}`,
          details: `${item.type} · ${item.department || '—'} · ${item.quantity} ш`,
        });
      }
    }
    for (const item of prev.variances) {
      if (!nextMap.has(item.id)) {
        events.push({
          module: 'Тооллого',
          action: 'delete',
          summary: `Тооллогын зөрүү устгасан: ${item.assetName || 'Зөрүү'}`,
          details: `${item.type} · Код: ${item.assetCode || '—'}`,
        });
      }
    }
    for (const item of next.variances) {
      const old = prevMap.get(item.id);
      if (!old || old === item) continue;
      if (!areShallowRecordsEqual(old, item)) {
        events.push({
          module: 'Тооллого',
          action: 'update',
          summary: `Зөрүүний бүртгэл зассан: ${item.assetName || item.assetCode || 'Хөрөнгө'}`,
          details: `${item.type} · ${item.department} · Тоо: ${item.quantity}, Дүн: ${item.amountMnt} сая ₮`,
        });
      }
    }
  }

  // 4. Departments (Цех / Хэлтэс / Алба)
  if (prev.departments !== next.departments) {
    const prevMap = new Map(prev.departments.map((d) => [d.id, d]));
    const nextMap = new Map(next.departments.map((d) => [d.id, d]));

    for (const dep of next.departments) {
      if (!prevMap.has(dep.id)) {
        events.push({
          module: 'Тооллого',
          action: 'create',
          summary: `Шинэ нэгж нэмсэн: ${dep.name}`,
          details: `${dep.unitType || 'Цех'} · Бүртгэл: ${dep.bookCount} ш`,
        });
      } else {
        const old = prevMap.get(dep.id)!;
        if (old === dep) continue;
        const changes: string[] = [];
        if (old.unitType !== dep.unitType)
          changes.push(`Ангилал: ${old.unitType || '—'} → ${dep.unitType}`);
        if (old.bookCount !== dep.bookCount)
          changes.push(`Данс: ${old.bookCount} → ${dep.bookCount} ш`);
        if (old.countedCount !== dep.countedCount)
          changes.push(`Тоологдсон: ${old.countedCount} → ${dep.countedCount} ш`);
        if (old.totalValueMnt !== dep.totalValueMnt)
          changes.push(`Дүн: ${old.totalValueMnt} → ${dep.totalValueMnt} сая ₮`);
        if (changes.length > 0 || !areShallowRecordsEqual(old, dep)) {
          events.push({
            module: 'Тооллого',
            action: 'update',
            summary: `Нэгжийн хөрөнгө өөрчилсөн: ${dep.name}`,
            details:
              changes.length > 0
                ? summarizeChangedFields(changes)
                : 'Нэгжийн мэдээлэл шинэчилсэн',
          });
        }
      }
    }
    for (const dep of prev.departments) {
      if (!nextMap.has(dep.id)) {
        events.push({
          module: 'Тооллого',
          action: 'delete',
          summary: `Нэгж устгасан: ${dep.name}`,
        });
      }
    }
  }

  // 5. Asset Categories (ТӨХ ангилал)
  if (
    prev.categories !== next.categories &&
    !areRecordArraysShallowEqual(prev.categories, next.categories)
  ) {
    events.push({
      module: 'Тооллого',
      action: 'update',
      summary: 'ТӨХ ангилал, элэгдлийн тоо баримт өөрчилсөн',
      details: `${next.categories.length} ангиллын дүн шинэчлэгдсэн`,
    });
  }

  // 6. Report Metadata / Proposal Meta
  if (prev.meta !== next.meta && !areShallowRecordsEqual(prev.meta, next.meta)) {
    const fields: string[] = [];
    if (prev.meta.orderNumber !== next.meta.orderNumber)
      fields.push(`Тушаал: ${next.meta.orderNumber}`);
    if (prev.meta.inventoryPeriod !== next.meta.inventoryPeriod)
      fields.push(`Хугацаа: ${next.meta.inventoryPeriod}`);
    if (prev.meta.executiveSummary !== next.meta.executiveSummary)
      fields.push('Ерөнхий дүгнэлт');
    if (prev.meta.closingConclusion !== next.meta.closingConclusion)
      fields.push('Төгсгөлийн санал');
    events.push({
      module: 'Тооллого',
      action: 'update',
      summary: 'Тайлангийн ерөнхий мэдээлэл, тушаал өөрчилсөн',
      details: fields.length > 0 ? summarizeChangedFields(fields) : 'Комисс болон тайлангийн мэдээлэл',
    });
  }

  if (
    prev.transferMeta !== next.transferMeta &&
    !areShallowRecordsEqual(prev.transferMeta, next.transferMeta)
  ) {
    events.push({
      module: 'Шилжүүлэг',
      action: 'update',
      summary: 'Шилжүүлгийн ерөнхий танилцуулга, тушаал өөрчилсөн',
      details: next.transferMeta.docTitle,
    });
  }

  if (
    prev.writeOffMeta !== next.writeOffMeta &&
    !areShallowRecordsEqual(prev.writeOffMeta, next.writeOffMeta)
  ) {
    events.push({
      module: 'Актлах санал',
      action: 'update',
      summary: 'Актлах саналын зөвлөл, дүгнэлт өөрчилсөн',
      details: next.writeOffMeta.councilName,
    });
  }

  // 7. Conditions / Actions / SubGroups / SpeakerNotes
  if (
    prev.conditions !== next.conditions &&
    !areRecordArraysShallowEqual(prev.conditions, next.conditions)
  ) {
    events.push({
      module: 'Тооллого',
      action: 'update',
      summary: 'Хөрөнгийн ашиглалтын төлөв, нөхцөл өөрчилсөн',
    });
  }

  if (
    prev.actions !== next.actions &&
    !areRecordArraysShallowEqual(prev.actions, next.actions)
  ) {
    events.push({
      module: 'Тооллого',
      action: 'update',
      summary: 'Цаашид хэрэгжүүлэх арга хэмжээний төлөвлөгөө өөрчилсөн',
    });
  }

  if (
    prev.speakerNotes !== next.speakerNotes &&
    !areShallowRecordsEqual(prev.speakerNotes, next.speakerNotes)
  ) {
    events.push({
      module: 'Тооллого',
      action: 'update',
      summary: 'Слайд танилцуулгын илтгэгчийн тэмдэглэл өөрчилсөн',
    });
  }

  // 8. Master Assets Database (Үндсэн хөрөнгийн нэгдсэн бүртгэл)
  if (prev.masterAssets !== next.masterAssets) {
    const prevAssets = prev.masterAssets || [];
    const nextAssets = next.masterAssets || [];
    const prevMap = new Map(prevAssets.map((a) => [a.id, a]));
    const nextMap = new Map(nextAssets.map((a) => [a.id, a]));

    for (const item of nextAssets) {
      if (!prevMap.has(item.id)) {
        events.push({
          module: 'Систем',
          action: 'create',
          summary: `Хөрөнгийн бүртгэлд нэмсэн: ${item.name}`,
          details: `${item.category || 'Оффисын тоног төхөөрөмж'} · ${item.assetId} · ${item.departmentName}`,
        });
      }
    }
    for (const item of prevAssets) {
      if (!nextMap.has(item.id)) {
        events.push({
          module: 'Систем',
          action: 'delete',
          summary: `Хөрөнгийн бүртгэлээс хассан: ${item.name}`,
          details: `${item.category || 'Оффисын тоног төхөөрөмж'} · ${item.assetId} · ${item.departmentName}`,
        });
      }
    }
    for (const item of nextAssets) {
      const old = prevMap.get(item.id);
      if (!old || old === item) continue;
      const oldPhotos = getNormalizedAssetPhotos(old);
      const nextPhotos = getNormalizedAssetPhotos(item);
      if (!areStringArraysEqual(oldPhotos, nextPhotos)) {
        const count = nextPhotos.length;
        events.push({
          module: 'Систем',
          action: 'update',
          summary:
            count > 0
              ? `Хөрөнгийн фото зураг хавсаргасан: ${item.name}`
              : `Хөрөнгийн фото зураг арилгасан: ${item.name}`,
          details: `${item.category || 'Оффисын тоног төхөөрөмж'} · ${item.assetId} · Нийт ${count} зураг`,
        });
      } else if (!areShallowRecordsEqual(old, item)) {
        events.push({
          module: 'Систем',
          action: 'update',
          summary: `Хөрөнгийн мэдээлэл зассан: ${item.name}`,
          details: `${item.category || 'Оффисын тоног төхөөрөмж'} · ${item.assetId} · Хариуцагч: ${item.custodian}`,
        });
      }
    }
  }

  // 9. Acceptance Acts (Үндсэн хөрөнгө хүлээн авах акт / БМ-1)
  if (prev.acceptanceActs !== next.acceptanceActs) {
    const prevActs = prev.acceptanceActs || [];
    const nextActs = next.acceptanceActs || [];
    const prevMap = new Map(prevActs.map((a) => [a.id, a]));
    const nextMap = new Map(nextActs.map((a) => [a.id, a]));

    for (const item of nextActs) {
      if (!prevMap.has(item.id)) {
        events.push({
          module: 'Бүртгэл',
          action: 'create',
          summary: `Хүлээн авах акт нэмсэн: №${item.actNo}`,
          details: `${item.department} · ${item.supplierName} · ${item.status}`,
        });
      }
    }
    for (const item of prevActs) {
      if (!nextMap.has(item.id)) {
        events.push({
          module: 'Бүртгэл',
          action: 'delete',
          summary: `Хүлээн авах акт устгасан: №${item.actNo}`,
          details: `${item.department} · ${item.supplierName}`,
        });
      }
    }
    for (const item of nextActs) {
      const old = prevMap.get(item.id);
      if (!old || old === item) continue;
      if (!areShallowRecordsEqual(old, item)) {
        events.push({
          module: 'Бүртгэл',
          action: 'update',
          summary: `Хүлээн авах акт зассан: №${item.actNo}`,
          details: `${item.department} · ${item.status}`,
        });
      }
    }
  }

  // Deduplicate exact same summary+details within a single batch diff
  const seen = new Set<string>();
  return events.filter((e) => {
    const key = `${e.module}:${e.action}:${e.summary}:${e.details || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
