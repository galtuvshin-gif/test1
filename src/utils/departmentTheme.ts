import { DepartmentGroupType, DepartmentRow } from '../types/inventory';

export interface DepartmentIdentity {
  code: string;
  shortLabel: string;
  accentHex: string;      // Primary strong hex (without # for pptx, with # helper)
  tintHex: string;        // Subtle soft background hex
  borderHex: string;      // Subtle hairline border hex
  textHex: string;        // Accessible dark text hex
}

export interface DepartmentGroupMeta {
  type: DepartmentGroupType;
  label: string;
  pluralLabel: string;
  description: string;
  accentHex: string;
  tintHex: string;
  borderHex: string;
  textHex: string;
}

export const DEPARTMENT_GROUP_ORDER: DepartmentGroupType[] = ['Цех', 'Хэлтэс', 'Алба'];

export const DEPARTMENT_GROUP_META: Record<DepartmentGroupType, DepartmentGroupMeta> = {
  Цех: {
    type: 'Цех',
    label: 'Цех',
    pluralLabel: 'Үйлдвэрлэлийн цехүүд',
    description: 'БҮЦ, ЦҮЦ, ТБЦ, ҮШСЦ — үндсэн үйлдвэрлэлийн цех',
    accentHex: '0B2240',
    tintHex: 'EFF6FF',
    borderHex: 'BFDBFE',
    textHex: '0B2240',
  },
  Хэлтэс: {
    type: 'Хэлтэс',
    label: 'Хэлтэс',
    pluralLabel: 'Хэлтэс, лаборатори, удирдлага',
    description: 'ЧХХ, ЛСТ, ГҮ-Уд — хяналт, сорилт, удирдлага',
    accentHex: '0F766E',
    tintHex: 'F0FDFA',
    borderHex: '99F6E4',
    textHex: '115E59',
  },
  Алба: {
    type: 'Алба',
    label: 'Алба',
    pluralLabel: 'Техник, үйлчилгээний албад',
    description: 'ЦА, АТА, ЗҮА — эрчим хүч, тээвэр, засвар',
    accentHex: 'C2410C',
    tintHex: 'FFF7ED',
    borderHex: 'FED7AA',
    textHex: '9A3412',
  },
};

const DEFAULT_IDENTITY: DepartmentIdentity = {
  code: 'ГҮ',
  shortLabel: 'Гангийн үйлдвэр',
  accentHex: '0B2240',
  tintHex: 'F1F5F9',
  borderHex: 'CBD5E1',
  textHex: '0B2240',
};

const DEPARTMENT_THEMES: Array<{ keywords: string[]; identity: DepartmentIdentity }> = [
  {
    keywords: ['БҮЦ', 'Бэлдэц'],
    identity: {
      code: 'БҮЦ',
      shortLabel: 'Бэлдэц үйлдвэрлэх',
      accentHex: 'C2410C', // Molten Forge Copper
      tintHex: 'FFF7ED',
      borderHex: 'FED7AA',
      textHex: '9A3412',
    },
  },
  {
    keywords: ['ЦҮЦ', 'Цувимал'],
    identity: {
      code: 'ЦҮЦ',
      shortLabel: 'Цувимал үйлдвэрлэх',
      accentHex: '0B2240', // DMP Steel Navy
      tintHex: 'EFF6FF',
      borderHex: 'BFDBFE',
      textHex: '0B2240',
    },
  },
  {
    keywords: ['ТБЦ', 'Төмөр бэлтэх'],
    identity: {
      code: 'ТБЦ',
      shortLabel: 'Төмөр бэлтэх цех',
      accentHex: '9A3412', // Iron Oxide Terracotta
      tintHex: 'FEF2F2',
      borderHex: 'FECACA',
      textHex: '7F1D1D',
    },
  },
  {
    keywords: ['ҮШСЦ', 'шугам сүлжээ'],
    identity: {
      code: 'ҮШСЦ',
      shortLabel: 'Шугам сүлжээ',
      accentHex: '0F766E', // Industrial Piping Teal
      tintHex: 'F0FDFA',
      borderHex: '99F6E4',
      textHex: '115E59',
    },
  },
  {
    keywords: ['ЦА', 'Цахилгаан'],
    identity: {
      code: 'ЦА',
      shortLabel: 'Цахилгааны алба',
      accentHex: 'B45309', // High-Voltage Amber
      tintHex: 'FFFBEB',
      borderHex: 'FDE68A',
      textHex: '92400E',
    },
  },
  {
    keywords: ['АТА', 'Авто тээвэр'],
    identity: {
      code: 'АТА',
      shortLabel: 'Авто тээврийн алба',
      accentHex: '1D4ED8', // Heavy Fleet Blue
      tintHex: 'EFF6FF',
      borderHex: 'BFDBFE',
      textHex: '1E40AF',
    },
  },
  {
    keywords: ['ЗҮА', 'Засвар'],
    identity: {
      code: 'ЗҮА',
      shortLabel: 'Засвар үйлчилгээ',
      accentHex: '475569', // Gunmetal Steel
      tintHex: 'F8FAFC',
      borderHex: 'CBD5E1',
      textHex: '334155',
    },
  },
  {
    keywords: ['ЛСТ', 'Лаборатори'],
    identity: {
      code: 'ЛСТ',
      shortLabel: 'Лаборатори',
      accentHex: '4338CA', // Analytical Indigo
      tintHex: 'EEF2FF',
      borderHex: 'C7D2FE',
      textHex: '3730A3',
    },
  },
  {
    keywords: ['ЧХХ', 'Чанар хяналт'],
    identity: {
      code: 'ЧХХ',
      shortLabel: 'Чанар хяналт',
      accentHex: '047857', // Precision Quality Emerald
      tintHex: 'ECFDF5',
      borderHex: 'A7F3D0',
      textHex: '065F46',
    },
  },
  {
    keywords: ['ГҮ-Уд', 'удирдлага', 'Удирдлага'],
    identity: {
      code: 'ГҮ-Уд',
      shortLabel: 'ГҮ Удирдлага',
      accentHex: '1E293B', // Executive Graphite
      tintHex: 'F1F5F9',
      borderHex: 'CBD5E1',
      textHex: '0F172A',
    },
  },
];

export function getDepartmentIdentity(departmentName: string): DepartmentIdentity {
  const normalized = (departmentName || '').toLowerCase();
  for (const entry of DEPARTMENT_THEMES) {
    if (entry.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      return entry.identity;
    }
  }
  return DEFAULT_IDENTITY;
}

export function inferDepartmentGroupType(
  dep: Pick<DepartmentRow, 'name' | 'unitType'>
): DepartmentGroupType {
  if (dep.unitType === 'Цех' || dep.unitType === 'Хэлтэс' || dep.unitType === 'Алба') {
    return dep.unitType;
  }
  const n = (dep.name || '').toLowerCase();
  if (
    n.includes('цех') ||
    n.includes('бүц') ||
    n.includes('цүц') ||
    n.includes('тбц') ||
    n.includes('үшсц')
  ) {
    return 'Цех';
  }
  if (
    n.includes('алба') ||
    n.includes('цахилгаан') ||
    n.includes('тээвэр') ||
    n.includes('засвар') ||
    n.includes('(ца)') ||
    n.includes('(ата)') ||
    n.includes('(зүа)')
  ) {
    return 'Алба';
  }
  return 'Хэлтэс';
}

export interface DepartmentGroupBucket {
  groupType: DepartmentGroupType;
  meta: DepartmentGroupMeta;
  items: DepartmentRow[];
  bookCount: number;
  countedCount: number;
  totalValueMnt: number;
  sharePercent: number;
  varianceCount: number;
}

export interface GroupedDepartmentsResult {
  groups: DepartmentGroupBucket[];
  totalBook: number;
  totalCounted: number;
  totalValueMnt: number;
  totalVariance: number;
}

export function groupDepartmentsByUnitType(
  departments: DepartmentRow[]
): GroupedDepartmentsResult {
  const totalBook = departments.reduce((s, d) => s + d.bookCount, 0);
  const totalCounted = departments.reduce((s, d) => s + d.countedCount, 0);
  const totalValueMnt = departments.reduce((s, d) => s + d.totalValueMnt, 0);
  const totalVariance = departments.reduce((s, d) => s + d.varianceCount, 0);

  const buckets = new Map<DepartmentGroupType, DepartmentRow[]>([
    ['Цех', []],
    ['Хэлтэс', []],
    ['Алба', []],
  ]);

  departments.forEach((dep) => {
    const gt = inferDepartmentGroupType(dep);
    buckets.get(gt)?.push({ ...dep, unitType: gt });
  });

  const groups: DepartmentGroupBucket[] = DEPARTMENT_GROUP_ORDER.map((groupType) => {
    const items = (buckets.get(groupType) || []).sort(
      (a, b) => b.totalValueMnt - a.totalValueMnt
    );
    const bookCount = items.reduce((s, d) => s + d.bookCount, 0);
    const countedCount = items.reduce((s, d) => s + d.countedCount, 0);
    const groupValue = items.reduce((s, d) => s + d.totalValueMnt, 0);
    const varianceCount = items.reduce((s, d) => s + d.varianceCount, 0);
    const sharePercent = totalValueMnt > 0 ? (groupValue / totalValueMnt) * 100 : 0;

    return {
      groupType,
      meta: DEPARTMENT_GROUP_META[groupType],
      items,
      bookCount,
      countedCount,
      totalValueMnt: groupValue,
      sharePercent,
      varianceCount,
    };
  });

  return {
    groups,
    totalBook,
    totalCounted,
    totalValueMnt,
    totalVariance,
  };
}
