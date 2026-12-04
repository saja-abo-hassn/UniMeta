"use client";
import { useStudentUser } from "@/src/hooks/use-student-user";
import { useStudyPlan } from "@/src/contexts/study-plan-context";

export default function StudentSettingsPage() { return <MockStudentSettingsPage/>; }
function MockStudentSettingsPage() {
  const { user, fullName } = useStudentUser();
  const { selectedPlan, hasPlanSelected } = useStudyPlan();

  const initials = fullName
    ? fullName.split(/\s+/).slice(0, 2).map((w) => w[0]).join("")
    : "ط";

  const openOnboarding = () => {
    window.dispatchEvent(new Event("unimeta_open_onboarding"));
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in" dir="rtl">
      {/* Header with Vertical Bilingual Stacking */}
      <section className="card-entrance p-6 sm:p-7 rounded-3xl bg-white border border-brand-border-soft shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-col mb-1">
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              Student Profile & Account Settings
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-ink mt-0.5">
              إعدادات الحساب والملف الشخصي
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-brand-muted leading-relaxed max-w-xl">
            عرض بيانات حسابك الأكاديمية المسجلة في UniMeta.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {user ? "الحساب مسجل" : "بيانات الحساب غير متاحة"}
          </span>
        </div>
      </section>

      {/* Profile Overview Card */}
      <section className="p-6 rounded-3xl bg-white border border-brand-border-soft shadow-xs">
        <div className="flex items-center gap-4 pb-6 border-b border-brand-border-soft">
          <div className="w-16 h-16 rounded-full bg-brand-primary text-white flex items-center justify-center font-extrabold text-xl shadow-xs">
            {initials}
          </div>
          <div>
            <h2 className="text-lg font-bold text-brand-ink">
              {fullName || "طالب جامعي"}
            </h2>
            <p className="text-xs text-brand-muted">
              {hasPlanSelected ? selectedPlan.major : (user?.faculty || "غير متوفر في بيانات الحساب")}
            </p>
            <span className="text-[10px] font-semibold text-brand-primary bg-brand-surface-blue px-2 py-0.5 rounded-md mt-1 inline-block">
              الرقم الجامعي: {user?.studentId || "غير متوفر"}
            </span>
          </div>
        </div>

        {/* Readonly Academic Record Data */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
          <div className="space-y-1">
            <span className="text-[11px] text-brand-muted font-semibold block">الكلية</span>
            <div className="p-3 rounded-xl bg-brand-surface-muted border border-brand-border-soft text-xs font-bold text-brand-ink">
              {user?.faculty || "غير متوفر في بيانات الحساب"}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-brand-muted font-semibold block">التخصص الأكاديمي</span>
            <div className="p-3 rounded-xl bg-brand-surface-muted border border-brand-border-soft text-xs font-bold text-brand-ink">
              {hasPlanSelected ? selectedPlan.major : "لم يتم اختيار الخطة الدراسية"}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-brand-muted font-semibold block">المستوى الدراسي</span>
            <div className="p-3 rounded-xl bg-brand-surface-muted border border-brand-border-soft text-xs font-bold text-brand-ink">
              غير متوفر في بيانات الحساب
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-brand-muted font-semibold block">الفصل الدراسي النشط</span>
            <div className="p-3 rounded-xl bg-brand-surface-muted border border-brand-border-soft text-xs font-bold text-brand-ink">
              غير متوفر في بيانات الحساب
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding Tour Re-trigger Section */}
      <section className="p-6 rounded-3xl bg-white border border-brand-border-soft shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-surface-blue text-brand-primary flex items-center justify-center shrink-0 border border-brand-border-soft">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-brand-ink">
              الجولة التعريفية بالمنصة
            </h3>
            <p className="text-xs text-brand-muted mt-0.5">
              إعادة استعراض الميزات الأساسية: الخطة الدراسية، الحاسبات، ومساحة التركيز والتبادل.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openOnboarding}
          className="px-4 py-2 text-xs font-bold text-brand-primary hover:text-[#0284C7] bg-brand-surface-blue hover:bg-brand-border-soft rounded-xl border border-brand-border-soft transition-colors shrink-0"
        >
          بدء الجولة التعريفية 🧭
        </button>
      </section>
    </div>
  );
}
