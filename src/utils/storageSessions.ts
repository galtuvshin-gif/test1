import { DEFAULT_INVENTORY_DATA } from '../data/defaultReportData';
import { getMasterAssetCategory } from '../data/masterAssets2026';
import {
  InventoryPeriodType,
  InventoryReportData,
  InventorySession,
} from '../types/inventory';
import { inferDepartmentGroupType } from './departmentTheme';

const SESSIONS_STORAGE_KEY = 'dmp_asset_registry_sessions_v1';
const ACTIVE_SESSION_KEY = 'dmp_asset_active_session_v1';
const LEGACY_STORAGE_KEY = 'dmp_steel_plant_inventory_v3';
const LEGACY_PLACEHOLDER_WRITEOFF_IDS = new Set(['wo-1', 'wo-2', 'wo-3', 'wo-4']);

export const PERIOD_TYPES: InventoryPeriodType[] = [
  'Жилийн эцсийн тооллого',
  'Хагас жилийн тооллого',
  'Улирлын / Завсрын тооллого',
  'Эд хариуцагч хүлээлцэх тооллого',
  'Гэнэтийн шалгалт / Тооллого',
];

export function hydrateReportData(
  parsed: Partial<InventoryReportData> | undefined
): InventoryReportData {
  if (!parsed) return DEFAULT_INVENTORY_DATA;

  const isLegacyMeta =
    !parsed.meta ||
    parsed.meta.commissionChair?.includes('Х.Батболд') ||
    parsed.meta.commissionSecretary?.includes('Т.Уянга') ||
    parsed.meta.storekeeperName === 'Ө.Галтүвшин' ||
    parsed.meta.executiveSummary?.includes('1,984 нэгж');

  const mergedMeta = isLegacyMeta
    ? { ...DEFAULT_INVENTORY_DATA.meta }
    : {
        ...DEFAULT_INVENTORY_DATA.meta,
        ...(parsed.meta || {}),
        ...(parsed.meta?.reportSubtitle?.includes('41 хүний бүрэлдэхүүнтэй тооллогын комисс') ||
        parsed.meta?.reportSubtitle === 'Гангийн үйлдвэр · №А/551 тоот тушаал · 2026.10.31 тасалбар'
          ? { reportSubtitle: DEFAULT_INVENTORY_DATA.meta.reportSubtitle }
          : {}),
        ...(parsed.meta?.closingConclusion?.includes(
          'ЦҮЦ-ийн 144 м² өргөтгөлийг үндсэн барилгад нэгтгэх саналыг'
        )
          ? { closingConclusion: DEFAULT_INVENTORY_DATA.meta.closingConclusion }
          : {}),
      };

  const hasLegacyNotes =
    !parsed.speakerNotes ||
    parsed.speakerNotes[0]?.includes('Х.Батболд') ||
    parsed.speakerNotes[9]?.includes('Т.Уянга') ||
    parsed.speakerNotes[2]?.includes('1,984 нэгж') ||
    !(13 in parsed.speakerNotes);

  const mergedNotes: Record<number, string> = hasLegacyNotes
    ? { ...DEFAULT_INVENTORY_DATA.speakerNotes }
    : {
        ...DEFAULT_INVENTORY_DATA.speakerNotes,
        ...(parsed.speakerNotes || {}),
      };

  const isLegacyDepartments =
    !Array.isArray(parsed.departments) ||
    parsed.departments.some((d) => d.id === 'dep-1' && d.bookCount === 540);

  const rawDepartments = isLegacyDepartments
    ? DEFAULT_INVENTORY_DATA.departments
    : parsed.departments!;

  const hydratedDepartments = rawDepartments.map((d) => ({
    ...d,
    unitType: d.unitType ?? inferDepartmentGroupType(d),
  }));

  const isLegacyCategories =
    !Array.isArray(parsed.categories) ||
    parsed.categories.some((c) => c.id === 'cat-2' && c.count === 1124);

  const hydratedCategories = isLegacyCategories
    ? DEFAULT_INVENTORY_DATA.categories
    : parsed.categories!;

  const isLegacyVariances =
    !Array.isArray(parsed.variances) ||
    parsed.variances.some((v) => v.assetCode === 'ГҮ-ТӨ9-014');

  const hydratedVariances = (isLegacyVariances
    ? DEFAULT_INVENTORY_DATA.variances
    : parsed.variances!
  ).map((v) =>
    v.id === 'var-2' && v.amountMnt === 27.83514 ? { ...v, amountMnt: 27.83513952 } : v
  );

  const isLegacyConditions =
    !Array.isArray(parsed.conditions) ||
    parsed.conditions.some((c) => c.id === 'normal' && c.count === 1796);

  const hydratedConditions = isLegacyConditions
    ? DEFAULT_INVENTORY_DATA.conditions
    : parsed.conditions!;

  const isLegacyCompliance =
    !Array.isArray(parsed.compliance) ||
    parsed.compliance.some((c) => c.id === 'comp-1' && c.percent === 97.4);

  const rawCompliance = isLegacyCompliance
    ? DEFAULT_INVENTORY_DATA.compliance
    : parsed.compliance!;
  const hasComp5 = rawCompliance.some((c) => c.id === 'comp-5');
  const defaultComp5 = DEFAULT_INVENTORY_DATA.compliance.find((c) => c.id === 'comp-5');
  const hydratedCompliance =
    !hasComp5 && rawCompliance.length === 4 && defaultComp5
      ? [...rawCompliance, defaultComp5]
      : rawCompliance;

  const isLegacyActions =
    !Array.isArray(parsed.actions) ||
    parsed.actions.some(
      (a) =>
        (a.id === 'act-2' && a.detail.includes('52 нэгж хөрөнгийн шошгыг')) ||
        (a.id === 'act-2' && a.title === 'ЦҮЦ-ийн 144 м² өргөтгөлийг үндсэн барилгад нэгтгэх (6.2)')
    );

  const hydratedActions = isLegacyActions
    ? DEFAULT_INVENTORY_DATA.actions
    : parsed.actions!;

  const hasLegacyWriteOffs =
    Array.isArray(parsed.writeOffAssets) &&
    parsed.writeOffAssets.length > 0 &&
    parsed.writeOffAssets.length <= 4 &&
    parsed.writeOffAssets.every((w) => LEGACY_PLACEHOLDER_WRITEOFF_IDS.has(w.id));

  const hydratedWriteOffAssets = hasLegacyWriteOffs
    ? DEFAULT_INVENTORY_DATA.writeOffAssets
    : Array.isArray(parsed.writeOffAssets)
    ? parsed.writeOffAssets
    : DEFAULT_INVENTORY_DATA.writeOffAssets;

  const hydratedWriteOffMeta = {
    ...DEFAULT_INVENTORY_DATA.writeOffMeta,
    ...(parsed.writeOffMeta || {}),
  };
  if (
    hasLegacyWriteOffs &&
    hydratedWriteOffMeta.proposalSummary.includes('технологийн шинэчлэлтээр хасагдсан')
  ) {
    hydratedWriteOffMeta.proposalSummary = DEFAULT_INVENTORY_DATA.writeOffMeta.proposalSummary;
    hydratedWriteOffMeta.orderRef = DEFAULT_INVENTORY_DATA.writeOffMeta.orderRef;
  }

  const rawMasterAssets =
    Array.isArray(parsed.masterAssets) && parsed.masterAssets.length > 0
      ? parsed.masterAssets
      : DEFAULT_INVENTORY_DATA.masterAssets ?? [];

  const hydratedMasterAssets = rawMasterAssets.map((item) => {
    const resolvedCategory = getMasterAssetCategory(item);
    const cleanNote =
      item.note && item.note.trim() === 'Тооллогоор актлах саналтай'
        ? undefined
        : item.note;
    if (item.category === resolvedCategory && cleanNote === item.note) return item;
    return {
      ...item,
      category: resolvedCategory,
      note: cleanNote,
    };
  });

  const defaultAcc = DEFAULT_INVENTORY_DATA.accountantReport!;
  const isLegacyClassifications =
    !Array.isArray(parsed.accountantReport?.accountClassifications) ||
    (parsed.accountantReport.accountClassifications.length === 8 &&
      parsed.accountantReport.accountClassifications.includes('Оффиссын тоног төхөөрөмж'));
  const isLegacySchedule =
    !Array.isArray(parsed.accountantReport?.executionSchedule) ||
    (parsed.accountantReport.executionSchedule.length === 4 &&
      !parsed.accountantReport.executionSchedule.some((r) => r.id === 'ex-5'));

  const hydratedAccountantReport = parsed.accountantReport
    ? {
        ...defaultAcc,
        ...parsed.accountantReport,
        accountClassifications: isLegacyClassifications
          ? defaultAcc.accountClassifications
          : parsed.accountantReport.accountClassifications,
        executionSchedule: isLegacySchedule
          ? defaultAcc.executionSchedule
          : parsed.accountantReport.executionSchedule,
        balanceSheet: {
          ...defaultAcc.balanceSheet,
          ...(parsed.accountantReport.balanceSheet || {}),
        },
        reconciliation: {
          ...defaultAcc.reconciliation,
          ...(parsed.accountantReport.reconciliation || {}),
        },
        zeroNbvStudy: {
          ...defaultAcc.zeroNbvStudy,
          ...(parsed.accountantReport.zeroNbvStudy || {}),
          ...(parsed.accountantReport.zeroNbvStudy?.continuedUseNote?.startsWith(
            'Техник, үйлдвэрлэлийн шаардлага хангасан'
          )
            ? { continuedUseNote: defaultAcc.zeroNbvStudy.continuedUseNote }
            : {}),
        },
        reclassificationProposals:
          Array.isArray(parsed.accountantReport.reclassificationProposals) &&
          parsed.accountantReport.reclassificationProposals[0]?.commissionedYear
            ? parsed.accountantReport.reclassificationProposals
            : defaultAcc.reclassificationProposals,
        buildingMergeProposal: {
          ...defaultAcc.buildingMergeProposal,
          ...(parsed.accountantReport.buildingMergeProposal || {}),
        },
        buildingMergeProposals:
          Array.isArray(parsed.accountantReport.buildingMergeProposals) &&
          parsed.accountantReport.buildingMergeProposals.length >= 3
            ? parsed.accountantReport.buildingMergeProposals
            : defaultAcc.buildingMergeProposals,
        equipmentSplitStudy: {
          ...defaultAcc.equipmentSplitStudy!,
          ...(parsed.accountantReport.equipmentSplitStudy || {}),
        },
      }
    : defaultAcc;

  return {
    ...DEFAULT_INVENTORY_DATA,
    ...parsed,
    meta: mergedMeta,
    categories: hydratedCategories,
    departments: hydratedDepartments,
    conditions: hydratedConditions,
    compliance: hydratedCompliance,
    variances: hydratedVariances,
    actions: hydratedActions,
    writeOffAssets: hydratedWriteOffAssets,
    transfers: Array.isArray(parsed.transfers)
      ? parsed.transfers
      : DEFAULT_INVENTORY_DATA.transfers,
    transferMeta: isLegacyMeta
      ? { ...DEFAULT_INVENTORY_DATA.transferMeta }
      : {
          ...DEFAULT_INVENTORY_DATA.transferMeta,
          ...(parsed.transferMeta || {}),
        },
    writeOffMeta: hydratedWriteOffMeta,
    speakerNotes: mergedNotes,
    accountantReport: hydratedAccountantReport,
    masterAssets: hydratedMasterAssets,
    masterAssetsAsOfDate:
      parsed.masterAssetsAsOfDate || DEFAULT_INVENTORY_DATA.masterAssetsAsOfDate,
    acceptanceActs: Array.isArray(parsed.acceptanceActs)
      ? parsed.acceptanceActs
      : DEFAULT_INVENTORY_DATA.acceptanceActs,
    defaultReceivingCommission: Array.isArray(parsed.defaultReceivingCommission)
      ? parsed.defaultReceivingCommission
      : DEFAULT_INVENTORY_DATA.defaultReceivingCommission,
  };
}

export function loadSavedSessions(): {
  sessions: InventorySession[];
  activeId: string;
} {
  try {
    const rawSessions = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (rawSessions) {
      const parsed = JSON.parse(rawSessions) as InventorySession[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hydrated = parsed.map((s) => ({
          ...s,
          data: hydrateReportData(s.data),
        }));
        const savedActive = localStorage.getItem(ACTIVE_SESSION_KEY);
        const validActive = hydrated.some((s) => s.id === savedActive)
          ? (savedActive as string)
          : hydrated[0].id;
        return { sessions: hydrated, activeId: validActive };
      }
    }

    // Migrate legacy single-session storage seamlessly
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    const initialData = legacyRaw
      ? hydrateReportData(JSON.parse(legacyRaw) as Partial<InventoryReportData>)
      : DEFAULT_INVENTORY_DATA;

    const initialSession: InventorySession = {
      id: 'session-2026-annual',
      name: '2026 оны жилийн эцсийн тооллого',
      periodType: 'Жилийн эцсийн тооллого',
      year: initialData.meta.fiscalYear || '2026',
      updatedAt: new Date().toISOString(),
      data: initialData,
    };

    return { sessions: [initialSession], activeId: initialSession.id };
  } catch {
    const fallback: InventorySession = {
      id: 'session-2026-annual',
      name: '2026 оны жилийн эцсийн тооллого',
      periodType: 'Жилийн эцсийн тооллого',
      year: '2026',
      updatedAt: new Date().toISOString(),
      data: DEFAULT_INVENTORY_DATA,
    };
    return { sessions: [fallback], activeId: fallback.id };
  }
}

export function persistSessions(
  sessions: InventorySession[],
  activeId: string
): boolean {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    localStorage.setItem(ACTIVE_SESSION_KEY, activeId);
    return true;
  } catch {
    return false;
  }
}

export function createNewSession(params: {
  name: string;
  periodType: InventoryPeriodType;
  year: string;
  baseData: InventoryReportData;
  startCleanLists: boolean;
}): InventorySession {
  const clonedData: InventoryReportData =
    typeof structuredClone === 'function'
      ? structuredClone(params.baseData)
      : (JSON.parse(JSON.stringify(params.baseData)) as InventoryReportData);
  clonedData.meta.fiscalYear = params.year;
  clonedData.meta.reportTitle = `${params.year} оны ${params.periodType.toLowerCase()} — Эргэлтийн бус хөрөнгийн тайлан`;

  if (params.startCleanLists) {
    clonedData.variances = [];
    clonedData.transfers = [];
    clonedData.writeOffAssets = [];
    clonedData.acceptanceActs = [];
    clonedData.departments = clonedData.departments.map((d) => ({
      ...d,
      countedCount: d.bookCount,
      varianceCount: 0,
    }));
  }

  return {
    id: `session-${Date.now()}`,
    name: params.name.trim() || `${params.year} · ${params.periodType}`,
    periodType: params.periodType,
    year: params.year,
    updatedAt: new Date().toISOString(),
    data: clonedData,
  };
}
