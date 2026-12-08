import { MASTER_ASSETS_2026_10_31 } from './masterAssets2026';
import { MasterAssetItem, WriteOffAssetCategoryType, WriteOffAssetItem } from '../types/inventory';

interface CountWriteOffSpec {
  id: string;
  docNumber: string;
  inventoryCode: string;
  registrationNo: string;
  locationAbbr: string;
  exactName: string;
  commissionedDate: string;
  exactPriceMnt: number;
  categoryType: WriteOffAssetCategoryType;
  technicalStatus: string;
  departmentLeader: string;
  engineerName: string;
  reason: string;
}

const COUNT_WRITEOFF_SPECS: CountWriteOffSpec[] = [
  {
    id: 'wo-2026-01',
    docNumber: '2026/01',
    inventoryCode: '1-03КОПР34',
    registrationNo: '10245001',
    locationAbbr: 'УБТБТ',
    exactName: 'Samsung 3200 принтер (ДҮ)',
    commissionedDate: '2011/01/18',
    exactPriceMnt: 200909.09,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Эвдрэлтэй, сэлбэггүй',
    departmentLeader: 'ТБЦ / УБТБТ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'УБТБТ (206 УБ Төмөр бэлтгэх төв)-д 2011 оноос хойш ашиглагдсан, 100% элэгдсэн, засвар авах боломжгүй тул тооллогоор актлах санал оруулав.',
  },
  {
    id: 'wo-2026-02',
    docNumber: '2026/02',
    inventoryCode: '1-03КОПР58',
    registrationNo: '10248001',
    locationAbbr: 'УБТБТ',
    exactName: 'Samsung принтер/SCX-3400/ (ДҮ)',
    commissionedDate: '2013/05/01',
    exactPriceMnt: 300818.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Ашиглалтгүй',
    departmentLeader: 'ТБЦ / УБТБТ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'УБТБТ (206 УБ Төмөр бэлтгэх төв)-ийн принтер бүрэн элэгдэж, ашиглалтын шаардлага хангахгүй болсон тул тооллогоор актлах санал оруулав.',
  },
  {
    id: 'wo-2026-03',
    docNumber: '2026/03',
    inventoryCode: '1-03КОН20',
    registrationNo: '10321001',
    locationAbbr: 'ҮШСЦ',
    exactName: 'Зөөврийн компьютер /Toshiba P75/',
    commissionedDate: '2014/04/04',
    exactPriceMnt: 2400000.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Эх хавтан гэмтэлтэй',
    departmentLeader: 'ҮШСЦ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      '2014 оноос ашигласан зөөврийн компьютер 100% элэгдсэн, техникийн хүчин чадал хоцрогдсон тул тооллогоор актлах саналтай.',
  },
  {
    id: 'wo-2026-04',
    docNumber: '2026/04',
    inventoryCode: '1-03КОМ57',
    registrationNo: '10445001',
    locationAbbr: 'ЗҮА',
    exactName: 'Компьютер DELL DM660-33 (ДҮ)',
    commissionedDate: '2013/10/23',
    exactPriceMnt: 1196181.81,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Ажиллахгүй',
    departmentLeader: 'ЗҮА-ны дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'ЗҮА-д 2013 онд ашиглалтад орсон ширээний компьютер 100% элэгдсэн, сэргээн засварлах үр ашиггүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-05',
    docNumber: '2026/05',
    inventoryCode: '1-03КОМ147',
    registrationNo: '10297001',
    locationAbbr: 'ЧХХ',
    exactName: 'Дэлгэц / Dell 2216H / (ДҮ)',
    commissionedDate: '2019/07/31',
    exactPriceMnt: 249900.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Дэлгэцийн матриц гэмтэлтэй',
    departmentLeader: 'ЧХХ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'ЧХХ-ийн Dell 2216H дэлгэц 100% элэгдсэн, дэлгэцийн гэмтэлтэй тул тооллогоор актлах саналтай.',
  },
  {
    id: 'wo-2026-06',
    docNumber: '2026/06',
    inventoryCode: '1-03КОПР13',
    registrationNo: '10546001',
    locationAbbr: 'ЧХХ',
    exactName: 'Проектор (ДҮ)',
    commissionedDate: '2007/10/31',
    exactPriceMnt: 2150000.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Гэрэл болон оптик гэмтэлтэй',
    departmentLeader: 'ЧХХ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      '2007 оноос ашигласан проектор 100% элэгдсэн, ашиглалтын шаардлага хангахгүй тул тооллогоор актлах саналтай.',
  },
  {
    id: 'wo-2026-07',
    docNumber: '2026/07',
    inventoryCode: '1-03КОПР165',
    registrationNo: '10491001',
    locationAbbr: 'ЧХХ',
    exactName: 'Принтер /PR2 PLUS/ (ДҮ)',
    commissionedDate: '2021/08/31',
    exactPriceMnt: 1605363.64,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Механизм эвдэрсэн',
    departmentLeader: 'ЧХХ-ийн дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'ЧХХ-ийн PR2 PLUS принтер 100% элэгдсэн, хэвлэх толгой болон тэжээлийн хэсэг гэмтсэн тул актлах саналтай.',
  },
  {
    id: 'wo-2026-08',
    docNumber: '2026/08',
    inventoryCode: '1-03КОМП138',
    registrationNo: '10178001',
    locationAbbr: 'АТА',
    exactName: 'GP4000 төхөөрөмж (ДҮ)',
    commissionedDate: '2018/12/01',
    exactPriceMnt: 449000.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Дохиолол дамжуулахгүй',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны тээврийн хэрэгслийн GP4000 хяналтын төхөөрөмж ажиллагаагүй, 100% элэгдсэн тул актлах саналтай.',
  },
  {
    id: 'wo-2026-09',
    docNumber: '2026/09',
    inventoryCode: '1-03КОПР112',
    registrationNo: '10179001',
    locationAbbr: 'АТА',
    exactName: 'GPS - төхөөрөмж 100 см түлш мэдрэгчтэй (ДҮ)',
    commissionedDate: '2017/05/01',
    exactPriceMnt: 1016532.12,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Түлш мэдрэгч гэмтэлтэй',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      '2017 оны GPS болон 100 см түлш мэдрэгч төхөөрөмж 100% элэгдсэн, шинэ хяналтын системээр солигдсон тул актлах саналтай.',
  },
  {
    id: 'wo-2026-10',
    docNumber: '2026/10',
    inventoryCode: '1-03КОПР91',
    registrationNo: '10192001',
    locationAbbr: 'АТА',
    exactName: 'GPS-48607154997, түлш мэдрэгч 54 см төхөөрөмж (ДҮ)',
    commissionedDate: '2017/04/30',
    exactPriceMnt: 918900.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Ашиглалтаас гарсан',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны GPS болон 54 см түлш мэдрэгч 100% элэгдсэн, засвар авах боломжгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-11',
    docNumber: '2026/11',
    inventoryCode: '1-03КОПР93',
    registrationNo: '10195001',
    locationAbbr: 'АТА',
    exactName: 'GPS-4860715687, түлш мэдрэгч 54 см төхөөрөмж (ДҮ)',
    commissionedDate: '2017/04/30',
    exactPriceMnt: 918900.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Ашиглалтаас гарсан',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны GPS болон 54 см түлш мэдрэгч 100% элэгдсэн, засвар авах боломжгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-12',
    docNumber: '2026/12',
    inventoryCode: '1-03КОПР94',
    registrationNo: '10186001',
    locationAbbr: 'АТА',
    exactName: 'GPS-4860714364, түлш мэдрэгч 54 см төхөөрөмж (ДҮ)',
    commissionedDate: '2017/04/30',
    exactPriceMnt: 918900.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Ашиглалтаас гарсан',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны GPS болон 54 см түлш мэдрэгч 100% элэгдсэн, засвар авах боломжгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-13',
    docNumber: '2026/13',
    inventoryCode: '1-03КОПР97',
    registrationNo: '10185001',
    locationAbbr: 'АТА',
    exactName: 'GPS-4860714076 төхөөрөмж (ДҮ)',
    commissionedDate: '2017/04/30',
    exactPriceMnt: 449000.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Ажиллахгүй',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны GPS-4860714076 төхөөрөмж 100% элэгдсэн, сэргээн засварлах боломжгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-14',
    docNumber: '2026/14',
    inventoryCode: '1-03КОПР99',
    registrationNo: '10191001',
    locationAbbr: 'АТА',
    exactName: 'GPS-4860715410, түлш мэдрэгч 54 см төхөөрөмж (ДҮ)',
    commissionedDate: '2017/04/30',
    exactPriceMnt: 918900.0,
    categoryType: 'Тоног төхөөрөмж',
    technicalStatus: '100% элэгдсэн · Ашиглалтаас гарсан',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'АТА-ны хяналтын инженер',
    reason:
      'АТА-ны GPS болон 54 см түлш мэдрэгч 100% элэгдсэн, засвар авах боломжгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-15',
    docNumber: '2026/15',
    inventoryCode: '1-03КОМ123',
    registrationNo: '10387001',
    locationAbbr: 'АТА',
    exactName: 'Компьютер зөөврийн / Dell Inspiron 3580 / (ДҮ)',
    commissionedDate: '2019/05/01',
    exactPriceMnt: 1939900.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Засвар авахгүй',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      'АТА-ны Dell Inspiron 3580 зөөврийн компьютер 100% элэгдсэн, ашиглалтын шаардлага хангахгүй тул актлах саналтай.',
  },
  {
    id: 'wo-2026-16',
    docNumber: '2026/16',
    inventoryCode: '1-03КОН09',
    registrationNo: '10322001',
    locationAbbr: 'АТА',
    exactName: 'Зөөврийн компьютер /Lenovo Thinkpad T420/',
    commissionedDate: '2011/12/01',
    exactPriceMnt: 2128000.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Хуучирсан, эвдрэлтэй',
    departmentLeader: 'АТА-ны дарга',
    engineerName: 'МТХ-ны инженер',
    reason:
      '2011 оны Lenovo Thinkpad T420 зөөврийн компьютер 100% элэгдсэн, батерей болон эд анги эвдэрсэн тул актлах саналтай.',
  },
  {
    id: 'wo-2026-17',
    docNumber: '2026/17',
    inventoryCode: '1-03КОПР11',
    registrationNo: '19752211',
    locationAbbr: 'ГҮ-УД',
    exactName: 'принтер/лазер принтер J10-18/ (ДҮ)',
    commissionedDate: '2007/10/31',
    exactPriceMnt: 158750.0,
    categoryType: 'Компьютер, дагалдах хэрэгсэл',
    technicalStatus: '100% элэгдсэн · Засвар авахгүй',
    departmentLeader: 'ГҮ-ийн Захиргаа',
    engineerName: 'МТХ-ны инженер',
    reason:
      '2007 оноос хойш ашиглагдсан лазер принтер 100% элэгдсэн, сэлбэг хэрэгсэл нийлүүлэгдэхээ больсон тул актлах саналтай.',
  },
];

const masterByRegCode = new Map<string, MasterAssetItem>(
  MASTER_ASSETS_2026_10_31.map((item) => [item.assetCode, item])
);

export const COUNT_WRITEOFF_REG_CODES = new Set<string>(
  COUNT_WRITEOFF_SPECS.map((s) => s.registrationNo)
);

export const DEFAULT_WRITEOFF_ASSETS_2026: WriteOffAssetItem[] = COUNT_WRITEOFF_SPECS.map(
  (spec) => {
    const master = masterByRegCode.get(spec.registrationNo);
    const origMnt = master?.originalCostMnt ?? spec.exactPriceMnt;
    const depMnt = master?.accumulatedDepMnt ?? spec.exactPriceMnt;
    const nbvMnt = master?.netBookValueMnt ?? 0;

    return {
      id: spec.id,
      docNumber: spec.docNumber,
      docDate: '2026 оны 11 сарын 28-ны өдөр',
      accountName: `Оффисын тоног төхөөрөмж (${(master?.accountCode || '20060102000').split(' ')[0]})`,
      inventoryCode: spec.inventoryCode,
      stateRegCode: master?.stateFinCode || 'КТ-0-10',
      registrationNo: spec.registrationNo,
      manufacturerCountry: '—',
      commissionedYear: spec.commissionedDate,
      unit: 'ширхэг',
      name: spec.exactName,
      department: master?.departmentName || spec.locationAbbr,
      quantity: master?.bookQty ?? 1,
      originalCostMnt: Number((origMnt / 1_000_000).toFixed(8)),
      accumulatedDepMnt: Number((depMnt / 1_000_000).toFixed(8)),
      netBookValueMnt: Number((nbvMnt / 1_000_000).toFixed(8)),
      assetCategoryType: spec.categoryType,
      disposalMethod: 'Шууд актлах / Устгах',
      technicalStatus: spec.technicalStatus,
      departmentLeader: spec.departmentLeader,
      custodianName: master?.custodian || '',
      engineerName: spec.engineerName,
      reason: spec.reason,
      attachmentsNote: 'Фото зураг (2 талаас, бар кодтой), техникийн үзлэгийн дүгнэлт',
    };
  }
);
