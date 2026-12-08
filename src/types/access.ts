import { Timestamp } from 'firebase/firestore';

export type StaffUnitType = 'Цех' | 'Хэлтэс' | 'Алба' | 'Удирдлага';

export const STAFF_UNIT_TYPES: StaffUnitType[] = [
  'Цех',
  'Хэлтэс',
  'Алба',
  'Удирдлага',
];

export type StaffRole = 'staff' | 'accountant' | 'storekeeper' | 'admin';

export const STAFF_ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: 'staff', label: 'Энгийн ажилтан' },
  { value: 'accountant', label: 'Нягтлан бодогч' },
  { value: 'storekeeper', label: 'Нярав' },
  { value: 'admin', label: 'Админ' },
];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  staff: 'Энгийн ажилтан',
  accountant: 'Нягтлан бодогч',
  storekeeper: 'Нярав',
  admin: 'Админ',
};

export interface StaffDirectoryProfile {
  uid: string;
  fullName: string;
  unitType: StaffUnitType;
  department: string;
  position: string;
  employeeCode?: string;
  role: StaffRole;
  canViewInventory?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function hasInventoryPermission(
  profile: StaffDirectoryProfile | null | undefined,
  isAdmin: boolean
): boolean {
  if (isAdmin) return true;
  if (!profile) return false;
  return (
    profile.role === 'admin' ||
    profile.role === 'accountant' ||
    profile.role === 'storekeeper' ||
    profile.canViewInventory === true
  );
}

export interface StaffPrivateContact {
  uid: string;
  email: string;
  phone?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AccessAcceptanceLog {
  logId: string;
  uid: string;
  fullName: string;
  unitType: StaffUnitType;
  department: string;
  position: string;
  employeeCode?: string;
  email: string;
  orderNumber: string;
  noticeTitle: string;
  agreedTerms: boolean;
  acceptedAt?: Timestamp;
}

export interface StaffRegistrationInput {
  fullName: string;
  unitType: StaffUnitType;
  department: string;
  position: string;
  employeeCode: string;
  phone: string;
}

export type ActivityModule =
  | 'Тооллого'
  | 'Шилжүүлэг'
  | 'Актлах санал'
  | 'Бүртгэл'
  | 'Систем';

export type ActivityActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'accept'
  | 'export'
  | 'session';

export interface ActivityNotification {
  eventId: string;
  actorUid: string;
  actorName: string;
  actorDepartment: string;
  actorPosition?: string;
  module: ActivityModule;
  action: ActivityActionType;
  summary: string;
  details?: string;
  sessionName?: string;
  createdAt?: Timestamp;
}
