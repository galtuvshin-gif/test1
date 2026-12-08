import { User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_INVENTORY_DATA } from '../data/defaultReportData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AcceptanceCommissionMember,
  AssetAcceptanceActItem,
  AssetTransferItem,
  InventoryPeriodType,
  InventoryReportData,
  InventorySession,
  MasterAssetItem,
  WriteOffAssetItem,
} from '../types/inventory';
import { getNormalizedAssetPhotos, withSyncedPhotoFields } from '../utils/imageUtils';
import { hydrateReportData } from '../utils/storageSessions';

export function toSafeDocId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 128);
  return cleaned || `doc-${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.length > maxLen ? val.slice(0, maxLen) : val;
}

function cleanOptionalNum(val: unknown): number | undefined {
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
}

function stripUndefinedDeep<T>(input: T): T {
  if (Array.isArray(input)) {
    return input
      .filter((v) => v !== undefined)
      .map((v) => stripUndefinedDeep(v)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return input;
}

function clampPhotosForSync(item: {
  photos?: string[];
  photoDataUrl?: string;
  photoDataUrl2?: string;
}): string[] | undefined {
  const list = getNormalizedAssetPhotos(item)
    .filter((p) => typeof p === 'string' && p.length > 0 && p.length <= 220000)
    .slice(0, 4);
  return list.length > 0 ? list : undefined;
}

function serializeReceivingAct(
  act: AssetAcceptanceActItem,
  uid: string
): Record<string, unknown> {
  const safeId = toSafeDocId(act.id);
  const items = (act.items || []).slice(0, 100).map((it) => ({
    id: clampStr(it.id || 'item', 64),
    name: clampStr(it.name || '', 300),
    code: it.code ? clampStr(it.code, 80) : undefined,
    unit: clampStr(it.unit || 'ш', 30),
    quantity: Number(it.quantity) || 0,
    unitPriceMnt: Number(it.unitPriceMnt) || 0,
    totalPriceMnt: Number(it.totalPriceMnt) || 0,
    receivedQuantity: cleanOptionalNum(it.receivedQuantity),
    receivedAmountMnt: cleanOptionalNum(it.receivedAmountMnt),
    varianceQuantity: cleanOptionalNum(it.varianceQuantity),
    varianceAmountMnt: cleanOptionalNum(it.varianceAmountMnt),
    defectQuantity: cleanOptionalNum(it.defectQuantity),
    defectAmountMnt: cleanOptionalNum(it.defectAmountMnt),
  }));

  const commissionMembers = (act.commissionMembers || [])
    .slice(0, 25)
    .map((m) => ({
      id: clampStr(m.id || 'm', 64),
      roleTitle: clampStr(m.roleTitle || '', 120),
      name: clampStr(m.name || '', 80),
      section: m.section,
    }));

  const payload: Record<string, unknown> = {
    id: safeId,
    isDeleted: false,
    actNo: clampStr(act.actNo, 40),
    actDate: clampStr(act.actDate, 80),
    fiscalYear: clampStr(act.fiscalYear, 12),
    kind: clampStr(act.kind, 80),
    department: clampStr(act.department, 140),
    receiveLocation: clampStr(act.receiveLocation, 160),
    supplierName: clampStr(act.supplierName, 200),
    carrierOrg: act.carrierOrg ? clampStr(act.carrierOrg, 200) : undefined,
    carrierName: act.carrierName ? clampStr(act.carrierName, 120) : undefined,
    contractNo: clampStr(act.contractNo, 120),
    contractDate: clampStr(act.contractDate, 100),
    contractTitle: clampStr(act.contractTitle, 300),
    purposeSummary: clampStr(act.purposeSummary, 1200),
    arrivedDate: clampStr(act.arrivedDate, 100),
    capitalizeDate: clampStr(act.capitalizeDate, 100),
    conclusionText: clampStr(act.conclusionText, 1400),
    commissionDecisionBm1: act.commissionDecisionBm1
      ? clampStr(act.commissionDecisionBm1, 600)
      : undefined,
    vatNote: act.vatNote ? clampStr(act.vatNote, 120) : undefined,
    declaredTotalMnt: Number(act.declaredTotalMnt) || 0,
    items,
    reviewedByEngineerTitle: clampStr(act.reviewedByEngineerTitle, 140),
    reviewedByEngineerName: clampStr(act.reviewedByEngineerName, 80),
    approvedByTitle: clampStr(act.approvedByTitle, 140),
    approvedByName: clampStr(act.approvedByName, 80),
    checkedEngineerName: act.checkedEngineerName
      ? clampStr(act.checkedEngineerName, 80)
      : undefined,
    receivedByName: act.receivedByName
      ? clampStr(act.receivedByName, 80)
      : undefined,
    commissionMembers,
    status: clampStr(act.status, 60),
    photos: clampPhotosForSync(act),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(payload);
}

function serializeTransfer(
  tr: AssetTransferItem,
  uid: string
): Record<string, unknown> {
  const safeId = toSafeDocId(tr.id);
  const payload: Record<string, unknown> = {
    id: safeId,
    isDeleted: false,
    formType: tr.formType,
    transferDocNo: clampStr(tr.transferDocNo, 60),
    transferDate: clampStr(tr.transferDate, 60),
    assetCode: clampStr(tr.assetCode, 80),
    registrationNo: tr.registrationNo ? clampStr(tr.registrationNo, 80) : undefined,
    manufacturerCountry: tr.manufacturerCountry
      ? clampStr(tr.manufacturerCountry, 120)
      : undefined,
    commissionedDate: tr.commissionedDate
      ? clampStr(tr.commissionedDate, 60)
      : undefined,
    dossierNo: tr.dossierNo ? clampStr(tr.dossierNo, 80) : undefined,
    lastDepDate: tr.lastDepDate ? clampStr(tr.lastDepDate, 60) : undefined,
    assetName: clampStr(tr.assetName, 260),
    fromDepartment: clampStr(tr.fromDepartment, 140),
    toDepartment: clampStr(tr.toDepartment, 140),
    fromDeptHead: tr.fromDeptHead ? clampStr(tr.fromDeptHead, 80) : undefined,
    toDeptHead: tr.toDeptHead ? clampStr(tr.toDeptHead, 80) : undefined,
    fromCustodian: clampStr(tr.fromCustodian, 120),
    toCustodian: clampStr(tr.toCustodian, 120),
    fromAccountant: tr.fromAccountant ? clampStr(tr.fromAccountant, 80) : undefined,
    toAccountant: tr.toAccountant ? clampStr(tr.toAccountant, 80) : undefined,
    toStorekeeper: tr.toStorekeeper ? clampStr(tr.toStorekeeper, 80) : undefined,
    quantity: Number(tr.quantity) || 0,
    originalCostMnt: Number(tr.originalCostMnt) || 0,
    accumulatedDepMnt: Number(tr.accumulatedDepMnt) || 0,
    netBookValueMnt: Number(tr.netBookValueMnt) || 0,
    reason: clampStr(tr.reason, 1000),
    conditionNote: tr.conditionNote ? clampStr(tr.conditionNote, 500) : undefined,
    conclusionNote: tr.conclusionNote ? clampStr(tr.conclusionNote, 500) : undefined,
    attachmentsNote: tr.attachmentsNote
      ? clampStr(tr.attachmentsNote, 500)
      : undefined,
    repairStartDate: tr.repairStartDate ? clampStr(tr.repairStartDate, 60) : undefined,
    repairEndDate: tr.repairEndDate ? clampStr(tr.repairEndDate, 60) : undefined,
    repairDays: cleanOptionalNum(tr.repairDays),
    repairType: tr.repairType ? clampStr(tr.repairType, 120) : undefined,
    trialPeriod: tr.trialPeriod ? clampStr(tr.trialPeriod, 120) : undefined,
    extendedUsefulLife: tr.extendedUsefulLife
      ? clampStr(tr.extendedUsefulLife, 120)
      : undefined,
    plannedUpgradeCost: cleanOptionalNum(tr.plannedUpgradeCost),
    actualUpgradeCost: cleanOptionalNum(tr.actualUpgradeCost),
    plannedImprovementCost: cleanOptionalNum(tr.plannedImprovementCost),
    actualImprovementCost: cleanOptionalNum(tr.actualImprovementCost),
    plannedOverhaulCost: cleanOptionalNum(tr.plannedOverhaulCost),
    actualOverhaulCost: cleanOptionalNum(tr.actualOverhaulCost),
    status: clampStr(tr.status, 60),
    photos: clampPhotosForSync(tr),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(payload);
}

function serializeWriteOff(
  wo: WriteOffAssetItem,
  uid: string
): Record<string, unknown> {
  const safeId = toSafeDocId(wo.id);
  const payload: Record<string, unknown> = {
    id: safeId,
    isDeleted: false,
    docNumber: wo.docNumber ? clampStr(wo.docNumber, 60) : undefined,
    docDate: wo.docDate ? clampStr(wo.docDate, 60) : undefined,
    accountName: wo.accountName ? clampStr(wo.accountName, 140) : undefined,
    inventoryCode: clampStr(wo.inventoryCode, 80),
    stateRegCode: wo.stateRegCode ? clampStr(wo.stateRegCode, 80) : undefined,
    registrationNo: wo.registrationNo ? clampStr(wo.registrationNo, 80) : undefined,
    manufacturerCountry: wo.manufacturerCountry
      ? clampStr(wo.manufacturerCountry, 120)
      : undefined,
    commissionedYear: clampStr(wo.commissionedYear, 40),
    unit: wo.unit ? clampStr(wo.unit, 40) : undefined,
    name: clampStr(wo.name, 260),
    department: clampStr(wo.department, 140),
    quantity: Number(wo.quantity) || 0,
    originalCostMnt: Number(wo.originalCostMnt) || 0,
    accumulatedDepMnt: cleanOptionalNum(wo.accumulatedDepMnt),
    netBookValueMnt: Number(wo.netBookValueMnt) || 0,
    reason: clampStr(wo.reason, 1000),
    disposalMethod: wo.disposalMethod,
    technicalStatus: wo.technicalStatus
      ? clampStr(wo.technicalStatus, 260)
      : undefined,
    assetCategoryType: wo.assetCategoryType,
    departmentLeader: wo.departmentLeader
      ? clampStr(wo.departmentLeader, 80)
      : undefined,
    custodianName: wo.custodianName ? clampStr(wo.custodianName, 80) : undefined,
    engineerName: wo.engineerName ? clampStr(wo.engineerName, 80) : undefined,
    attachmentsNote: wo.attachmentsNote
      ? clampStr(wo.attachmentsNote, 500)
      : undefined,
    photos: clampPhotosForSync(wo),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(payload);
}

function serializeAssetUpdate(
  asset: MasterAssetItem,
  uid: string
): Record<string, unknown> {
  const safeId = toSafeDocId(asset.id);
  const payload: Record<string, unknown> = {
    id: safeId,
    isDeleted: false,
    rowNo: Number(asset.rowNo) || 0,
    category: asset.category ? clampStr(asset.category, 120) : undefined,
    locationRaw: clampStr(asset.locationRaw, 180),
    departmentName: clampStr(asset.departmentName, 140),
    accountCode: clampStr(asset.accountCode, 80),
    assetId: clampStr(asset.assetId, 80),
    assetCode: clampStr(asset.assetCode, 80),
    stateFinCode: clampStr(asset.stateFinCode, 80),
    name: clampStr(asset.name, 260),
    commissionedDate: clampStr(asset.commissionedDate, 40),
    custodian: clampStr(asset.custodian, 120),
    unit: clampStr(asset.unit, 20),
    bookQty: Number(asset.bookQty) || 0,
    countedQty: Number(asset.countedQty) || 0,
    originalCostMnt: Number(asset.originalCostMnt) || 0,
    accumulatedDepMnt: Number(asset.accumulatedDepMnt) || 0,
    netBookValueMnt: Number(asset.netBookValueMnt) || 0,
    note: asset.note ? clampStr(asset.note, 500) : undefined,
    photos: clampPhotosForSync(asset),
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(payload);
}

function buildWorkspaceSessionDocPayload(
  session: InventorySession,
  data: InventoryReportData,
  uid: string
): Record<string, unknown> {
  const safeSessionId = toSafeDocId(session.id);

  // Convert numeric speakerNotes keys to string map (max 30 entries)
  const speakerNotesMap: Record<string, string> = {};
  for (const [k, v] of Object.entries(data.speakerNotes || {}).slice(0, 30)) {
    if (typeof v === 'string') {
      speakerNotesMap[String(k)] = v;
    }
  }

  const metaEntries = Object.entries(data.meta || {}).slice(0, 30);
  const cleanMeta = Object.fromEntries(metaEntries);

  const transferMetaEntries = Object.entries(data.transferMeta || {}).slice(0, 10);
  const writeOffMetaEntries = Object.entries(data.writeOffMeta || {}).slice(0, 10);

  const payload: Record<string, unknown> = {
    sessionId: safeSessionId,
    name: clampStr(session.name || 'Тооллогын үе', 120),
    periodType: clampStr(session.periodType || 'Жилийн эцсийн тооллого', 80),
    year: clampStr(session.year || '2026', 12),
    meta: cleanMeta,
    transferMeta: Object.fromEntries(transferMetaEntries),
    writeOffMeta: Object.fromEntries(writeOffMetaEntries),
    defaultReceivingCommission: (data.defaultReceivingCommission || []).slice(0, 25),
    categories: (data.categories || []).slice(0, 40),
    departments: (data.departments || []).slice(0, 60),
    conditions: (data.conditions || []).slice(0, 20),
    compliance: (data.compliance || []).slice(0, 25),
    variances: (data.variances || []).slice(0, 250),
    actions: (data.actions || []).slice(0, 40),
    speakerNotes: speakerNotesMap,
    updatedByUid: uid,
    updatedAt: serverTimestamp(),
  };

  return stripUndefinedDeep(payload);
}

function diffItemMap<T extends { id: string }>(
  prevList: T[],
  nextList: T[]
): { upserts: T[]; deletedIds: string[] } {
  const prevById = new Map<string, T>();
  for (const item of prevList) {
    prevById.set(toSafeDocId(item.id), item);
  }
  const nextById = new Map<string, T>();
  const upserts: T[] = [];
  for (const item of nextList) {
    const safeId = toSafeDocId(item.id);
    nextById.set(safeId, item);
    const prev = prevById.get(safeId);
    if (!prev || JSON.stringify(prev) !== JSON.stringify(item)) {
      upserts.push(item);
    }
  }
  const deletedIds: string[] = [];
  for (const safeId of prevById.keys()) {
    if (!nextById.has(safeId)) {
      deletedIds.push(safeId);
    }
  }
  return { upserts, deletedIds };
}

function sessionMetaSnapshotKey(session: InventorySession, data: InventoryReportData): string {
  return JSON.stringify({
    name: session.name,
    periodType: session.periodType,
    year: session.year,
    meta: data.meta,
    transferMeta: data.transferMeta,
    writeOffMeta: data.writeOffMeta,
    defaultReceivingCommission: data.defaultReceivingCommission,
    categories: data.categories,
    departments: data.departments,
    conditions: data.conditions,
    compliance: data.compliance,
    variances: data.variances,
    actions: data.actions,
    speakerNotes: data.speakerNotes,
  });
}

async function commitBatchedOps(
  ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }>,
  pathContext: string
): Promise<void> {
  const CHUNK_SIZE = 200;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pathContext);
    }
  }
}

export async function ensureWorkspaceSessionDoc(params: {
  user: User;
  session: InventorySession;
}): Promise<void> {
  const safeSessionId = toSafeDocId(params.session.id);
  const ref = doc(db, 'workspaceSessions', safeSessionId);
  const payload = buildWorkspaceSessionDocPayload(
    params.session,
    params.session.data,
    params.user.uid
  );
  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaceSessions/${safeSessionId}`);
  }
}

export async function syncWorkspaceSessionChanges(params: {
  user: User;
  session: InventorySession;
  prevData: InventoryReportData | null;
  nextData: InventoryReportData;
  forceSessionDoc?: boolean;
}): Promise<boolean> {
  const safeSessionId = toSafeDocId(params.session.id);
  const baseline = params.prevData ?? DEFAULT_INVENTORY_DATA;
  const sessionChanged =
    params.forceSessionDoc ||
    !params.prevData ||
    sessionMetaSnapshotKey(params.session, baseline) !==
      sessionMetaSnapshotKey(params.session, params.nextData);

  const receivingDiff = diffItemMap(
    baseline.acceptanceActs || [],
    params.nextData.acceptanceActs || []
  );
  const transferDiff = diffItemMap(
    baseline.transfers || [],
    params.nextData.transfers || []
  );
  const writeOffDiff = diffItemMap(
    baseline.writeOffAssets || [],
    params.nextData.writeOffAssets || []
  );
  const assetDiff = diffItemMap(
    baseline.masterAssets || [],
    params.nextData.masterAssets || []
  );

  const hasSubOps =
    receivingDiff.upserts.length > 0 ||
    receivingDiff.deletedIds.length > 0 ||
    transferDiff.upserts.length > 0 ||
    transferDiff.deletedIds.length > 0 ||
    writeOffDiff.upserts.length > 0 ||
    writeOffDiff.deletedIds.length > 0 ||
    assetDiff.upserts.length > 0 ||
    assetDiff.deletedIds.length > 0;

  if (!sessionChanged && !hasSubOps) {
    return false;
  }

  // Always ensure parent session document exists before writing subcollections (Master Gate)
  const sessionRef = doc(db, 'workspaceSessions', safeSessionId);
  try {
    await setDoc(
      sessionRef,
      buildWorkspaceSessionDocPayload(params.session, params.nextData, params.user.uid)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaceSessions/${safeSessionId}`);
  }

  const ops: Array<{ ref: ReturnType<typeof doc>; data: Record<string, unknown> }> = [];

  for (const act of receivingDiff.upserts) {
    const safeId = toSafeDocId(act.id);
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'receivingActs', safeId),
      data: serializeReceivingAct(act, params.user.uid),
    });
  }
  for (const delId of receivingDiff.deletedIds) {
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'receivingActs', delId),
      data: {
        id: delId,
        isDeleted: true,
        updatedByUid: params.user.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const tr of transferDiff.upserts) {
    const safeId = toSafeDocId(tr.id);
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'transfers', safeId),
      data: serializeTransfer(tr, params.user.uid),
    });
  }
  for (const delId of transferDiff.deletedIds) {
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'transfers', delId),
      data: {
        id: delId,
        isDeleted: true,
        updatedByUid: params.user.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const wo of writeOffDiff.upserts) {
    const safeId = toSafeDocId(wo.id);
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'writeOffs', safeId),
      data: serializeWriteOff(wo, params.user.uid),
    });
  }
  for (const delId of writeOffDiff.deletedIds) {
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'writeOffs', delId),
      data: {
        id: delId,
        isDeleted: true,
        updatedByUid: params.user.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const asset of assetDiff.upserts) {
    const safeId = toSafeDocId(asset.id);
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'assetUpdates', safeId),
      data: serializeAssetUpdate(asset, params.user.uid),
    });
  }
  for (const delId of assetDiff.deletedIds) {
    ops.push({
      ref: doc(db, 'workspaceSessions', safeSessionId, 'assetUpdates', delId),
      data: {
        id: delId,
        isDeleted: true,
        updatedByUid: params.user.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  if (ops.length > 0) {
    await commitBatchedOps(ops, `workspaceSessions/${safeSessionId}/subcollections`);
  }

  return true;
}

export interface CloudWorkspaceSessionMeta {
  sessionId: string;
  name: string;
  periodType: InventoryPeriodType;
  year: string;
  updatedAtIso: string;
  rawData: Partial<InventoryReportData>;
}

function parseSessionDoc(
  docId: string,
  raw: Record<string, unknown>
): CloudWorkspaceSessionMeta {
  const updatedAtRaw = raw.updatedAt;
  const updatedAtIso =
    updatedAtRaw instanceof Timestamp
      ? updatedAtRaw.toDate().toISOString()
      : new Date().toISOString();

  const rawSpeaker = raw.speakerNotes as Record<string, string> | undefined;
  const parsedSpeaker: Record<number, string> = {};
  if (rawSpeaker && typeof rawSpeaker === 'object') {
    for (const [k, v] of Object.entries(rawSpeaker)) {
      const n = Number(k);
      if (Number.isFinite(n) && typeof v === 'string') {
        parsedSpeaker[n] = v;
      }
    }
  }

  return {
    sessionId: typeof raw.sessionId === 'string' ? raw.sessionId : docId,
    name: typeof raw.name === 'string' ? raw.name : 'Тооллогын үе',
    periodType: (typeof raw.periodType === 'string'
      ? raw.periodType
      : 'Жилийн эцсийн тооллого') as InventoryPeriodType,
    year: typeof raw.year === 'string' ? raw.year : '2026',
    updatedAtIso,
    rawData: {
      meta: raw.meta as InventoryReportData['meta'] | undefined,
      transferMeta: raw.transferMeta as InventoryReportData['transferMeta'] | undefined,
      writeOffMeta: raw.writeOffMeta as InventoryReportData['writeOffMeta'] | undefined,
      defaultReceivingCommission: raw.defaultReceivingCommission as
        | AcceptanceCommissionMember[]
        | undefined,
      categories: raw.categories as InventoryReportData['categories'] | undefined,
      departments: raw.departments as InventoryReportData['departments'] | undefined,
      conditions: raw.conditions as InventoryReportData['conditions'] | undefined,
      compliance: raw.compliance as InventoryReportData['compliance'] | undefined,
      variances: raw.variances as InventoryReportData['variances'] | undefined,
      actions: raw.actions as InventoryReportData['actions'] | undefined,
      speakerNotes: Object.keys(parsedSpeaker).length > 0 ? parsedSpeaker : undefined,
    },
  };
}

export function subscribeWorkspaceSessionsList(
  onUpdate: (sessionsMeta: CloudWorkspaceSessionMeta[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const colRef = collection(db, 'workspaceSessions');
  return onSnapshot(
    colRef,
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      const items: CloudWorkspaceSessionMeta[] = [];
      snap.forEach((docSnap) => {
        items.push(
          parseSessionDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
      });
      onUpdate(items);
    },
    (error) => {
      console.error('Workspace sessions subscription error:', error);
      onError?.(error);
    }
  );
}

type SyncDocRecord = Record<string, unknown> & {
  id: string;
  isDeleted?: boolean;
};

function mergeSubcollectionItems<
  T extends {
    id: string;
    photos?: string[];
    photoDataUrl?: string;
    photoDataUrl2?: string;
  },
>(baseList: T[], syncDocs: SyncDocRecord[]): T[] {
  if (syncDocs.length === 0) return baseList;
  const order: string[] = [];
  const bySafeId = new Map<string, T>();

  for (const item of baseList) {
    const safeId = toSafeDocId(item.id);
    if (!bySafeId.has(safeId)) order.push(safeId);
    bySafeId.set(safeId, item);
  }

  for (const raw of syncDocs) {
    const safeId = toSafeDocId(String(raw.id || ''));
    if (raw.isDeleted) {
      bySafeId.delete(safeId);
      continue;
    }
    const {
      isDeleted: _isDeleted,
      updatedByUid: _uid,
      updatedAt: _ts,
      ...rest
    } = raw;
    const prev = bySafeId.get(safeId);
    const mergedRaw = {
      ...(prev || {}),
      ...rest,
      id: prev?.id || String(raw.id),
    } as T;
    const photos = Array.isArray(raw.photos) ? (raw.photos as string[]) : [];
    const hydratedItem = withSyncedPhotoFields(mergedRaw, photos);
    if (!bySafeId.has(safeId)) {
      order.unshift(safeId);
    }
    bySafeId.set(safeId, hydratedItem);
  }

  const result: T[] = [];
  for (const safeId of order) {
    const item = bySafeId.get(safeId);
    if (item) result.push(item);
  }
  return result;
}

export interface ActiveWorkspaceCloudPatch {
  sessionMeta?: CloudWorkspaceSessionMeta;
  receivingActsDocs: SyncDocRecord[];
  transfersDocs: SyncDocRecord[];
  writeOffsDocs: SyncDocRecord[];
  assetUpdatesDocs: SyncDocRecord[];
}

export function applyCloudPatchToReportData(
  baseData: InventoryReportData,
  patch: ActiveWorkspaceCloudPatch
): InventoryReportData {
  const mergedTop = patch.sessionMeta
    ? hydrateReportData({
        ...baseData,
        ...patch.sessionMeta.rawData,
        meta: patch.sessionMeta.rawData.meta
          ? { ...baseData.meta, ...patch.sessionMeta.rawData.meta }
          : baseData.meta,
        transferMeta: patch.sessionMeta.rawData.transferMeta
          ? { ...baseData.transferMeta, ...patch.sessionMeta.rawData.transferMeta }
          : baseData.transferMeta,
        writeOffMeta: patch.sessionMeta.rawData.writeOffMeta
          ? { ...baseData.writeOffMeta, ...patch.sessionMeta.rawData.writeOffMeta }
          : baseData.writeOffMeta,
        speakerNotes: patch.sessionMeta.rawData.speakerNotes
          ? { ...baseData.speakerNotes, ...patch.sessionMeta.rawData.speakerNotes }
          : baseData.speakerNotes,
      })
    : baseData;

  return {
    ...mergedTop,
    acceptanceActs: mergeSubcollectionItems(
      mergedTop.acceptanceActs || [],
      patch.receivingActsDocs
    ),
    transfers: mergeSubcollectionItems(
      mergedTop.transfers || [],
      patch.transfersDocs
    ),
    writeOffAssets: mergeSubcollectionItems(
      mergedTop.writeOffAssets || [],
      patch.writeOffsDocs
    ),
    masterAssets: mergeSubcollectionItems(
      mergedTop.masterAssets || [],
      patch.assetUpdatesDocs
    ),
  };
}

export function subscribeActiveWorkspaceSync(
  sessionId: string,
  onPatch: (patch: ActiveWorkspaceCloudPatch) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeSessionId = toSafeDocId(sessionId);
  const state: ActiveWorkspaceCloudPatch = {
    sessionMeta: undefined,
    receivingActsDocs: [],
    transfersDocs: [],
    writeOffsDocs: [],
    assetUpdatesDocs: [],
  };
  let readyCount = 0;
  const seenSources = new Set<string>();

  const emitIfReady = (sourceKey: string, hasPendingWrites: boolean) => {
    seenSources.add(sourceKey);
    readyCount = seenSources.size;
    if (hasPendingWrites) return;
    if (readyCount >= 1) {
      onPatch({
        ...state,
        receivingActsDocs: [...state.receivingActsDocs],
        transfersDocs: [...state.transfersDocs],
        writeOffsDocs: [...state.writeOffsDocs],
        assetUpdatesDocs: [...state.assetUpdatesDocs],
      });
    }
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'workspaceSessions', safeSessionId),
      (snap) => {
        if (snap.exists()) {
          state.sessionMeta = parseSessionDoc(
            snap.id,
            snap.data() as Record<string, unknown>
          );
        }
        emitIfReady('session', snap.metadata.hasPendingWrites);
      },
      (err) => {
        console.error('Active session sync error:', err);
        onError?.(err);
      }
    )
  );

  const subConfigs: Array<{
    name: 'receivingActs' | 'transfers' | 'writeOffs' | 'assetUpdates';
    assign: (docs: SyncDocRecord[]) => void;
  }> = [
    {
      name: 'receivingActs',
      assign: (docs) => {
        state.receivingActsDocs = docs;
      },
    },
    {
      name: 'transfers',
      assign: (docs) => {
        state.transfersDocs = docs;
      },
    },
    {
      name: 'writeOffs',
      assign: (docs) => {
        state.writeOffsDocs = docs;
      },
    },
    {
      name: 'assetUpdates',
      assign: (docs) => {
        state.assetUpdatesDocs = docs;
      },
    },
  ];

  for (const cfg of subConfigs) {
    unsubs.push(
      onSnapshot(
        collection(db, 'workspaceSessions', safeSessionId, cfg.name),
        (snap) => {
          const list: SyncDocRecord[] = [];
          snap.forEach((docSnap) => {
            const raw = docSnap.data() as Record<string, unknown>;
            list.push({
              ...raw,
              id: typeof raw.id === 'string' ? raw.id : docSnap.id,
            });
          });
          cfg.assign(list);
          emitIfReady(cfg.name, snap.metadata.hasPendingWrites);
        },
        (err) => {
          console.error(`Workspace subcollection (${cfg.name}) sync error:`, err);
          onError?.(err);
        }
      )
    );
  }

  return () => {
    for (const u of unsubs) u();
  };
}
