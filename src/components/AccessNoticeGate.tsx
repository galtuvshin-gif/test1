import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Lock,
  LogIn,
  LogOut,
  Moon,
  ShieldAlert,
  Sun,
  UserPlus,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DMP_IMAGES } from '../data/defaultReportData';
import { useTheme } from '../hooks/useThemeMode';
import {
  AccessAcceptanceLog,
  STAFF_UNIT_TYPES,
  StaffDirectoryProfile,
  StaffPrivateContact,
  StaffRegistrationInput,
  StaffUnitType,
} from '../types/access';
import {
  registerAndAcceptNotice,
  signInWithGoogle,
  signOutUser,
  validateRegistrationInput,
} from '../services/accessRegistry';

interface AccessNoticeGateProps {
  companyName: string;
  orderNumber: string;
  departmentSuggestions: string[];
  authReady: boolean;
  authUser: User | null;
  existingProfile: StaffDirectoryProfile | null;
  existingPrivate: StaffPrivateContact | null;
  profileLoading: boolean;
  onAccept: (result: {
    log: AccessAcceptanceLog;
    profile: StaffDirectoryProfile;
    privateContact: StaffPrivateContact;
  }) => void;
}

export const AccessNoticeGate: React.FC<AccessNoticeGateProps> = ({
  companyName,
  orderNumber,
  departmentSuggestions,
  authReady,
  authUser,
  existingProfile,
  existingPrivate,
  profileLoading,
  onAccept,
}) => {
  const [confirmed, setConfirmed] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { isDark, toggleTheme } = useTheme();

  const [form, setForm] = useState<StaffRegistrationInput>({
    fullName: '',
    unitType: 'Цех',
    department: '',
    position: '',
    employeeCode: '',
    phone: '',
  });

  useEffect(() => {
    if (existingProfile) {
      setForm({
        fullName: existingProfile.fullName || '',
        unitType: existingProfile.unitType || 'Цех',
        department: existingProfile.department || '',
        position: existingProfile.position || '',
        employeeCode: existingProfile.employeeCode || '',
        phone: existingPrivate?.phone || '',
      });
      setIsEditingProfile(false);
    } else if (authUser) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || authUser.displayName || '',
      }));
      setIsEditingProfile(true);
    }
  }, [existingProfile, existingPrivate, authUser]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Нэвтрэх цонх хаагдлаа. Дахин оролдоно уу.'
          : 'Google бүртгэлээр нэвтрэхэд алдаа гарлаа. Дахин оролдоно уу.';
      setErrorMsg(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSwitchAccount = async () => {
    setErrorMsg(null);
    setConfirmed(false);
    await signOutUser();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!authUser) {
      setErrorMsg('Эхлээд Google бүртгэлээр нэвтэрч баталгаажуулна уу.');
      return;
    }
    const validationError = validateRegistrationInput(form);
    if (validationError) {
      setErrorMsg(validationError);
      setIsEditingProfile(true);
      return;
    }
    if (!confirmed) {
      setErrorMsg('Нууцлал ба дотоод ашиглалтын нөхцөлийг зөвшөөрөх сонголтыг чагтална уу.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerAndAcceptNotice({
        user: authUser,
        input: form,
        existingProfile,
        existingPrivate,
        orderNumber,
      });
      onAccept(result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Бүртгэл болон зөвшөөрлийг хадгалахад алдаа гарлаа.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const showRegistrationFields = !existingProfile || isEditingProfile;

  return (
    <div className="min-h-screen v35-ambient-bg text-[#0F172A] dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="max-w-[660px] w-full v35-card rounded-3xl overflow-hidden shadow-2xl"
      >
        {/* Top Dark Indigo Corporate Header */}
        <div className="bg-gradient-to-r from-[#0A1633] via-[#0E1E46] to-[#162959] px-6 sm:px-7 py-5 text-white space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="bg-white/95 px-3 py-1.5 rounded-xl shadow-xs">
              <img
                src={DMP_IMAGES.logoColor}
                alt="Дарханы Төмөрлөгийн Үйлдвэр ХХК"
                className="h-7 w-auto object-contain select-none"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                title={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
                aria-label={isDark ? 'Өдрийн горим руу шилжих' : 'Шөнийн горим руу шилжих'}
              >
                {isDark ? (
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Moon className="w-3.5 h-3.5 text-indigo-200" />
                )}
                <span className="hidden sm:inline">
                  {isDark ? 'Өдрийн горим' : 'Шөнийн горим'}
                </span>
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-indigo-200">
                <Lock className="w-3.5 h-3.5 text-orange-300" />
                Дотоод систем
              </span>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-white/10 border border-white/15 rounded-2xl shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5 text-orange-300" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Дотоод ашиглалт ба{' '}
                <span className="font-editorial-italic text-indigo-200 font-medium">
                  нууцлалын
                </span>{' '}
                анхааруулга
              </h1>
              <p className="text-xs text-indigo-200/80 mt-0.5">
                {companyName} · Үндсэн хөрөнгийн бүртгэл, тайлангийн систем
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-7 space-y-4 sm:space-y-5">
          {/* Confidentiality Terms Box */}
          <div className="bg-slate-50/90 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 space-y-2.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
            <p>
              <strong className="text-[#0B1736] dark:text-slate-100">1. Зөвхөн албан ажлын хэрэгцээнд: </strong>
              Энэхүү сайт нь зөвхөн <strong>“Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн</strong>{' '}
              үндсэн хөрөнгийн тооллого, шилжүүлэг, актлах санал болон бүртгэл тооцооны
              дотоод ажлын хэрэгцээнд зориулагдсан болно.
            </p>
            <p>
              <strong className="text-[#0B1736] dark:text-slate-100">2. Зөвшөөрөгдсөн ажилтны бүртгэл: </strong>
              Системд хандах эрх бүхий ажилтан өөрийн бүртгэлийг үүсгэж баталгаажуулснаар
              зөвшөөрлийн бүртгэлд нэр, албан тушаал болон цаг хугацаа хадгалагдана.
            </p>
            <p className="text-[#9A3412] dark:text-orange-300">
              <strong className="text-[#7C2D12] dark:text-orange-200">3. Мэдээлэл гадагш задруулахгүй байх: </strong>
              Систем дэх үндсэн хөрөнгийн үнийн дүн, тоо хэмжээ, акт, баримт, фото зураг болон
              бусад дотоод мэдээллийг гадагш задруулах, хуулбарлан тараах, зөвшөөрөлгүй гуравдагч
              этгээдэд дамжуулахыг хатуу хориглоно.
            </p>
          </div>

          {/* Step 1: Identity Sign-In OR Step 2: Staff Registration */}
          {!authReady ? (
            <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-xs text-slate-600 dark:text-slate-300 text-center">
              Хэрэглэгчийн холболтыг шалгаж байна...
            </div>
          ) : !authUser ? (
            <div className="border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 sm:p-5 bg-white dark:bg-slate-900/80 space-y-3">
              <div className="flex items-start gap-3">
                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/70 rounded-xl shrink-0">
                  <UserPlus className="w-4 h-4 text-[#0B1736] dark:text-indigo-300" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0B1736] dark:text-slate-100">
                    1-р алхам: Ажилтны баталгаажуулалт ба Бүртгэл
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                    Хэн зөвшөөрснийг бүртгэж авахын тулд эхлээд өөрийн Google бүртгэлээр нэвтэрч
                    ажилтны мэдээллээ бүртгүүлнэ үү.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-50 rounded-2xl shadow-sm transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-orange-300" />
                <span>
                  {isSigningIn
                    ? 'Нэвтэрч байна...'
                    : 'Google бүртгэлээр нэвтрэх / Бүртгүүлэх'}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Signed-In Account Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                      Баталгаажсан бүртгэл
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#0B2240] dark:text-slate-100 truncate block">
                      {authUser.email}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-200 hover:text-[#0B2240] dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Өөр бүртгэлээр солих</span>
                </button>
              </div>

              {profileLoading ? (
                <div className="p-4 border border-slate-200 dark:border-slate-700 rounded-md text-xs text-slate-500 dark:text-slate-400 text-center">
                  Ажилтны бүртгэлийг ачаалж байна...
                </div>
              ) : showRegistrationFields ? (
                <div className="border border-slate-200 dark:border-slate-700 rounded-md p-4 space-y-3 bg-white dark:bg-slate-900/80">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <div>
                      <h2 className="text-xs font-bold text-[#0B2240] dark:text-slate-100">
                        {existingProfile
                          ? 'Ажилтны бүртгэлийн мэдээлэл шинэчлэх'
                          : 'Ажилтны бүртгэл үүсгэх'}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Таны нэр болон албан тушаал зөвшөөрлийн бүртгэлд хадгалагдана
                      </p>
                    </div>
                    {existingProfile && (
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-[#0B2240] dark:hover:text-white cursor-pointer"
                      >
                        Болих
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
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
                        placeholder="Ж: Ө.Галтүвшин"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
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
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      >
                        {STAFF_UNIT_TYPES.map((ut) => (
                          <option key={ut} value={ut}>
                            {ut}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Цех / Хэлтэс / Алба <span className="text-[#C2410C] dark:text-orange-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        list="dmp-department-suggestions"
                        value={form.department}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, department: e.target.value }))
                        }
                        placeholder="Ж: ГҮ-Уд эсвэл БҮЦ"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      />
                      <datalist id="dmp-department-suggestions">
                        {departmentSuggestions.map((dep) => (
                          <option key={dep} value={dep} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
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
                        placeholder="Ж: Үндсэн хөрөнгийн нярав"
                        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Ажилтны код
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={form.employeeCode}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            employeeCode: e.target.value,
                          }))
                        }
                        placeholder="Заавал биш"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Утасны дугаар
                      </label>
                      <input
                        type="text"
                        maxLength={24}
                        value={form.phone}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="99xxxxxx"
                        className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 text-[#0F172A] dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:border-[#0B2240] dark:focus:border-indigo-400"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-700 rounded-md p-4 bg-white dark:bg-slate-900/80 flex items-start justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Бүртгэлтэй ажилтны мэдээлэл
                    </div>
                    <div className="font-bold text-sm text-[#0B2240] dark:text-slate-100">
                      {existingProfile.fullName}
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      {existingProfile.unitType} · {existingProfile.department} ·{' '}
                      {existingProfile.position}
                    </div>
                    {(existingProfile.employeeCode || existingPrivate?.phone) && (
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {existingProfile.employeeCode
                          ? `Код: ${existingProfile.employeeCode}`
                          : ''}
                        {existingProfile.employeeCode && existingPrivate?.phone
                          ? ' · '
                          : ''}
                        {existingPrivate?.phone
                          ? `Утас: ${existingPrivate.phone}`
                          : ''}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B2240] dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded cursor-pointer shrink-0"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Засах</span>
                  </button>
                </div>
              )}

              {/* Mandatory Confirmation Checkbox */}
              <label className="flex items-start gap-3 p-4 border border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 rounded-2xl hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-[#0B1736] dark:text-indigo-500 focus:ring-[#0B1736] shrink-0"
                />
                <span className="text-xs sm:text-[13px] font-medium text-[#0B1736] dark:text-slate-100 leading-snug">
                  Би “Дарханы Төмөрлөгийн Үйлдвэр” ХХК-ийн зөвшөөрөгдсөн ажилтан болохоо
                  баталж, дээрх бүртгэлээ үнэн зөв бөглөн, мэдээллийг гадагш задруулахгүйгээр
                  зөвхөн ажлын хэрэгцээнд ашиглахыг хүлээн зөвшөөрч байна.
                </span>
              </label>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 rounded-2xl text-xs font-medium text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-7 py-3.5 sm:py-4 bg-slate-50/80 dark:bg-slate-900/70 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {orderNumber} дүгээр тушаал · Зөвшөөрлийн бүртгэл
          </span>
          {authUser && (
            <button
              type="submit"
              disabled={!confirmed || isSubmitting || profileLoading}
              className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-5 min-h-[44px] py-2.5 text-xs font-semibold text-white bg-[#0B1736] hover:bg-[#14295C] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-2xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {isSubmitting
                  ? 'Бүртгэж байна...'
                  : existingProfile
                  ? 'Зөвшөөрч үргэлжлүүлэх'
                  : 'Бүртгэж, зөвшөөрч үргэлжлүүлэх'}
              </span>
              <ArrowRight className="w-4 h-4 text-orange-300" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
