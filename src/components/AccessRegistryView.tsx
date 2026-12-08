import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  FileCheck,
  Lock,
  Printer,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DMP_IMAGES, formatInteger } from '../data/defaultReportData';
import {
  AccessAcceptanceLog,
  ActivityActionType,
  ActivityModule,
  ActivityNotification,
  STAFF_ROLE_LABELS,
  STAFF_ROLE_OPTIONS,
  STAFF_UNIT_TYPES,
  StaffDirectoryProfile,
  StaffPrivateContact,
  StaffRegistrationInput,
  StaffRole,
  StaffUnitType,
  hasInventoryPermission,
} from '../types/access';
import {
  deleteAcceptanceLogRecord,
  deleteActivityNotificationRecord,
  updateStaffPermissionsByAdmin,
  updateStaffProfileOnly,
  validateRegistrationInput,
} from '../services/accessRegistry';
import { ACTION_META } from './NotificationCenter';
import { ADMIN_EMAIL } from '../firebase';

export type RegistrySubTab = 'logs' | 'activity' | 'directory' | 'profile';

interface AccessRegistryViewProps {
  companyName: string;
  orderNumber: string;
  departmentSuggestions: string[];
  authUser: User;
  isAdmin: boolean;
  directory: StaffDirectoryProfile[];
  privateContacts: StaffPrivateContact[];
  acceptanceLogs: AccessAcceptanceLog[];
  activityNotifications: ActivityNotification[];
  initialTab?: RegistrySubTab;
}

function formatDateTime(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') {
    return 'Саяхан';
  }
  const d = ts.toDate();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd} ${hh}:${min}`;
}

export const AccessRegistryView: React.FC<AccessRegistryViewProps> = ({
  companyName,
  orderNumber,
  departmentSuggestions,
  authUser,
  isAdmin,
  directory,
  privateContacts,
  acceptanceLogs,
  activityNotifications,
  initialTab = 'logs',
}) => {
  const [subTab, setSubTab] = useState<RegistrySubTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [unitFilter, setUnitFilter] = useState<'Бүгд' | StaffUnitType>('Бүгд');
  const [activityModuleFilter, setActivityModuleFilter] = useState<
    'Бүгд' | ActivityModule
  >('Бүгд');
  const [activityActionFilter, setActivityActionFilter] = useState<
    'Бүгд' | ActivityActionType
  >('Бүгд');

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  const ownProfile = useMemo(
    () => directory.find((d) => d.uid === authUser.uid) || null,
    [directory, authUser.uid]
  );
  const ownPrivate = useMemo(
    () => privateContacts.find((p) => p.uid === authUser.uid) || null,
    [privateContacts, authUser.uid]
  );

  const [form, setForm] = useState<StaffRegistrationInput>({
    fullName: ownProfile?.fullName || authUser.displayName || '',
    unitType: ownProfile?.unitType || 'Цех',
    department: ownProfile?.department || '',
    position: ownProfile?.position || '',
    employeeCode: ownProfile?.employeeCode || '',
    phone: ownPrivate?.phone || '',
  });

  useEffect(() => {
    if (ownProfile) {
      setForm({
        fullName: ownProfile.fullName || '',
        unitType: ownProfile.unitType || 'Цех',
        department: ownProfile.department || '',
        position: ownProfile.position || '',
        employeeCode: ownProfile.employeeCode || '',
        phone: ownPrivate?.phone || '',
      });
    }
  }, [ownProfile, ownPrivate]);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [savingPermissionUid, setSavingPermissionUid] = useState<string | null>(
    null
  );
  const [permissionNotice, setPermissionNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const ownCanViewInventory = hasInventoryPermission(ownProfile, isAdmin);

  const privateMap = useMemo(() => {
    const map = new Map<string, StaffPrivateContact>();
    privateContacts.forEach((p) => map.set(p.uid, p));
    return map;
  }, [privateContacts]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return acceptanceLogs.filter((log) => {
      if (unitFilter !== 'Бүгд' && log.unitType !== unitFilter) return false;
      if (!q) return true;
      return (
        log.fullName.toLowerCase().includes(q) ||
        log.department.toLowerCase().includes(q) ||
        log.position.toLowerCase().includes(q) ||
        log.email.toLowerCase().includes(q) ||
        (log.employeeCode || '').toLowerCase().includes(q)
      );
    });
  }, [acceptanceLogs, searchQuery, unitFilter]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return directory.filter((staff) => {
      if (unitFilter !== 'Бүгд' && staff.unitType !== unitFilter) return false;
      if (!q) return true;
      const priv = privateMap.get(staff.uid);
      return (
        staff.fullName.toLowerCase().includes(q) ||
        staff.department.toLowerCase().includes(q) ||
        staff.position.toLowerCase().includes(q) ||
        (staff.employeeCode || '').toLowerCase().includes(q) ||
        (priv?.email || '').toLowerCase().includes(q)
      );
    });
  }, [directory, privateMap, searchQuery, unitFilter]);

  const uniqueConfirmedUids = useMemo(() => {
    return new Set(acceptanceLogs.map((l) => l.uid)).size;
  }, [acceptanceLogs]);

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activityNotifications.filter((item) => {
      if (activityModuleFilter !== 'Бүгд' && item.module !== activityModuleFilter)
        return false;
      if (activityActionFilter !== 'Бүгд' && item.action !== activityActionFilter)
        return false;
      if (!q) return true;
      return (
        item.actorName.toLowerCase().includes(q) ||
        item.actorDepartment.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.details || '').toLowerCase().includes(q) ||
        (item.sessionName || '').toLowerCase().includes(q)
      );
    });
  }, [
    activityNotifications,
    activityModuleFilter,
    activityActionFilter,
    searchQuery,
  ]);

  const handleDownloadCsv = () => {
    const headers = [
      '№',
      'Зөвшөөрсөн огноо',
      'Овог нэр',
      'Нэгжийн төрөл',
      'Цех / Хэлтэс / Алба',
      'Албан тушаал',
      'Ажилтны код',
      'Имэйл',
      'Тушаалын дугаар',
      'Төлөв',
    ];
    const rows = filteredLogs.map((log, idx) => [
      String(idx + 1),
      formatDateTime(log.acceptedAt),
      log.fullName,
      log.unitType,
      log.department,
      log.position,
      log.employeeCode || '',
      log.email,
      log.orderNumber,
      log.agreedTerms ? 'Баталгаажсан' : 'Үгүй',
    ]);
    const csvLines = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + csvLines], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DMP_Zovshoorliin_Burtgel_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadActivityCsv = () => {
    const headers = [
      '№',
      'Огноо / Цаг',
      'Хэн (Ажилтан)',
      'Нэгж',
      'Албан тушаал',
      'Модуль',
      'Үйлдэл',
      'Юу хийсэн / Өөрчилсөн зүйл',
      'Дэлгэрэнгүй өөрчлөлт',
      'Тооллогын үе',
    ];
    const rows = filteredActivities.map((item, idx) => [
      String(idx + 1),
      formatDateTime(item.createdAt),
      item.actorName,
      item.actorDepartment,
      item.actorPosition || '',
      item.module,
      ACTION_META[item.action]?.label || item.action,
      item.summary,
      item.details || '',
      item.sessionName || '',
    ]);
    const csvLines = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + csvLines], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DMP_Oorchloltiin_Burtgel_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveOwnProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    if (!ownProfile) {
      setProfileStatus({
        type: 'err',
        text: 'Анхны бүртгэлийг баталгаажуулалтын цонхноос үүсгэнэ үү.',
      });
      return;
    }
    const err = validateRegistrationInput(form);
    if (err) {
      setProfileStatus({ type: 'err', text: err });
      return;
    }

    setSavingProfile(true);
    try {
      await updateStaffProfileOnly({
        user: authUser,
        targetUid: authUser.uid,
        input: form,
        existingProfile: ownProfile,
        existingPrivate: ownPrivate,
      });
      setProfileStatus({
        type: 'ok',
        text: 'Ажилтны бүртгэлийн мэдээлэл амжилттай шинэчлэгдлээ.',
      });
    } catch (error) {
      setProfileStatus({
        type: 'err',
        text:
          error instanceof Error
            ? error.message
            : 'Мэдээлэл хадгалахад алдаа гарлаа.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRoleChange = async (
    staff: StaffDirectoryProfile,
    nextRole: StaffRole
  ) => {
    if (!isAdmin) return;
    setPermissionNotice(null);
    setSavingPermissionUid(staff.uid);
    const nextCanViewInventory =
      nextRole === 'admin' ||
      nextRole === 'accountant' ||
      nextRole === 'storekeeper';
    try {
      await updateStaffPermissionsByAdmin({
        adminUser: authUser,
        adminProfile: ownProfile,
        targetProfile: staff,
        nextRole,
        nextCanViewInventory,
      });
      setPermissionNotice({
        type: 'ok',
        text: `${staff.fullName} ажилтны үүрэг "${STAFF_ROLE_LABELS[nextRole]}" болж шинэчлэгдлээ.`,
      });
    } catch (error) {
      setPermissionNotice({
        type: 'err',
        text:
          error instanceof Error
            ? error.message
            : 'Үүрэг өөрчлөхөд алдаа гарлаа.',
      });
    } finally {
      setSavingPermissionUid(null);
    }
  };

  const handleToggleInventoryPermission = async (
    staff: StaffDirectoryProfile
  ) => {
    if (!isAdmin) return;
    setPermissionNotice(null);
    setSavingPermissionUid(staff.uid);
    const nextCanViewInventory = !staff.canViewInventory;
    try {
      await updateStaffPermissionsByAdmin({
        adminUser: authUser,
        adminProfile: ownProfile,
        targetProfile: staff,
        nextRole: staff.role || 'staff',
        nextCanViewInventory,
      });
      setPermissionNotice({
        type: 'ok',
        text: `${staff.fullName} ажилтны тооллого харах эрх ${
          nextCanViewInventory ? 'зөвшөөрөгдлөө' : 'хаагдлаа'
        }.`,
      });
    } catch (error) {
      setPermissionNotice({
        type: 'err',
        text:
          error instanceof Error
            ? error.message
            : 'Тооллого харах эрх өөрчлөхөд алдаа гарлаа.',
      });
    } finally {
      setSavingPermissionUid(null);
    }
  };

  return (
    <div className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Top Toolbar (Screen Only) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4 print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0B2240] dark:text-sky-400 shrink-0" />
            <h1 className="text-base sm:text-lg font-extrabold text-[#0B2240] dark:text-slate-100">
              Ажилтны бүртгэл ба Зөвшөөрлийн түүх
            </h1>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Нууцлал болон дотоод ашиглалтын анхааруулгыг зөвшөөрсөн ажилтнуудын бүртгэл ({orderNumber} дүгээр тушаал)
          </p>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar sm:overflow-visible items-center gap-2 pb-1 sm:pb-0">
          {[
            { id: 'activity' as RegistrySubTab, label: 'Мэдэгдэл & Өөрчлөлт', icon: Activity },
            { id: 'logs' as RegistrySubTab, label: 'Зөвшөөрлийн түүх', icon: FileCheck },
            { id: 'directory' as RegistrySubTab, label: 'Бүртгэлтэй ажилтнууд', icon: Users },
            { id: 'profile' as RegistrySubTab, label: 'Миний бүртгэл', icon: UserCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 min-h-[40px] py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0B2240] dark:bg-indigo-600 text-white border-[#0B2240] dark:border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role Scope Notice for Standard Staff */}
      {!isAdmin && (
        <div className="bg-[#F8FAFC] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 sm:px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span>
            Нууцлалын шаардлагын дагуу та өөрийн бүртгэл, зөвшөөрөл болон хийсэн өөрчлөлтийн мэдэгдлээ харж байна.
            Байгууллагын нийт ажилтнуудын нэгдсэн бүртгэл, мэдэгдлийг эрх бүхий админ (
            <span className="font-mono text-[#0B2240] dark:text-sky-300">{ADMIN_EMAIL}</span>) хянана.
          </span>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 print:hidden">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Нийт үйлдэл / Өөрчлөлт
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#C2410C] dark:text-orange-400 mt-1">
            {formatInteger(activityNotifications.length)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Бүртгэгдсэн мэдэгдлийн тоо
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Нийт баталгаажуулалт
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100 mt-1">
            {formatInteger(acceptanceLogs.length)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Нууцлалын анхааруулга зөвшөөрсөн удаа
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Бүртгэлтэй ажилтан
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0B2240] dark:text-slate-100 mt-1">
            {formatInteger(directory.length)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Хадгалагдсан ажилтан ({formatInteger(uniqueConfirmedUids)} баталгаажуулсан)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Сүүлийн үйлдэл
          </div>
          <div className="text-sm font-bold text-[#0B2240] dark:text-slate-100 mt-1 truncate">
            {activityNotifications[0]?.actorName ||
              acceptanceLogs[0]?.fullName ||
              ownProfile?.fullName ||
              'Бүртгэлгүй'}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
            {activityNotifications[0]?.summary ||
              (acceptanceLogs[0]
                ? `Зөвшөөрсөн: ${formatDateTime(acceptanceLogs[0].acceptedAt)}`
                : 'Мэдээлэл байхгүй')}
          </div>
        </div>
      </div>

      {/* TAB 0: ACTIVITY & CHANGE NOTIFICATIONS */}
      {subTab === 'activity' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {/* Print-only A4 Institutional Header */}
          <div className="hidden print:block p-6 pb-4 border-b border-slate-300">
            <div className="flex items-center justify-between mb-3">
              <img
                src={DMP_IMAGES.logoColor}
                alt="Дарханы Төмөрлөгийн Үйлдвэр"
                className="h-8 w-auto object-contain"
              />
              <span className="text-xs font-mono text-slate-600">
                {orderNumber} дүгээр тушаал
              </span>
            </div>
            <h2 className="text-base font-bold text-[#0B2240]">
              {companyName} — Үндсэн хөрөнгийн системд хийгдсэн үйлдэл, өөрчлөлтийн мэдэгдлийн бүртгэл
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Хэвлэсэн огноо: {new Date().toISOString().slice(0, 10)} · Нийт: {filteredActivities.length} үйлдэл
            </p>
          </div>

          <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0 w-full sm:min-w-[260px]">
              <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ажилтан, нэгж, өөрчилсөн утгаар хайх..."
                  className="w-full pl-8 pr-3 min-h-[38px] py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
                />
              </div>

              <select
                value={activityModuleFilter}
                onChange={(e) =>
                  setActivityModuleFilter(
                    e.target.value as 'Бүгд' | ActivityModule
                  )
                }
                className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                {(
                  ownCanViewInventory
                    ? ([
                        'Бүгд',
                        'Тооллого',
                        'Шилжүүлэг',
                        'Актлах санал',
                        'Бүртгэл',
                        'Систем',
                      ] as const)
                    : ([
                        'Бүгд',
                        'Шилжүүлэг',
                        'Актлах санал',
                        'Бүртгэл',
                        'Систем',
                      ] as const)
                ).map((m) => (
                  <option key={m} value={m}>
                    Модуль: {m}
                  </option>
                ))}
              </select>

              <select
                value={activityActionFilter}
                onChange={(e) =>
                  setActivityActionFilter(
                    e.target.value as 'Бүгд' | ActivityActionType
                  )
                }
                className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100"
              >
                <option value="Бүгд">Үйлдэл: Бүгд</option>
                {(Object.keys(ACTION_META) as ActivityActionType[]).map((act) => (
                  <option key={act} value={act}>
                    {ACTION_META[act].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadActivityCsv}
                disabled={filteredActivities.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV татах</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-orange-300" />
                <span>Хэвлэх (А4)</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4 font-semibold w-12">№</th>
                  <th className="py-2.5 px-4 font-semibold">Огноо / Цаг</th>
                  <th className="py-2.5 px-4 font-semibold">Хэн (Ажилтан / Нэгж)</th>
                  <th className="py-2.5 px-4 font-semibold">Модуль</th>
                  <th className="py-2.5 px-4 font-semibold">Үйлдэл</th>
                  <th className="py-2.5 px-4 font-semibold">Юу хийсэн / Өөрчилсөн зүйл</th>
                  {isAdmin && (
                    <th className="py-2.5 px-3 font-semibold text-right print:hidden">
                      Устгах
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredActivities.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 7 : 6}
                      className="py-8 px-4 text-center text-slate-500 dark:text-slate-400"
                    >
                      Одоогоор бүртгэгдсэн үйлдэл, өөрчлөлтийн мэдэгдэл алга байна.
                    </td>
                  </tr>
                ) : (
                  filteredActivities.map((item, idx) => {
                    const meta = ACTION_META[item.action] || ACTION_META.update;
                    return (
                      <tr key={item.eventId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60 align-top">
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {formatDateTime(item.createdAt)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-semibold text-[#0B2240] dark:text-slate-100 block">
                            {item.actorName}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.actorDepartment}
                            {item.actorPosition ? ` · ${item.actorPosition}` : ''}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {item.module}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] rounded border font-semibold ${meta.bgClass} ${meta.colorClass} ${meta.borderClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-medium text-slate-800 dark:text-slate-100 block">
                            {item.summary}
                          </span>
                          {item.details && (
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 block mt-0.5">
                              {item.details}
                            </span>
                          )}
                          {item.sessionName && (
                            <span className="text-[10.5px] font-mono text-slate-400 dark:text-slate-500 block mt-0.5">
                              Үе: {item.sessionName}
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-2.5 px-3 text-right print:hidden">
                            <button
                              type="button"
                              onClick={() =>
                                void deleteActivityNotificationRecord(item.eventId)
                              }
                              className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                              title="Мэдэгдэл устгах"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 1: ACCEPTANCE LOGS */}
      {subTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          {/* Print-only A4 Institutional Header */}
          <div className="hidden print:block p-6 pb-4 border-b border-slate-300">
            <div className="flex items-center justify-between mb-3">
              <img
                src={DMP_IMAGES.logoColor}
                alt="Дарханы Төмөрлөгийн Үйлдвэр"
                className="h-8 w-auto object-contain"
              />
              <span className="text-xs font-mono text-slate-600">
                {orderNumber} дүгээр тушаал
              </span>
            </div>
            <h2 className="text-base font-bold text-[#0B2240]">
              {companyName} — Дотоод мэдээлэл задруулахгүй байх, ашиглах зөвшөөрөл баталгаажуулсан ажилтнуудын бүртгэл
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Хэвлэсэн огноо: {new Date().toISOString().slice(0, 10)} · Нийт: {filteredLogs.length} бүртгэл
            </p>
          </div>

          {/* Search & Export Toolbar */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Нэр, цех, албан тушаал, имэйлээр хайх..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
                />
              </div>

              <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-md p-0.5 bg-slate-50 dark:bg-slate-800">
                {(['Бүгд', ...STAFF_UNIT_TYPES] as const).map((ut) => (
                  <button
                    key={ut}
                    type="button"
                    onClick={() => setUnitFilter(ut)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                      unitFilter === ut
                        ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold border border-slate-200 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
                    }`}
                  >
                    {ut}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={filteredLogs.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2240] dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-45 rounded-md cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV татах</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-orange-300" />
                <span>Хэвлэх (А4)</span>
              </button>
            </div>
          </div>

          {/* Audit Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4 font-semibold w-12">№</th>
                  <th className="py-2.5 px-4 font-semibold">Огноо / Цаг</th>
                  <th className="py-2.5 px-4 font-semibold">Овог нэр</th>
                  <th className="py-2.5 px-4 font-semibold">Нэгжийн төрөл</th>
                  <th className="py-2.5 px-4 font-semibold">Цех / Хэлтэс / Алба</th>
                  <th className="py-2.5 px-4 font-semibold">Албан тушаал</th>
                  <th className="py-2.5 px-4 font-semibold">Имэйл / Код</th>
                  <th className="py-2.5 px-4 font-semibold">Төлөв</th>
                  {isAdmin && (
                    <th className="py-2.5 px-3 font-semibold text-right print:hidden">
                      Үйлдэл
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAdmin ? 9 : 8}
                      className="py-8 px-4 text-center text-slate-500 dark:text-slate-400"
                    >
                      Хайлтын нөхцөлд тохирох зөвшөөрлийн бүртгэл олдсонгүй.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log, idx) => (
                    <tr key={log.logId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatDateTime(log.acceptedAt)}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-[#0B2240] dark:text-slate-100">
                        {log.fullName}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{log.unitType}</td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{log.department}</td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{log.position}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono text-slate-700 dark:text-slate-300 block">
                          {log.email}
                        </span>
                        {log.employeeCode && (
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            Код: {log.employeeCode}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Баталгаажсан</span>
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-2.5 px-3 text-right print:hidden">
                          <button
                            type="button"
                            onClick={() => void deleteAcceptanceLogRecord(log.logId)}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                            title="Энэ бүртгэлийг устгах"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: REGISTERED STAFF DIRECTORY */}
      {subTab === 'directory' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ажилтны нэр, нэгж, кодоор хайх..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
                />
              </div>

              <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-700 rounded-md p-0.5 bg-slate-50 dark:bg-slate-800">
                {(['Бүгд', ...STAFF_UNIT_TYPES] as const).map((ut) => (
                  <button
                    key={ut}
                    type="button"
                    onClick={() => setUnitFilter(ut)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer ${
                      unitFilter === ut
                        ? 'bg-white dark:bg-slate-900 text-[#0B2240] dark:text-slate-100 font-semibold border border-slate-200 dark:border-slate-700'
                        : 'text-slate-600 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-slate-100'
                    }`}
                  >
                    {ut}
                  </button>
                ))}
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Нийт {filteredDirectory.length} ажилтан · Тооллого харах эрхтэй:{' '}
              {
                filteredDirectory.filter((s) =>
                  hasInventoryPermission(s, s.role === 'admin')
                ).length
              }
            </span>
          </div>

          {permissionNotice && (
            <div
              className={`mx-4 mt-4 px-3.5 py-2.5 rounded-md text-xs font-medium border ${
                permissionNotice.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                  : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
              }`}
            >
              {permissionNotice.text}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4 font-semibold w-12">№</th>
                  <th className="py-2.5 px-4 font-semibold">Овог нэр</th>
                  <th className="py-2.5 px-4 font-semibold">Нэгжийн төрөл</th>
                  <th className="py-2.5 px-4 font-semibold">Цех / Хэлтэс / Алба</th>
                  <th className="py-2.5 px-4 font-semibold">Албан тушаал</th>
                  <th className="py-2.5 px-4 font-semibold">Системийн үүрэг</th>
                  <th className="py-2.5 px-4 font-semibold">Тооллого харах эрх</th>
                  <th className="py-2.5 px-4 font-semibold">Код</th>
                  <th className="py-2.5 px-4 font-semibold">Имэйл / Утас</th>
                  <th className="py-2.5 px-4 font-semibold">Бүртгэсэн огноо</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDirectory.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                      Бүртгэлтэй ажилтан олдсонгүй.
                    </td>
                  </tr>
                ) : (
                  filteredDirectory.map((staff, idx) => {
                    const contact = privateMap.get(staff.uid);
                    const staffRole: StaffRole = staff.role || 'staff';
                    const roleGrantsInventory =
                      staffRole === 'admin' ||
                      staffRole === 'accountant' ||
                      staffRole === 'storekeeper';
                    const canViewInv = hasInventoryPermission(
                      staff,
                      staffRole === 'admin'
                    );
                    const isSavingRow = savingPermissionUid === staff.uid;
                    const isSelf = staff.uid === authUser.uid;
                    return (
                      <tr key={staff.uid} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/60">
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#0B2240] dark:text-slate-100">
                          {staff.fullName}
                          {staffRole === 'admin' && (
                            <span className="ml-2 text-[10px] font-mono font-semibold text-[#C2410C] dark:text-orange-300 border border-orange-200 dark:border-orange-900/60 bg-orange-50 dark:bg-orange-950/40 px-1.5 py-0.5 rounded">
                              Админ
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{staff.unitType}</td>
                        <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                          {staff.department}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{staff.position}</td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {isAdmin && !isSelf ? (
                            <select
                              value={staffRole}
                              disabled={isSavingRow}
                              onChange={(e) =>
                                void handleRoleChange(
                                  staff,
                                  e.target.value as StaffRole
                                )
                              }
                              className="px-2 py-1 text-xs border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-950 text-[#0B2240] dark:text-slate-100 font-medium disabled:opacity-50"
                            >
                              {STAFF_ROLE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {STAFF_ROLE_LABELS[staffRole] || 'Энгийн ажилтан'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {roleGrantsInventory ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded">
                              <Unlock className="w-3 h-3" />
                              <span>Автомат ({STAFF_ROLE_LABELS[staffRole]})</span>
                            </span>
                          ) : isAdmin ? (
                            <button
                              type="button"
                              disabled={isSavingRow}
                              onClick={() =>
                                void handleToggleInventoryPermission(staff)
                              }
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors cursor-pointer disabled:opacity-50 ${
                                canViewInv
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {canViewInv ? (
                                <>
                                  <Unlock className="w-3 h-3" />
                                  <span>Зөвшөөрсөн · Хаах</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3" />
                                  <span>Хаалттай · Зөвшөөрөх</span>
                                </>
                              )}
                            </button>
                          ) : canViewInv ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded">
                              <Unlock className="w-3 h-3" />
                              <span>Нээлттэй</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded">
                              <Lock className="w-3 h-3" />
                              <span>Хязгаарлагдсан</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                          {staff.employeeCode || '—'}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-mono text-slate-700 dark:text-slate-300 block">
                            {contact?.email || '—'}
                          </span>
                          {contact?.phone && (
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              {contact.phone}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatDateTime(staff.createdAt)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: OWN REGISTRATION PROFILE EDITOR */}
      {subTab === 'profile' && (
        <form
          onSubmit={handleSaveOwnProfile}
          className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0B2240] dark:text-slate-100">
                Миний бүртгэлийн мэдээлэл
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                {authUser.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-semibold text-[#0B2240] dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 rounded">
                {STAFF_ROLE_LABELS[ownProfile?.role || 'staff']}
              </span>
              <span
                className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border ${
                  ownCanViewInventory
                    ? 'text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800'
                }`}
              >
                Тооллого: {ownCanViewInventory ? 'Нээлттэй' : 'Хязгаарлагдсан'}
              </span>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Овог нэр <span className="text-[#C2410C] dark:text-orange-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.fullName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fullName: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Нэгжийн төрөл <span className="text-[#C2410C] dark:text-orange-400">*</span>
              </label>
              <select
                value={form.unitType}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    unitType: e.target.value as StaffUnitType,
                  }))
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              >
                {STAFF_UNIT_TYPES.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Цех / Хэлтэс / Алба <span className="text-[#C2410C] dark:text-orange-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={100}
                list="dmp-profile-departments"
                value={form.department}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, department: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
              <datalist id="dmp-profile-departments">
                {departmentSuggestions.map((dep) => (
                  <option key={dep} value={dep} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Албан тушаал <span className="text-[#C2410C] dark:text-orange-400">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.position}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, position: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Ажилтны код
              </label>
              <input
                type="text"
                maxLength={32}
                value={form.employeeCode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, employeeCode: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Утасны дугаар
              </label>
              <input
                type="text"
                maxLength={24}
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-950 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-sky-400"
              />
            </div>
          </div>

          {profileStatus && (
            <div
              className={`mx-6 mb-4 px-3.5 py-2.5 rounded-md text-xs font-medium border ${
                profileStatus.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                  : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
              }`}
            >
              {profileStatus.text}
            </div>
          )}

          <div className="px-6 py-4 bg-[#F8FAFC] dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B2240] hover:bg-[#132F54] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50 rounded-md cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-orange-300" />
              <span>{savingProfile ? 'Хадгалж байна...' : 'Өөрчлөлт хадгалах'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
