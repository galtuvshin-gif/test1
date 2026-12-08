export interface AssetCategoryRow {
  id: string;
  tehForm: string; // ж: ТӨХ-4, ТӨХ-5, ТӨХ-6, ТӨХ-7
  accountCode: string; // Дансны дугаар
  name: string;
  count: number;
  countedCount: number;
  originalCostMnt: number; // сая төгрөг
  accumulatedDepMnt: number; // сая төгрөг
  netBookValueMnt: number; // сая төгрөг
}

export type DepartmentGroupType = 'Цех' | 'Хэлтэс' | 'Алба';

export interface DepartmentRow {
  id: string;
  name: string;
  location: string;
  unitType?: DepartmentGroupType;
  bookCount: number;
  countedCount: number;
  totalValueMnt: number; // сая төгрөг
  normalPercent: number; // 0-100
  varianceCount: number;
}

export interface SubWorkingGroup {
  id: string;
  name: string;
  period: string;
  leader: string;
  secretary: string;
  memberCount: number;
}

export interface ConditionSegment {
  id: 'normal' | 'repair' | 'writeoff' | 'reserve';
  label: string;
  count: number;
  valueMnt: number; // сая төгрөг
  description: string;
}

export type VarianceType =
  | 'Илүүдэл (ТӨ-9)'
  | 'Дутагдал (ТӨ-10)'
  | 'Актлах санал'
  | 'Бүртгэлгүй / 2+ жил'
  | 'Маргаантай (ТӨ-11)';

export interface VarianceItem {
  id: string;
  assetCode: string;
  assetName: string;
  department: string;
  type: VarianceType;
  quantity: number;
  amountMnt: number; // сая төгрөг
  finding: string;
}

export type WriteOffDisposalMethod =
  | 'Шууд актлах / Устгах'
  | 'Худалдан борлуулах'
  | 'Сэлбэг, эд анги болгон ашиглах'
  | 'Хоёрдогч түүхий эд (хаягдал төмөр) болгох'
  | 'Хаягдал төмөр (БҮЦ)'
  | 'Сэлбэг болгон ашиглах'
  | 'Данснаас хасах / Устгах';

export type WriteOffAssetCategoryType =
  | 'Тоног төхөөрөмж'
  | 'Оффисын тоног төхөөрөмж'
  | 'Үйлдвэрийн тоног төхөөрөмж'
  | 'Компьютер, дагалдах хэрэгсэл'
  | 'Тээврийн хэрэгсэл, машин механизм'
  | 'Тээврийн хэрэгсэл'
  | 'Машин, механизм'
  | 'Барилга байгууламж'
  | 'Барилга'
  | 'Байгууламж'
  | 'Нийтийн эзэмшил'
  | 'Газар'
  | 'Дэд бүтэц, шугам сүлжээ'
  | 'Тавилга, эд хогшил'
  | 'Бусад хөрөнгө';

export interface WriteOffAssetItem {
  id: string;
  docNumber?: string;
  docDate?: string;
  accountName?: string;
  inventoryCode: string;
  stateRegCode?: string;
  registrationNo?: string;
  manufacturerCountry?: string;
  commissionedYear: string;
  unit?: string;
  name: string;
  department: string;
  quantity: number;
  originalCostMnt: number; // сая төгрөг
  accumulatedDepMnt?: number; // сая төгрөг
  netBookValueMnt: number; // сая төгрөг
  reason: string;
  photoDataUrl?: string;
  photoDataUrl2?: string;
  photos?: string[];
  disposalMethod?: WriteOffDisposalMethod;
  technicalStatus?: string;
  assetCategoryType?: WriteOffAssetCategoryType;
  departmentLeader?: string;
  custodianName?: string;
  engineerName?: string;
  attachmentsNote?: string;
}

export type TransferStatus = 'Батлагдсан' | 'Хүлээлгэн өгсөн' | 'Хянагдаж буй';

export type TransferFormType =
  | 'ҮХ-4 Дотоод шилжүүлэг'
  | 'ҮХ-4 Салбар / Уурхай шилжүүлэг'
  | 'ҮХ-1 Хүлээн авах, шилжүүлэх'
  | 'ҮХ-2 Өргөтгөл, их засвар';

export interface AssetTransferItem {
  id: string;
  formType?: TransferFormType;
  transferDocNo: string;
  transferDate: string;
  assetCode: string;
  registrationNo?: string;
  manufacturerCountry?: string;
  commissionedDate?: string;
  dossierNo?: string;
  lastDepDate?: string;
  assetName: string;
  fromDepartment: string;
  toDepartment: string;
  fromDeptHead?: string;
  toDeptHead?: string;
  fromCustodian: string;
  toCustodian: string;
  fromAccountant?: string;
  toAccountant?: string;
  toStorekeeper?: string;
  quantity: number;
  originalCostMnt: number; // сая төгрөг
  accumulatedDepMnt: number; // сая төгрөг
  netBookValueMnt: number; // сая төгрөг
  reason: string;
  conditionNote?: string;
  conclusionNote?: string;
  attachmentsNote?: string;
  // Extra fields for НХМаягт ҮХ-2 (Өргөтгөл, сайжруулалт, их засвар)
  repairStartDate?: string;
  repairEndDate?: string;
  repairDays?: number;
  repairType?: string;
  trialPeriod?: string;
  extendedUsefulLife?: string;
  plannedUpgradeCost?: number;
  actualUpgradeCost?: number;
  plannedImprovementCost?: number;
  actualImprovementCost?: number;
  plannedOverhaulCost?: number;
  actualOverhaulCost?: number;
  status: TransferStatus;
  photoDataUrl?: string;
  photoDataUrl2?: string;
  photos?: string[];
}

export interface TransferProposalMeta {
  docTitle: string;
  orderRef: string;
  preparedDate: string;
  summaryNote: string;
}

export interface WriteOffProposalMeta {
  councilName: string;
  councilDate: string;
  orderRef: string;
  proposalSummary: string;
}

export interface ActionItem {
  id: string;
  title: string;
  detail: string;
  responsible: string;
  deadline: string;
}

export interface ComplianceCheck {
  id: string;
  label: string;
  formRef: string;
  statusText: string;
  percent: number;
}

export interface ReportMetadata {
  companyName: string;
  plantScope: string;
  website: string;
  reportTitle: string;
  reportSubtitle: string;
  fiscalYear: string;
  inventoryPeriod: string;
  orderNumber: string;
  orderDate: string;
  commissionChair: string;
  commissionSecretary: string;
  chiefAccountant: string;
  plantDirector: string;
  storekeeperName: string;
  storekeeperTitle: string;
  presentedDate: string;
  methodologyNote: string;
  executiveSummary: string;
  closingConclusion: string;
}

export type MasterAssetUnit = 'Ширхэг' | 'Ком' | 'Метр';

export interface MasterAssetItem {
  id: string;
  rowNo: number;
  category?: string;
  locationRaw: string;
  departmentName: string;
  accountCode: string;
  assetId: string;
  assetCode: string;
  stateFinCode: string;
  name: string;
  commissionedDate: string;
  custodian: string;
  unit: MasterAssetUnit;
  bookQty: number;
  countedQty: number;
  originalCostMnt: number;
  accumulatedDepMnt: number;
  netBookValueMnt: number;
  note?: string;
  photoDataUrl?: string;
  photoDataUrl2?: string;
  photos?: string[];
}

export interface MovementStatementRow {
  id: string;
  label: string;
  quantity: number;
  amountMnt: number; // яг төгрөгөөр
  isSummary?: boolean;
  isNegative?: boolean;
}

export interface ExecutionScheduleRow {
  id: string;
  category: string;
  period: string;
  qrRate: number;
  photoRate: number;
}

export interface ReclassificationProposalItem {
  id: string;
  assetName: string;
  commissionedYear?: string;
  areaSqm?: number;
  netBookValueMnt?: number;
  fromAccount: string;
  toAccount: string;
  note: string;
}

export interface BuildingMergeProposalItem {
  id: string;
  assetName: string;
  accountCategory?: string;
  location?: string;
  newRegCode?: string;
  oldRegCode?: string;
  assetNumber?: string;
  areaSqm?: number;
  commissionedDate: string;
  originalCostMnt: number;
  accumulatedDepMnt: number;
  netBookValueMnt: number;
  targetAsset: string;
  note: string;
}

export interface AccountantReportData {
  legalBasis: string;
  purpose: string;
  cutoffDate: string;
  commissionCount: number;
  commissionAttachment: string;
  accountClassifications: string[];
  inventoryTasks: string[];
  movementRows: MovementStatementRow[];
  movementNote: string;
  balanceSheet: {
    asOfDate: string;
    totalQty: number;
    originalCostMnt: number;
    accumulatedDepMnt: number;
    netBookValueMnt: number;
  };
  executionSchedule: ExecutionScheduleRow[];
  reconciliation: {
    accountTypesCount: number;
    bookQty: number;
    bookCostMnt: number;
    countedQty: number;
    countedCostMnt: number;
    disputedCount: number;
    disputedOrigCostMnt: number;
    disputedNetBookValueMnt: number;
    unregisteredCount: number;
    reconcileNote: string;
  };
  zeroNbvStudy: {
    totalQty: number;
    qtySharePct: number;
    originalCostMnt: number;
    costSharePct: number;
    yearRange: string;
    departmentsCovered: string[];
    continuedUseQty: number;
    continuedUseNote: string;
    repairableQty: number;
    repairableNote: string;
    writeOffQty: number;
    writeOffCostMnt: number;
    writeOff2025Qty: number;
    writeOff2025CostMnt: number;
    writeOff2026Qty: number;
    writeOff2026CostMnt: number;
  };
  reclassificationProposals: ReclassificationProposalItem[];
  buildingMergeProposal: BuildingMergeProposalItem;
  buildingMergeProposals?: BuildingMergeProposalItem[];
  equipmentSplitStudy?: {
    title: string;
    summary: string;
  };
}

export type AcceptanceActKind =
  | 'Үндсэн хөрөнгө'
  | 'Хөдлөх / Техник'
  | 'Их засвар / Тоног'
  | 'Дотоод үйлдвэрлэл'
  | 'Хаягдал төмөр / Түүхий эд';

export type AcceptanceActStatus =
  | 'Орлогод авсан'
  | 'Огноо дутуу / Бэлтгэж буй'
  | 'Батлагдсан';

export interface AcceptanceLineItem {
  id: string;
  name: string;
  code?: string;
  unit: string;
  quantity: number;
  unitPriceMnt: number;
  totalPriceMnt: number;
  receivedQuantity?: number;
  receivedAmountMnt?: number;
  varianceQuantity?: number;
  varianceAmountMnt?: number;
  defectQuantity?: number;
  defectAmountMnt?: number;
}

export interface AcceptanceCommissionMember {
  id: string;
  roleTitle: string;
  name: string;
  section?: 'reviewed' | 'member';
}

export interface AssetAcceptanceActItem {
  id: string;
  actNo: string;
  actDate: string;
  fiscalYear: string;
  kind: AcceptanceActKind;
  department: string;
  receiveLocation: string;
  supplierName: string;
  carrierOrg?: string;
  carrierName?: string;
  contractNo: string;
  contractDate: string;
  contractTitle: string;
  purposeSummary: string;
  arrivedDate: string;
  capitalizeDate: string;
  conclusionText: string;
  commissionDecisionBm1?: string;
  vatNote?: string;
  declaredTotalMnt: number;
  items: AcceptanceLineItem[];
  reviewedByEngineerTitle: string;
  reviewedByEngineerName: string;
  approvedByTitle: string;
  approvedByName: string;
  checkedEngineerName?: string;
  receivedByName?: string;
  commissionMembers: AcceptanceCommissionMember[];
  status: AcceptanceActStatus;
  rawTextNote?: string;
  photoDataUrl?: string;
  photoDataUrl2?: string;
  photos?: string[];
}

export interface InventoryReportData {
  meta: ReportMetadata;
  subGroups: SubWorkingGroup[];
  categories: AssetCategoryRow[];
  departments: DepartmentRow[];
  conditions: ConditionSegment[];
  compliance: ComplianceCheck[];
  variances: VarianceItem[];
  writeOffAssets: WriteOffAssetItem[];
  transfers: AssetTransferItem[];
  acceptanceActs?: AssetAcceptanceActItem[];
  defaultReceivingCommission?: AcceptanceCommissionMember[];
  transferMeta: TransferProposalMeta;
  writeOffMeta: WriteOffProposalMeta;
  actions: ActionItem[];
  speakerNotes: Record<number, string>;
  accountantReport?: AccountantReportData;
  masterAssets?: MasterAssetItem[];
  masterAssetsAsOfDate?: string;
}

export interface SlideDefinition {
  index: number;
  code: string;
  title: string;
  subtitle: string;
}

export type InventoryPeriodType =
  | 'Жилийн эцсийн тооллого'
  | 'Хагас жилийн тооллого'
  | 'Улирлын / Завсрын тооллого'
  | 'Эд хариуцагч хүлээлцэх тооллого'
  | 'Гэнэтийн шалгалт / Тооллого';

export interface InventorySession {
  id: string;
  name: string;
  periodType: InventoryPeriodType;
  year: string;
  updatedAt: string;
  data: InventoryReportData;
}
