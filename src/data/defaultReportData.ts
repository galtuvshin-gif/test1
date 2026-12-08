import {
  AccountantReportData,
  ExecutionScheduleRow,
  InventoryReportData,
  SlideDefinition,
  SubWorkingGroup,
} from '../types/inventory';
import {
  MASTER_ASSETS_2026_10_31,
  MASTER_ASSETS_AS_OF,
} from './masterAssets2026';
import { DEFAULT_WRITEOFF_ASSETS_2026 } from './defaultWriteOffAssets2026';
import { DEFAULT_ACCEPTANCE_ACTS_2026 } from './defaultAcceptanceActs2026';

export const DMP_IMAGES = {
  logoWhite: '/src/assets/images/dmp_logo_white.png',
  logoColor: '/assets/aistudio/1-e1776759142962_b4b2004b.png',
  steelHero: '/src/assets/images/dmp_furnace_real.jpg',
  billets: '/src/assets/images/dmp_billets_real.jpg',
  rebarProduct: '/src/assets/images/dmp_rebar_real.jpg',
} as const;

export const SLIDES_META: SlideDefinition[] = [
  { index: 0, code: '01', title: 'Нүүр хуудас', subtitle: '2026.10.31 тасалбар · №А/551' },
  { index: 1, code: '02', title: 'Эрх зүйн үндэслэл, Зорилго', subtitle: 'Бүлэг 1–2 · 12 ангилал' },
  { index: 2, code: '03', title: 'Комиссын бүрэлдэхүүн (Хавсралт 1)', subtitle: '5 ажлын хэсэг · 41 гишүүн' },
  { index: 3, code: '04', title: 'Хөрөнгийн хөдөлгөөн, Баланс', subtitle: 'Бүлэг 3.1 · +4.82% · 141.35Т' },
  { index: 4, code: '05', title: 'ТӨХ-4..7 Ангиллын нэгдсэн дүн', subtitle: 'Анхны өртөг · Элэгдэл · NBV' },
  { index: 5, code: '06', title: 'Цех, Хэлтэс, Албаны үр дүн', subtitle: '3 бүлэг · 10 цех, нэгж' },
  { index: 6, code: '07', title: 'Биет тооллого ба Дансны тулгалт', subtitle: 'Бүлэг 4.1 · 9 данс · 99.97%' },
  { index: 7, code: '08', title: 'Бүртгэлийн зөрүү (ТӨ-11, ТӨ-9)', subtitle: 'Бүлэг 4.2 · Дутагдал 2 · Илүү 1' },
  { index: 8, code: '09', title: 'Үлдэх өртөггүй хөрөнгө (5.1)', subtitle: '100% элэгдсэн · 12,683.33' },
  { index: 9, code: '10', title: 'Ашиглалтын үнэлгээ ба ТӨ-12 (5.2)', subtitle: '3 бүлэг · Данснаас хасах 407 ш' },
  { index: 10, code: '11', title: 'Данснаас хасах хөрөнгө (ТӨ-12)', subtitle: 'Жагсаалт ба Фото баримт' },
  { index: 11, code: '12', title: 'Дансны ангилал ба Нэгтгэл (6.1–6.2)', subtitle: 'Ангилал 3 · Нэгтгэл 3 хөрөнгө' },
  { index: 12, code: '13', title: 'Дүгнэлт, Санал (6.3) ба Арга хэмжээ', subtitle: 'Бүрэлдэхүүн судалгаа · 4 алхам' },
  { index: 13, code: '14', title: 'Нэгдсэн дүгнэлт, Баталгаажуулалт', subtitle: 'С.Халиун · Г.Мөнгөнцоож' },
];

export const DEFAULT_ACCOUNTANT_REPORT: AccountantReportData = {
  legalBasis:
    'Монгол Улсын Нягтлан бодох бүртгэлийн тухай хууль, Төрийн болон орон нутгийн өмчийн тухай хууль, холбогдох дүрэм, журам, байгууллагын нягтлан бодох бүртгэлийн бодлогын баримт бичиг болон Дархан төмөрлөгийн үйлдвэр ХХК-ийн гүйцэтгэх захирлын 2026-11-04-ний өдрийн №А/551 тоот тушаал.',
  purpose:
    'Байгууллагын эзэмшил, ашиглалтад байгаа хөрөнгийн бодит оршин байгаа байдал, тоо хэмжээ, бүртгэл, байршил, ашиглалт, хадгалалт хамгаалалт, эд хариуцагчийн мэдээллийг нягтлан бодох бүртгэлтэй тулган баталгаажуулах, илэрсэн зөрчил дутагдлыг тодорхойлох, цаашид ашиглах боломжгүй хөрөнгийн талаар санал боловсруулж, хөрөнгийн бүртгэл, тайлагналын үнэн зөв байдлыг хангахад оршино.',
  cutoffDate: '2026 оны 10 дугаар сарын 31',
  commissionCount: 41,
  commissionAttachment: 'Хавсралт 1 (Цех, нэгжийн удирдлага, ИТА, тооцооны болон хөрөнгийн бүртгэлийн ажилтнууд)',
  accountClassifications: [
    'Барилга',
    'Байгууламж',
    'Нийтийн эзэмшил',
    'Газар',
    'Тээврийн хэрэгсэл',
    'Машин, механизм',
    'Машин, тоног төхөөрөмж',
    'Дэд бүтэц, шугам сүлжээ',
    'Тавилга, эд хогшил',
    'Оффисын тоног төхөөрөмж',
    'Компьютер, дагалдах хэрэгсэл',
    'Бусад хөрөнгө',
  ],
  inventoryTasks: [
    'Хөрөнгийн биет байдлыг газар дээр нь шалгаж, бүртгэлийн мэдээлэлтэй тулгах',
    'Хөрөнгийн нэр төрөл, код, тоо хэмжээ, байршил, эд хариуцагчийг баталгаажуулах',
    'Хөрөнгийн ашиглалт, техникийн байдлыг тодорхойлох',
    'Хөрөнгө тус бүрд QR код байршуулж, цахим бүртгэлтэй уялдуулах',
    'Хөрөнгийн бодит зураг авалт хийж, холбогдох баримт бичгийг бүрдүүлэх',
    'Ашиглалтын шаардлага хангахгүй, цаашид ашиглах боломжгүй хөрөнгийг судалж, актлах санал боловсруулах',
  ],
  movementRows: [
    { id: 'mv-1', label: '2026 оны эхний үлдэгдэл', quantity: 34832.83, amountMnt: 134857351855.05, isSummary: true },
    { id: 'mv-2', label: 'Худалдан авалтаар нэмэгдсэн', quantity: 70, amountMnt: 5423473995.5 },
    { id: 'mv-3', label: 'Их засвар, капиталжуулалтаар нэмэгдсэн', quantity: 10, amountMnt: 742413799.34 },
    { id: 'mv-4', label: 'Салбар хооронд шилжин ирсэн', quantity: 40, amountMnt: 415488014.2 },
    { id: 'mv-5', label: 'Нийт нэмэгдсэн', quantity: 120, amountMnt: 6581375809.04, isSummary: true },
    { id: 'mv-6', label: 'Салбар хооронд шилжин явсан', quantity: -13, amountMnt: -84570594.23, isNegative: true },
    { id: 'mv-7', label: 'Цэвэр өсөлт (+4.82%)', quantity: 107, amountMnt: 6496805214.81, isSummary: true },
    { id: 'mv-8', label: '2026.10.31-ний үлдэгдэл', quantity: 34939.83, amountMnt: 141354157069.86, isSummary: true },
  ],
  movementNote:
    'Тайлант хугацаанд салбар хооронд шилжүүлэн 13 ширхэг (84.57 сая ₮) хасагдаж, нэмэгдэл-хасагдлын зөрүүгээр үндсэн хөрөнгийн өртөг 6,496.81 сая ₮ буюу оны эхнээс +4.82% цэвэр өсөв.',
  balanceSheet: {
    asOfDate: '2026.10.31',
    totalQty: 34939.83,
    originalCostMnt: 141354157069.86,
    accumulatedDepMnt: 100049605543.09,
    netBookValueMnt: 41304551526.77,
  },
  executionSchedule: [
    { id: 'ex-1', category: 'Машин, тоног төхөөрөмж', period: '11.09–11.18', qrRate: 100, photoRate: 100 },
    { id: 'ex-2', category: 'Тавилга, эд хогшил', period: '11.10–11.20', qrRate: 100, photoRate: 100 },
    { id: 'ex-3', category: 'Компьютер, дагалдах хэрэгсэл', period: '11.16–11.20', qrRate: 100, photoRate: 100 },
    { id: 'ex-4', category: 'Тээврийн хэрэгсэл, машин механизм', period: '11.08–11.17', qrRate: 100, photoRate: 100 },
    { id: 'ex-5', category: 'Барилга, байгууламж, нийтийн эзэмшил, газар', period: '11.02–11.25', qrRate: 100, photoRate: 100 },
  ],
  reconciliation: {
    accountTypesCount: 9,
    bookQty: 34939.83,
    bookCostMnt: 141354157069.86,
    countedQty: 34937.83,
    countedCostMnt: 141314335352.34,
    disputedCount: 2,
    disputedOrigCostMnt: 39821717.52,
    disputedNetBookValueMnt: 24995640.74,
    unregisteredCount: 1,
    reconcileNote:
      'Нийт 9 төрлийн үндсэн хөрөнгийн дансаар 34,939.83 тоо хэмжээ, 141,354,157,069.86 ₮-өөс 34,937.83 тоо хэмжээ, 141,314,335,352.34 ₮ (99.97%) биетээр тоологдсон.',
  },
  zeroNbvStudy: {
    totalQty: 12683.33,
    qtySharePct: 36.3,
    originalCostMnt: 31808458338.15,
    costSharePct: 22.5,
    yearRange: '1993–2020 он',
    departmentsCovered: ['УБТБТ', 'ТБЦ', 'БҮЦ', 'ЦҮЦ', 'ҮШСЦ', 'ЦА', 'ЗҮА', 'ЧХХ', 'ЛСТ', 'ГҮ-УД'],
    continuedUseQty: 12202.33,
    continuedUseNote:
      'Нийт 12,276.33 ш (12,202.33 хэвийн + 74 засварлах) ашиглагдах хөрөнгийг анхны өртөг, элэгдэлд өөрчлөлт оруулахгүй тэг үлдэгдэлтэй бүртгэнэ.',
    repairableQty: 74,
    repairableNote:
      'Тодорхой засвар үйлчилгээ хийснээр ашиглах боломжтой тул засварын зардал болон үр өгөөжийг тооцож шийдвэрлэнэ.',
    writeOffQty: 407,
    writeOffCostMnt: 5283585758.09,
    writeOff2025Qty: 159,
    writeOff2025CostMnt: 4631959827.01,
    writeOff2026Qty: 248,
    writeOff2026CostMnt: 651625931.08,
  },
  reclassificationProposals: [
    {
      id: 'rc-1',
      assetName: 'Вагон пүүний барилга',
      commissionedYear: '2002 он',
      areaSqm: 4,
      netBookValueMnt: 3689565.0,
      fromAccount: 'Барилга',
      toAccount: 'Байгууламж',
      note: '2002 он · 4 м² · Одоогийн өртөг: 3,689,565.00 ₮',
    },
    {
      id: 'rc-2',
      assetName: 'Пүүний байшин, зам',
      commissionedYear: '2004 он',
      areaSqm: 8,
      netBookValueMnt: 1772784.2,
      fromAccount: 'Барилга',
      toAccount: 'Байгууламж',
      note: '2004 он · 8 м² · Одоогийн өртөг: 1,772,784.20 ₮',
    },
    {
      id: 'rc-3',
      assetName: 'Гадна цэвэрлэх сан',
      commissionedYear: '2002 он',
      netBookValueMnt: 55833907.0,
      fromAccount: 'Барилга',
      toAccount: 'Байгууламж',
      note: '2002 он · Инженерийн байгууламж · Одоогийн өртөг: 55,833,907.00 ₮',
    },
  ],
  buildingMergeProposal: {
    id: 'merge-1',
    assetName: 'ЦҮЦ-ийн өргөтгөлийн барилга',
    accountCategory: 'Барилга',
    areaSqm: 144,
    commissionedDate: '2007.12.31',
    originalCostMnt: 119620224.0,
    accumulatedDepMnt: 74126483.13,
    netBookValueMnt: 45493740.87,
    targetAsset: 'ЦҮЦ-ийн үндсэн барилга',
    note: 'Тус өргөтгөл нь бие даасан барилга бус ЦҮЦ-ийн үндсэн барилгын үргэлжлэл тул анхны болон үлдэгдэл өртгийг ЦҮЦ-ийн үндсэн барилгад нэмж нэгтгэн бүртгэх саналтай.',
  },
  buildingMergeProposals: [
    {
      id: 'merge-1',
      assetName: 'ЦҮЦ-ийн өргөтгөлийн барилга',
      accountCategory: 'Барилга',
      areaSqm: 144,
      commissionedDate: '2007.12.31',
      originalCostMnt: 119620224.0,
      accumulatedDepMnt: 74126483.13,
      netBookValueMnt: 45493740.87,
      targetAsset: 'ЦҮЦ-ийн үндсэн барилга',
      note: '144 м² өргөтгөл нь бие даасан барилга бус тул үндсэн барилгатай нэгтгэх',
    },
    {
      id: 'merge-2',
      assetName: 'Гардерийн суурь',
      accountCategory: 'Байгууламж',
      commissionedDate: '2006.10.31',
      originalCostMnt: 1984187.0,
      accumulatedDepMnt: 992229.03,
      netBookValueMnt: 991957.97,
      targetAsset: 'ҮШСЦ Хөргөх цамхаг 1-р сан /Шинэ/',
      note: 'Байгууламж дансанд тусад нь бүртгэгдсэн тул Хөргөх цамхаг 1-р сан /Шинэ/-тэй нэгтгэх',
    },
    {
      id: 'merge-3',
      assetName: 'Хүчилтөрөгчийн барилгын суурь (KZO-50 станц)',
      accountCategory: 'Барилга',
      location: 'ҮШСЦ - Хүчилтөрөгч-1 станц',
      newRegCode: 'BR-0-10-220630-00877640',
      oldRegCode: '10131001-2',
      assetNumber: '1-001ҮБ36',
      commissionedDate: '2008.12.31',
      originalCostMnt: 6705927.09,
      accumulatedDepMnt: 2989903.98,
      netBookValueMnt: 3716023.11,
      targetAsset: 'ҮШСЦ Хүчилтөрөгч станц-3 барилга (KZO-50 станц) (ДҮ)',
      note: 'Барилга дансанд тусад нь бүртгэгдсэн суурийг (1-001ҮБ36) KZO-50 станц барилгатай нэгтгэх',
    },
  ],
  equipmentSplitStudy: {
    title: '6.3 (ГУРАВ) · Бүрэлдэхүүн хэсгээр салгаж бүртгэсэн асуудлыг судлах',
    summary:
      'Нэг иж бүрэн тоног төхөөрөмжийг бүрэлдэхүүн хэсгээр салгаж бүртгэсэн эсэхийг техникийн паспорт, зураг төсөл, ашиглалтын заавар, гэрээ ба үнэлгээнд тулгуурлан шалгаж, бие даан ажиллах эсэхийг тодорхойлон дараагийн шатанд нэгтгэх/залруулах санал боловсруулна.',
  },
};

export const DEFAULT_INVENTORY_DATA: InventoryReportData = {
  meta: {
    companyName: '“ДАРХАНЫ ТӨМӨРЛӨГИЙН ҮЙЛДВЭР” ХХК',
    plantScope: 'ГАНГИЙН ҮЙЛДВЭР · ҮНДСЭН ХӨРӨНГИЙН ТООЛЛОГО',
    website: 'www.dmp.mn',
    reportTitle: '2026 ОНЫ ЖИЛИЙН ЭЦСИЙН ҮНДСЭН ХӨРӨНГИЙН ТООЛЛОГЫН ТАЙЛАН',
    reportSubtitle: 'НББ-ийн 2026.10.31-ний тасалбар үлдэгдлээр · №А/551 тушаал',
    fiscalYear: '2026',
    inventoryPeriod: '2026.11.02 – 2026.11.25',
    orderNumber: '№А/551',
    orderDate: '2026.11.04',
    commissionChair: 'Г.Мөнгөнцоож (Тооллогын комиссын ахлах)',
    commissionSecretary: 'С.Халиун (Тооллогын нарийн бичиг)',
    chiefAccountant: 'С.Халиун (Үндсэн хөрөнгийн нягтлан бодогч)',
    plantDirector: 'Г.Мөнгөнцоож (Гангийн үйлдвэрийн дарга)',
    storekeeperName: 'С.Халиун',
    storekeeperTitle: 'Тооллогын нарийн бичиг',
    presentedDate: '2026 оны 11 дүгээр сарын 30-ний өдөр',
    methodologyNote:
      'Монгол Улсын Нягтлан бодох бүртгэлийн тухай хууль, Төрийн болон орон нутгийн өмчийн тухай хууль, байгууллагын НББ-ийн бодлогын баримт бичиг болон №А/551 тушаалын дагуу 2026.10.31-ний өдрийн үлдэгдлээр тасалбар болгон 12 ангилал, цех нэгжийн харьяаллаар 41 хүний бүрэлдэхүүнтэй комисс биетээр шалгаж QR код, зураг авалт 100% гүйцэтгэв.',
    executiveSummary:
      '2026 оны 10 дугаар сарын 31-ний өдрийн байдлаар бүртгэлтэй 9 төрлийн дансны 34,939.83 тоо хэмжээ бүхий 141,354,157,069.86 ₮ анхны өртөгтэй үндсэн хөрөнгөөс тооллогын явцад 34,937.83 тоо хэмжээ, 141,314,335,352.34 ₮ (99.97%) хөрөнгө биетээр тоологдож баталгаажлаа.',
    closingConclusion:
      'Гангийн үйлдвэрийн 2026 оны жилийн эцсийн тооллого №А/551 тушаалын хугацаанд амжилттай дууслаа. ТӨ-11 зөрүүтэй 2 хөрөнгө (39.82 сая ₮), ТӨ-9 Приусс 30, актлах саналтай 407 ш хөрөнгө (5,283.59 сая ₮), ангилал залруулах 3 хөрөнгө (61.30 сая ₮), үндсэн барилгад нэгтгэх 3 өргөтгөл/суурь (50.20 сая ₮ NBV) болон салгаж бүртгэсэн тоног төхөөрөмжийн судалгааг танилцуулав.',
  },
  subGroups: [
    {
      id: 'sg-1',
      name: 'Нийтийн эзэмшил, Барилга байгууламж, Газар',
      period: '2026.11.02–11.25',
      leader: 'Г.Өнөрсайхан (ЧХХ, Ахлах инж.)',
      secretary: 'Г.Халиун (ТБЦ, Тооцоологч)',
      memberCount: 5,
    },
    {
      id: 'sg-2',
      name: 'Тээврийн хэрэгсэл, машин механизм',
      period: '2026.11.08–11.17',
      leader: 'Х.Эрдэнэбүрэн (АТА, Дарга)',
      secretary: 'Э.Идэрмаа (АТА, Тооцоологч)',
      memberCount: 6,
    },
    {
      id: 'sg-3',
      name: 'Машин, тоног төхөөрөмж',
      period: '2026.11.09–11.18',
      leader: 'Э.Мэргэнбаатар (ЦҮЦ, Дарга)',
      secretary: 'Б.Нандинцэцэг (АТА, Мэргэжилтэн)',
      memberCount: 15,
    },
    {
      id: 'sg-4',
      name: 'Тавилга, эд хогшил',
      period: '2026.11.10–11.20',
      leader: 'Т.Мөнхжаргал (ҮШСЦ, Дарга)',
      secretary: 'Ч.Баттулга (ЛСТ, Инженер)',
      memberCount: 10,
    },
    {
      id: 'sg-5',
      name: 'Компьютер, дагалдах хэрэгсэл (Оффисын ТТ)',
      period: '2026.11.16–11.20',
      leader: 'Х.Баттөр (ТБЦ, Дарга)',
      secretary: 'С.Халиун (Комиссын нарийн бичиг)',
      memberCount: 5,
    },
  ],
  categories: [
    {
      id: 'cat-1',
      tehForm: 'ТӨХ-4',
      accountCode: '1501-01',
      name: 'Барилга, байгууламж, нийтийн эзэмшил, газар',
      count: 342,
      countedCount: 340,
      originalCostMnt: 28450.2,
      accumulatedDepMnt: 14210.4,
      netBookValueMnt: 14239.8,
    },
    {
      id: 'cat-2',
      tehForm: 'ТӨХ-5',
      accountCode: '1503-01',
      name: 'Машин, үйлдвэрлэлийн тоног төхөөрөмж',
      count: 26840.83,
      countedCount: 26840.83,
      originalCostMnt: 96420.5,
      accumulatedDepMnt: 73840.2,
      netBookValueMnt: 22580.3,
    },
    {
      id: 'cat-3',
      tehForm: 'ТӨХ-6',
      accountCode: '1504-01',
      name: 'Тээврийн хэрэгсэл, машин механизм',
      count: 684,
      countedCount: 684,
      originalCostMnt: 11850.6,
      accumulatedDepMnt: 8620.1,
      netBookValueMnt: 3230.5,
    },
    {
      id: 'cat-4',
      tehForm: 'ТӨХ-7',
      accountCode: '1505-01',
      name: 'Тавилга, эд хогшил',
      count: 4215,
      countedCount: 4215,
      originalCostMnt: 2140.4,
      accumulatedDepMnt: 1680.2,
      netBookValueMnt: 460.2,
    },
    {
      id: 'cat-5',
      tehForm: 'ТӨХ-7',
      accountCode: '1506-01',
      name: 'Оффисын тоног төхөөрөмж, компьютер, дагалдах',
      count: 2858,
      countedCount: 2858,
      originalCostMnt: 2492.46,
      accumulatedDepMnt: 1698.71,
      netBookValueMnt: 793.75,
    },
  ],
  departments: [
    {
      id: 'dep-1',
      name: 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
      location: 'Хайлуулах, тасралтгүй цутгах хэсэг',
      unitType: 'Цех',
      bookCount: 8940,
      countedCount: 8940,
      totalValueMnt: 56420.5,
      normalPercent: 94.2,
      varianceCount: 0,
    },
    {
      id: 'dep-2',
      name: 'Цувимал үйлдвэрлэх цех (ЦҮЦ)',
      location: 'Цувих шугам, бүтээгдэхүүн гаргалт',
      unitType: 'Цех',
      bookCount: 7820,
      countedCount: 7820,
      totalValueMnt: 44180.4,
      normalPercent: 95.1,
      varianceCount: 0,
    },
    {
      id: 'dep-3',
      name: 'Төмөр бэлтэх цех (ТБЦ)',
      location: 'Хаягдал төмөр ангилах, бэлтгэх талбай',
      unitType: 'Цех',
      bookCount: 3840.83,
      countedCount: 3840.83,
      totalValueMnt: 10240.8,
      normalPercent: 91.8,
      varianceCount: 0,
    },
    {
      id: 'dep-4',
      name: 'Үйлдвэрийн шугам сүлжээний цех (ҮШСЦ)',
      location: 'Дулаан, ус, хийн шугам сүлжээ',
      unitType: 'Цех',
      bookCount: 4120,
      countedCount: 4118,
      totalValueMnt: 11420.6,
      normalPercent: 92.6,
      varianceCount: 2,
    },
    {
      id: 'dep-5',
      name: 'Цахилгааны алба (ЦА)',
      location: 'Дэд станц, эрчим хүчний хангамж',
      unitType: 'Алба',
      bookCount: 2650,
      countedCount: 2650,
      totalValueMnt: 5620.3,
      normalPercent: 93.4,
      varianceCount: 0,
    },
    {
      id: 'dep-6',
      name: 'Авто тээврийн алба (АТА)',
      location: 'Авто тээвэр, өргөх механизм',
      unitType: 'Алба',
      bookCount: 1940,
      countedCount: 1940,
      totalValueMnt: 6410.5,
      normalPercent: 90.2,
      varianceCount: 0,
    },
    {
      id: 'dep-7',
      name: 'Засвар үйлчилгээний алба (ЗҮА)',
      location: 'Механик засвар, сэлбэг бэлтгэл',
      unitType: 'Алба',
      bookCount: 1860,
      countedCount: 1860,
      totalValueMnt: 3120.4,
      normalPercent: 91.0,
      varianceCount: 0,
    },
    {
      id: 'dep-8',
      name: 'Лаборатори (ЛСТ)',
      location: 'Хими, механикийн сорилт шинжилгээ',
      unitType: 'Хэлтэс',
      bookCount: 1420,
      countedCount: 1420,
      totalValueMnt: 1850.2,
      normalPercent: 96.4,
      varianceCount: 0,
    },
    {
      id: 'dep-9',
      name: 'Чанар хяналтын хэлтэс (ЧХХ)',
      location: 'Түүхий эд, бэлэн бүтээгдэхүүний хяналт',
      unitType: 'Хэлтэс',
      bookCount: 1090,
      countedCount: 1090,
      totalValueMnt: 990.1,
      normalPercent: 97.2,
      varianceCount: 0,
    },
    {
      id: 'dep-10',
      name: 'Гангийн үйлдвэрийн удирдлага (ГҮ-УД)',
      location: 'Үйлдвэрийн захиргаа, удирдлагын байр',
      unitType: 'Хэлтэс',
      bookCount: 1259,
      countedCount: 1259,
      totalValueMnt: 1100.36,
      normalPercent: 96.8,
      varianceCount: 1,
    },
  ],
  conditions: [
    {
      id: 'normal',
      label: 'Үлдэгдэл өртөгтэй + хэвийн ашиглагдаж буй',
      count: 22256.5,
      valueMnt: 109545.7,
      description: 'Үлдэгдэл өртөгтэй (109,545.70 сая ₮ анхны өртөгтэй), үйлдвэрлэлд хэвийн ашиглагдаж буй',
    },
    {
      id: 'reserve',
      label: 'Үлдэх өртөггүй — Үйлдвэрлэлд үргэлжлэх',
      count: 12202.33,
      valueMnt: 26524.87,
      description: '100% элэгдсэн боловч техник-үйлдвэрлэлийн шаардлага ханган хэвийн ашиглагдаж байгаа',
    },
    {
      id: 'repair',
      label: 'Засвар үйлчилгээ хийж ашиглах боломжтой',
      count: 74,
      valueMnt: 0,
      description: 'Засварын зардал ба үр өгөөжийг тооцон сэргээж ашиглах боломжтой (үлдэх өртөггүй)',
    },
    {
      id: 'writeoff',
      label: 'Актлах саналтай хөрөнгө (ТӨ-12)',
      count: 407,
      valueMnt: 5283.59,
      description: '2025 он 159 ш (4,631.96 сая ₮) + 2026 он 248 ш (651.63 сая ₮) = 5,283,585,758.09 ₮',
    },
  ],
  compliance: [
    {
      id: 'comp-1',
      label: 'Машин, тоног төхөөрөмж',
      formRef: 'Тооллогын хугацаа: 11.09–11.18',
      statusText: 'QR код наалт 100% · Зураг авалт, баримт бүрдүүлэлт 100%',
      percent: 100.0,
    },
    {
      id: 'comp-2',
      label: 'Тавилга, эд хогшил',
      formRef: 'Тооллогын хугацаа: 11.10–11.20',
      statusText: 'QR код наалт 100% · Зураг авалт, баримт бүрдүүлэлт 100%',
      percent: 100.0,
    },
    {
      id: 'comp-3',
      label: 'Компьютер, дагалдах хэрэгсэл',
      formRef: 'Тооллогын хугацаа: 11.16–11.20',
      statusText: 'QR код наалт 100% · Зураг авалт, баримт бүрдүүлэлт 100%',
      percent: 100.0,
    },
    {
      id: 'comp-4',
      label: 'Тээврийн хэрэгсэл, машин механизм',
      formRef: 'Тооллогын хугацаа: 11.08–11.17',
      statusText: 'QR код наалт 100% · Зураг авалт, баримт бүрдүүлэлт 100%',
      percent: 100.0,
    },
    {
      id: 'comp-5',
      label: 'Барилга, байгууламж, нийтийн эзэмшил, газар',
      formRef: 'Тооллогын хугацаа: 11.02–11.25',
      statusText: 'QR код наалт 100% · Зураг авалт, баримт бүрдүүлэлт 100%',
      percent: 100.0,
    },
  ],
  variances: [
    {
      id: 'var-1',
      assetCode: '1-001БА60 / 10114001',
      assetName: 'ҮШСЦ Хөргөх цамхаг 1-р сан',
      department: 'Барилга · ҮШСЦ',
      type: 'Маргаантай (ТӨ-11)',
      quantity: 1,
      amountMnt: 11.986578,
      finding:
        'Анхны өртөг 11,986,578.00 ₮, үлдэх өртөг 5,455,789.90 ₮. 2017 онд буулгаж, 2018 онд Шанаган зуухны төслөөр шинээр 001БА65 ашиглалтад орсон. 2017.07.07 №06ТК/2017 протокол, ТӨБЗГ-т 2024.03.14 №А-1/550 тоотоор хүргүүлсэн боловч шийдвэр ирээгүй.',
    },
    {
      id: 'var-2',
      assetCode: '1-001БА40 / 10091001',
      assetName: 'Нүүрсний саравч',
      department: 'Байгууламж · ҮШСЦ',
      type: 'Маргаантай (ТӨ-11)',
      quantity: 1,
      amountMnt: 27.83513952,
      finding:
        'Анхны өртөг 27,835,139.52 ₮, үлдэх өртөг 19,539,850.84 ₮. 2017.05.05 №02ТК2017 протоколоор дулааны шугамд холбогдож халаалтын зуух ашиглалтаас гарч нураасан тул биетээр байхгүй.',
    },
    {
      id: 'var-3',
      assetCode: '11-80 ДАА',
      assetName: 'Приусс 30 маркийн авто машин',
      department: 'Тээврийн хэрэгсэл · Төв ХуАХэлтэс',
      type: 'Илүүдэл (ТӨ-9)',
      quantity: 1,
      amountMnt: 0,
      finding:
        'Төмөртэй уурхайн дансанд байсан 2 Урал машиныг (2561 дах, 2562 дах) 2019.04.02 №2019/11 актаар бартераар сольсон. ТУЗ-ийн шийдвэр хүлээгдэж дансанд бүртгэгдээгүй, ХуАХэлтэст ашиглагдаж буй (29 хуудас баримт, зураг хавсралт).',
    },
  ],
  writeOffAssets: DEFAULT_WRITEOFF_ASSETS_2026,
  transfers: [
    {
      id: 'tr-1',
      formType: 'ҮХ-4 Дотоод шилжүүлэг',
      transferDocNo: '2026/1',
      transferDate: '2026 оны 11 сарын 10-ны өдөр',
      assetCode: 'ГҮ-503-0641',
      registrationNo: '1-003ШШ82',
      manufacturerCountry: 'Хятад',
      commissionedDate: '2018/06/30',
      dossierNo: '19752232',
      lastDepDate: '2026/10/31',
      assetName: 'Гүүрэн краны нөөц цахилгаан хөдөлгүүр (45кВт)',
      fromDepartment: 'Засвар үйлчилгээний алба (ЗҮА)',
      toDepartment: 'Бэлдэц үйлдвэрлэх цех (БҮЦ)',
      fromDeptHead: 'ЗҮА-ны дарга',
      toDeptHead: 'БҮЦ-ийн дарга',
      fromCustodian: 'Д.Бат-Оргил',
      toCustodian: 'Б.Гантулга',
      fromAccountant: 'С.Халиун',
      toAccountant: 'С.Халиун',
      quantity: 1,
      originalCostMnt: 36.4,
      accumulatedDepMnt: 14.6,
      netBookValueMnt: 21.8,
      reason: 'БҮЦ-ийн цутгалтын хэсгийн краны тасралтгүй ажиллагааг хангах зорилгоор шилжүүлэв.',
      conditionNote: 'Хэвийн ажиллагаатай, иж бүрдэл бүрэн.',
      status: 'Батлагдсан',
    },
    {
      id: 'tr-2',
      formType: 'ҮХ-4 Дотоод шилжүүлэг',
      transferDocNo: '2026/2',
      transferDate: '2026 оны 11 сарын 12-ны өдөр',
      assetCode: 'ГҮ-505-0182',
      registrationNo: '1-005ТБ14',
      manufacturerCountry: 'Япон',
      commissionedDate: '2020/03/15',
      dossierNo: '20200182',
      lastDepDate: '2026/10/31',
      assetName: 'Зөөврийн гагнуурын инвертер аппарат (400А)',
      fromDepartment: 'Төмөр бэлтэх цех (ТБЦ)',
      toDepartment: 'Цувимал үйлдвэрлэх цех (ЦҮЦ)',
      fromDeptHead: 'ТБЦ-ийн дарга',
      toDeptHead: 'ЦҮЦ-ийн дарга',
      fromCustodian: 'Г.Халиун',
      toCustodian: 'О.Төгөлдөр',
      fromAccountant: 'С.Халиун',
      toAccountant: 'С.Халиун',
      quantity: 2,
      originalCostMnt: 12.8,
      accumulatedDepMnt: 4.2,
      netBookValueMnt: 8.6,
      reason: 'Цувимал цехийн ээлжит их засварын ажилд ашиглахаар эд хариуцагч хооронд шилжүүлэв.',
      conditionNote: 'Гагнуурын кабель болон хавчаар бүрэн, хэвийн ажиллагаатай.',
      status: 'Батлагдсан',
    },
    {
      id: 'tr-3',
      formType: 'ҮХ-4 Салбар / Уурхай шилжүүлэг',
      transferDocNo: '2026/3',
      transferDate: '2026 оны 11 сарын 15-ны өдөр',
      assetCode: 'ГҮ-507-0049',
      registrationNo: '1-007ЛС09',
      manufacturerCountry: 'Герман',
      commissionedDate: '2021/09/01',
      dossierNo: '20210049',
      lastDepDate: '2026/10/31',
      assetName: 'Металлын хатуулаг хэмжигч дижитал багаж',
      fromDepartment: 'Үйлдвэрлэл шинжилгээ, сорилтын цех (ҮШСЦ)',
      toDepartment: 'Лаборатори (ЛСТ)',
      fromDeptHead: 'ҮШСЦ-ийн дарга',
      toDeptHead: 'Лабораторийн эрхлэгч',
      fromCustodian: 'Т.Энхтайван',
      toCustodian: 'Ц.Номин-Эрдэнэ',
      fromAccountant: 'С.Халиун',
      toAccountant: 'Төв компанийн нягтлан',
      toStorekeeper: 'Хүлээн авагч нярав',
      quantity: 1,
      originalCostMnt: 24.5,
      accumulatedDepMnt: 6.1,
      netBookValueMnt: 18.4,
      reason: 'Бүтээгдэхүүний сорьцын шинжилгээг нэгдсэн лабораторид төвлөрүүлэн хийх болсон.',
      conditionNote: 'Баталгаажуулалтын гэрчилгээ болон хайрцаг дагалдана.',
      status: 'Хүлээлгэн өгсөн',
    },
    {
      id: 'tr-4',
      formType: 'ҮХ-1 Хүлээн авах, шилжүүлэх',
      transferDocNo: '2026/4',
      transferDate: '2026 оны 11 сарын 17-ны өдөр',
      assetCode: 'ГҮ-504-0310',
      registrationNo: '1-004АТ21',
      manufacturerCountry: 'Хятад',
      commissionedDate: '2019/11/20',
      dossierNo: '20190310',
      lastDepDate: '2026/10/31',
      assetName: 'Цахилгаан тэргэнцэртэй ачигч (2.5тн)',
      fromDepartment: 'Авто тээврийн алба (АТА)',
      toDepartment: 'Төмөр бэлтэх цех (ТБЦ)',
      fromDeptHead: 'АТА-ны дарга',
      toDeptHead: 'ТБЦ-ийн дарга',
      fromCustodian: 'Х.Эрдэнэбүрэн',
      toCustodian: 'Н.Мөнх-Эрдэнэ',
      quantity: 1,
      originalCostMnt: 68.0,
      accumulatedDepMnt: 27.2,
      netBookValueMnt: 40.8,
      reason: 'Хаягдал төмөр ангилах талбайн дотоод тээвэрлэлт, ачилтын хүчин чадлыг нэмэгдүүлэх.',
      conditionNote: 'Батерей цэнэглэгчтэй, ажиллагаа хэвийн.',
      conclusionNote: 'Ашиглалтад хүлээн авч ТБЦ-ийн эд хариуцагчид бүртгэв.',
      attachmentsNote: 'Техникийн паспорт, баталгааны хуудас',
      status: 'Батлагдсан',
    },
    {
      id: 'tr-5',
      formType: 'ҮХ-2 Өргөтгөл, их засвар',
      transferDocNo: '2026/5',
      transferDate: '2026 оны 11 сарын 19-ний өдөр',
      assetCode: 'ГҮ-503-0102',
      registrationNo: '1-003ТБ02',
      manufacturerCountry: 'ОХУ',
      commissionedDate: '2015/05/12',
      dossierNo: '20150102',
      assetName: 'Металл бутлах прессийн гидравлик систем',
      fromDepartment: 'Засвар үйлчилгээний алба (ЗҮА)',
      toDepartment: 'Төмөр бэлтэх цех (ТБЦ)',
      fromDeptHead: 'ЗҮА-ны дарга',
      toDeptHead: 'ТБЦ-ийн дарга',
      fromCustodian: 'Д.Бат-Оргил',
      toCustodian: 'Г.Халиун',
      quantity: 1,
      originalCostMnt: 145.0,
      accumulatedDepMnt: 62.0,
      netBookValueMnt: 83.0,
      reason: 'Төлөвлөгөөт их засвар болон гидравлик цилиндр шинэчлэлтийн ажлыг хүлээн авах.',
      repairStartDate: '2026 оны 11 сарын 01-ний өдөр',
      repairEndDate: '2026 оны 11 сарын 18-ны өдөр',
      repairDays: 18,
      repairType: 'төлөвлөгөөт их засвар',
      trialPeriod: '2026 оны 11 сарын 16-ны өдрөөс 2026 оны 11 сарын 18-ны өдөр хүртэл туршилт хийж 2026 оны 11 сарын 19-ний өдөр ашиглалтад хүлээлгэн өгөв.',
      extendedUsefulLife: '5 жил',
      plannedOverhaulCost: 22.0,
      actualOverhaulCost: 21.4,
      conditionNote: 'Ачаалалтай туршилт амжилттай хийгдэж даралтын алдагдалгүй ажиллав.',
      status: 'Батлагдсан',
    },
  ],
  transferMeta: {
    docTitle: 'Үндсэн хөрөнгийн дотоод ба салбар хоорондын шилжүүлгийн тайлан',
    orderRef: '№А/551 тоот тушаал · Салбар хооронд шилжин ирсэн 40, шилжин явсан 13 хөрөнгө',
    preparedDate: '2026 оны 11 дүгээр сарын 30-ний өдөр',
    summaryNote:
      'Тайлант хугацаанд салбар хооронд 40 ширхэг (415,488,014.20 ₮) шилжин ирж, 13 ширхэг (84,570,594.23 ₮) шилжин явсан хөдөлгөөнийг эд хариуцагчийн карт болон санхүүгийн бүртгэлд тулгаж баталгаажуулав.',
  },
  writeOffMeta: {
    councilName: '“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн Өмч хамгаалах байнгын зөвлөл',
    councilDate: '2026 оны 12 дугаар сар',
    orderRef: 'Гүйцэтгэх захирлын 2026.11.04-ний №А/551 тоот тушаал · Хавсралт ТӨ-12',
    proposalSummary:
      'Үлдэх өртөггүй 12,683.33 хөрөнгийн судалгаагаар нийт 407 ширхэг буюу 5,283,585,758.09 ₮ анхны өртөгтэй хөрөнгийг (2025 онд хүргүүлсэн 159 ш / 4,631,959,827.01 ₮ + 2026 онд нэмж ирүүлсэн 248 ш / 651,625,931.08 ₮) актлах саналтайгаар оруулж байна.',
  },
  actions: [
    {
      id: 'act-1',
      title: 'Дансны ангилал залруулах санал (6.1 — 3 хөрөнгө)',
      detail: 'Вагон пүүний барилга (3.69 сая ₮), Пүүний байшин/зам (1.77 сая ₮), Гадна цэвэрлэх санг (55.83 сая ₮) “Барилга”-аас “Байгууламж” данс руу шилжүүлэх.',
      responsible: 'НББХ · С.Халиун (Хөрөнгийн нягтлан бодогч)',
      deadline: '2026.12 сар',
    },
    {
      id: 'act-2',
      title: 'Өргөтгөл, суурь нэгтгэх санал (6.2 — 3 хөрөнгө)',
      detail: 'ЦҮЦ-ийн 144 м² өргөтгөл (үлд. 45.49 сая ₮), Гардерийн суурь (0.99 сая ₮), Хүчилтөрөгчийн барилгын суурь 1-001ҮБ36 (3.72 сая ₮)-г үндсэн барилгуудад нэгтгэн бүртгэх.',
      responsible: 'НББХ · Гангийн үйлдвэрийн удирдлага',
      deadline: '2026.12 сар',
    },
    {
      id: 'act-3',
      title: 'Бүрэлдэхүүн салгасан ТТ судлах (6.3-III) & ТӨ-11/ТӨ-9',
      detail: 'Нэг тоног төхөөрөмжийг бүрэлдэхүүн хэсгээр салгаж бүртгэсэн асуудлыг паспорт/зургаар судалж залруулах; ТӨ-11 (2 ш) ба ТӨ-9 Приусс 30-г шийдвэрлэх.',
      responsible: 'Тооллогын комисс · ИТА, ТӨБЗГ / ТУЗ',
      deadline: '2026.12 сар',
    },
    {
      id: 'act-4',
      title: 'Актлах саналтай 407 ш (ТӨ-12) ба 12,276.33 ш бүртгэл',
      detail: 'Хавсралт ТӨ-12 дагуу 407 ш (5,283.59 сая ₮) хөрөнгийг актлуулж, үлдэх өртөггүй 12,276.33 ш (12,202.33 хэвийн + 74 засвар) хөрөнгийг тэг үлдэгдэлтэй бүртгэлд хадгалах.',
      responsible: 'Комиссын ахлах Г.Мөнгөнцоож · Өмч хамгаалах зөвлөл',
      deadline: '2026.12 сар',
    },
  ],
  speakerNotes: {
    0: 'Сайн байцгаана уу. “Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн Гүйцэтгэх захирлын 2026 оны 11 дүгээр сарын 04-ний өдрийн №А/551 тоот тушаалын дагуу хийгдсэн 2026 оны жилийн эцсийн үндсэн хөрөнгийн тооллогын тайланг танилцуулж байна.',
    1: 'Монгол Улсын НББ-ийн тухай болон Төрийн болон орон нутгийн өмчийн тухай хууль, №А/551 тушаалын хүрээнд 2026.10.31-ний үлдэгдлээр тасалбар болгон 12 ангиллын хөрөнгийг 6 үндсэн чиглэлээр шалгаж баталгаажууллаа.',
    2: 'Хавсралт 1-ийн дагуу нийт 41 хүний бүрэлдэхүүнтэй тооллогын комисс 5 ажлын хэсэгт хуваагдан (5+6+15+10+5 хүн) цех, нэгжийн удирдлага, инженер техникийн ажилтнууд болон тооцоо-бүртгэлийн ажилтнуудын хамтаар 11.02–11.25-ны хооронд ажиллав.',
    3: 'Оны эхний үлдэгдэл 34,832.83 ш буюу 134.86 тэрбум ₮-өөс худалдан авалт 70, их засвар 10, шилжин ирсэн 40, шилжин явсан 13 зөрүүгээр +4.82% (+6.50 тэрбум ₮) цэвэр өсөж, 2026.10.31-ний балансын дүн 141,354,157,069.86 ₮, үлдэгдэл өртөг 41,304,551,526.77 ₮ болсон.',
    4: 'ТӨХ-4..7 маягтын ангиллаар Барилга-байгууламж-газар, Машин-үйлдвэрлэлийн тоног төхөөрөмж, Тээврийн хэрэгсэл, Тавилга эд хогшил, Оффисын тоног төхөөрөмж гэсэн үндсэн бүлгүүдээр анхны өртөг, хуримтлагдсан элэгдэл, үлдэгдэл өртгийн дүнг тулган нэгтгэв.',
    5: 'Нийт 34,939.83 ш (141,354.16 сая ₮) үндсэн хөрөнгийг 4 Цех, 3 Алба, 3 Хэлтэс буюу 10 нэгжээр ангилж тооллогын гүйцэтгэл болон нэгж бүрийн эзлэх хувь, зөрүүг гаргав.',
    6: 'Биет тооллогоор 5 үндсэн чиглэлд QR код наалт болон зураг авалт 100% хийгдлээ. 9 төрлийн дансаар 34,939.83-аас 34,937.83 буюу 141,314,335,352.34 ₮ (99.97%) биетээр тоологдов.',
    7: 'Тулгалтаар ТӨ-11 маргаантай 2 хөрөнгө (ҮШСЦ Хөргөх цамхаг 1-р сан, Нүүрсний саравч — анхны 39,821,717.52 ₮, үлдэх 24,995,640.74 ₮) биетээр байхгүй, мөн ТӨ-9 бүртгэлгүй Приусс 30 (11-80 ДАА) авто машин илэрснийг баримтжуулсан.',
    8: 'Үлдэх өртөггүй (100% элэгдсэн) хөрөнгийн судалгаагаар нийт хөрөнгийн 36.30% буюу 12,683.33 тоо хэмжээ, 31,808,458,338.15 ₮ анхны өртөгтэй (22.50%) хөрөнгө 1993–2020 онд ашиглалтад орсон болохыг тогтоов.',
    9: 'Үлдэх өртөггүй 12,683.33 хөрөнгөөс ашиглагдах нийт 12,276.33 ш (12,202.33 хэвийн + 74 засвар)-ийг анхны өртөг ба элэгдэлд өөрчлөлт оруулахгүй тэг үлдэгдэлтэй хэвээр бүртгэж, 407 ш (2025: 159, 2026: 248) хөрөнгийг ТӨ-12 актлах саналаар хүргүүлж байна.',
    10: 'Актлах саналтай 407 ш хөрөнгийн нийт анхны өртөг 5,283,585,758.09 ₮ бөгөөд 2025 онд хүргүүлсэн 159 ш (4.63 тэрбум ₮) дээр 2026 онд 248 ш (651.63 сая ₮) нэмэгдсэн. Фото зураг бүхий баталгаажуулалтыг хавсаргав.',
    11: 'Цаашид 6.1-ээр 3 хөрөнгийг Барилгаас Байгууламжид шилжүүлж ангилах (61,296,256.20 ₮ NBV), 6.2-оор ЦҮЦ 144 м² өргөтгөл, Гардерийн суурь, KZO-50 станцын суурь (1-001ҮБ36 / BR-0-10-220630-00877640) гэсэн 3 хөрөнгийг үндсэн барилгад нэгтгэх (50,201,721.95 ₮ NBV) саналтай.',
    12: 'Бүлэг 6.3-ийн гурван үндсэн санал, ялангуяа нэг иж бүрэн тоног төхөөрөмжийг бүрэлдэхүүн хэсгээр салгаж бүртгэсэн асуудлыг техникийн паспорт, зураг төслөөр судлах болон хэрэгжүүлэх 4 арга хэмжээний хуваарийг танилцуулж байна.',
    13: '2026 оны жилийн эцсийн тооллогын тайланг Тооллогын нарийн бичиг С.Халиун боловсруулж, Тооллогын комиссын ахлах, Гангийн үйлдвэрийн дарга Г.Мөнгөнцоожоор хянуулан танилцуулж байна. Анхаарал тавьсанд баярлалаа.',
  },
  accountantReport: DEFAULT_ACCOUNTANT_REPORT,
  masterAssetsAsOfDate: MASTER_ASSETS_AS_OF,
  masterAssets: MASTER_ASSETS_2026_10_31,
  acceptanceActs: DEFAULT_ACCEPTANCE_ACTS_2026,
};

const MN_INT_FORMATTER = new Intl.NumberFormat('mn-MN');
const MN_MNT_WHOLE_FORMATTER = new Intl.NumberFormat('mn-MN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});
const MN_MNT_ONE_DEC_FORMATTER = new Intl.NumberFormat('mn-MN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const MN_MNT_TWO_DEC_FORMATTER = new Intl.NumberFormat('mn-MN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const EN_EXACT_ZERO_DEC_FORMATTER = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const EN_EXACT_TWO_DEC_FORMATTER = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMntMillions(value: number): string {
  return (value % 1 === 0 ? MN_MNT_WHOLE_FORMATTER : MN_MNT_ONE_DEC_FORMATTER).format(value);
}

export function formatSmartMntMillions(value: number): string {
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  if (abs < 25) {
    return MN_MNT_TWO_DEC_FORMATTER.format(value);
  }
  return formatMntMillions(value);
}

export function formatExactMnt(value: number | undefined, includeCurrency = true): string {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const rounded = Math.round(abs * 100) / 100;
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;
  const formatted = (hasDecimals ? EN_EXACT_TWO_DEC_FORMATTER : EN_EXACT_ZERO_DEC_FORMATTER).format(
    rounded
  );
  const signed = num < 0 ? `(${formatted})` : formatted;
  return includeCurrency ? `${signed} ₮` : signed;
}

export function formatExactMntFromMillions(millions: number | undefined): string {
  const exact = Math.round(((Number(millions) || 0) * 1_000_000) * 100) / 100;
  const hasFraction = Math.abs(exact - Math.round(exact)) > 0.001;
  const formatted = (hasFraction ? EN_EXACT_TWO_DEC_FORMATTER : EN_EXACT_ZERO_DEC_FORMATTER).format(
    exact
  );
  return `${formatted} ₮`;
}

export function formatInteger(value: number): string {
  return MN_INT_FORMATTER.format(Math.round(value));
}

export function formatQty(value: number): string {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
  const formatted = (hasFraction ? EN_EXACT_TWO_DEC_FORMATTER : EN_EXACT_ZERO_DEC_FORMATTER).format(
    abs
  );
  return num < 0 ? `(${formatted})` : formatted;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function findMatchingSubGroup(
  row: ExecutionScheduleRow,
  subGroups: SubWorkingGroup[] = []
): SubWorkingGroup | undefined {
  if (!subGroups.length) return undefined;
  const normPeriod = row.period.trim();
  const byPeriod = subGroups.find(
    (sg) => sg.period.replace(/^20\d{2}\./, '').trim() === normPeriod
  );
  if (byPeriod) return byPeriod;
  const cat = row.category.toLowerCase();
  if (cat.includes('машин, тоног')) {
    return subGroups.find((sg) => sg.name.toLowerCase().includes('машин, тоног'));
  }
  if (cat.includes('тавилга')) {
    return subGroups.find((sg) => sg.name.toLowerCase().includes('тавилга'));
  }
  if (cat.includes('компьютер')) {
    return subGroups.find((sg) => sg.name.toLowerCase().includes('компьютер'));
  }
  if (cat.includes('тээврийн')) {
    return subGroups.find((sg) => sg.name.toLowerCase().includes('тээврийн'));
  }
  if (cat.includes('барилга') || cat.includes('нийтийн') || cat.includes('газар')) {
    return subGroups.find(
      (sg) =>
        sg.name.toLowerCase().includes('барилга') ||
        sg.name.toLowerCase().includes('нийтийн')
    );
  }
  return undefined;
}
