"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/src/services/api-client";
import { requireData } from "@/src/services/api-result";

const policyFields = {
  allowStudentUploads: "السماح للطلاب برفع ومشاركة المواد الدراسية",
  requireAdminApprovalForAgreements: "اشتراط موافقة الإدارة لاعتماد اتفاقيات استعارة الأجهزة والكتب",
  maintenanceMode: "تفعيل وضع الصيانة المؤقتة",
} as const;

type PolicyField = keyof typeof policyFields;
type PolicySettings = Partial<Record<PolicyField, boolean>>;

const policyDescriptions: Record<PolicyField, string> = {
  allowStudentUploads: "عند التفعيل، يمكن للطلاب رفع ملخصاتهم في بنك المواد، وتخضع للمراجعة قبل النشر.",
  requireAdminApprovalForAgreements: "عند التفعيل، تتطلب الاتفاقيات موافقة الإدارة قبل أن تصبح سارية.",
  maintenanceMode: "حجب المنصة عن الطلاب مؤقتاً أثناء صيانة الخادم.",
};

function asSettings(value: unknown): PolicySettings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    (Object.keys(policyFields) as PolicyField[])
      .filter((key) => typeof record[key] === "boolean")
      .map((key) => [key, record[key]]),
  ) as PolicySettings;
}

export function AdminPolicySettings() {
  const [settings, setSettings] = useState<PolicySettings>({});
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState("");
  const [savingField, setSavingField] = useState<PolicyField | null>(null);
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadingError("");
    setNotice("");
    try {
      const data = requireData(await apiClient.get<unknown>("/admin/settings"));
      const values = asSettings(data);
      setSettings(values);
      if (Object.keys(values).length === 0) {
        setLoadingError("رد الخادم لا يحتوي مفاتيح السياسات المتوقعة. راجع عقد GET /admin/settings مع علاء.");
      }
    } catch (cause) {
      setLoadingError(cause instanceof Error ? cause.message : "تعذر تحميل سياسات المنصة من الخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (apiClient.isUsingMock()) return;
    // Load the server-owned policy values when this client component mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadSettings();
  }, [loadSettings]);

  const saveField = async (field: PolicyField) => {
    if (savingField || typeof settings[field] !== "boolean") return;
    const nextValue = !settings[field];
    setSavingField(field);
    setSaveError("");
    setNotice("");
    try {
      const response = await apiClient.patch<unknown>("/admin/settings", { [field]: nextValue });
      if (response.errors || (response.status !== undefined && response.status >= 400)) {
        requireData(response);
      }

      const refreshed = asSettings(requireData(await apiClient.get<unknown>("/admin/settings")));
      if (refreshed[field] !== nextValue) {
        setSettings(refreshed);
        throw new Error("أرسل الخادم التحديث لكن القيمة المقروءة لم تتغير؛ لم أعتبر الإعداد محفوظاً.");
      }

      setSettings(refreshed);
      setNotice("تم حفظ الإعداد والتحقق من قيمته من الخادم.");
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "تعذر حفظ الإعداد على الخادم.");
    } finally {
      setSavingField(null);
    }
  };

  return (
    <section className="p-6 sm:p-7 rounded-3xl bg-white border border-brand-border-soft shadow-xs space-y-5">
      <div className="flex items-center gap-3 pb-3 border-b border-brand-border-soft">
        <div className="w-10 h-10 rounded-xl bg-brand-surface-blue text-brand-primary flex items-center justify-center font-bold text-lg shrink-0">🛡️</div>
        <div>
          <h2 className="text-base font-black text-brand-ink">سياسات الصلاحيات والنشر</h2>
          <span className="text-xs text-brand-muted">تُقرأ وتُحفظ من إعدادات الخادم.</span>
        </div>
      </div>

      {apiClient.isUsingMock() ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
          وضع العرض التجريبي مفعّل؛ السياسات لا تتصل بالباك إند في هذا الوضع.
        </p>
      ) : (
        <>
          {loading && <p className="text-sm text-brand-muted" role="status" aria-busy="true">جارٍ تحميل السياسات من الخادم...</p>}
          {loadingError && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>{loadingError}</p>
            <button type="button" onClick={() => void loadSettings()} className="mt-3 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-bold">إعادة المحاولة</button>
          </div>}
          {saveError && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{saveError}</p>}
          {notice && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status">{notice}</p>}

          {(Object.keys(policyFields) as PolicyField[]).map((field) => {
            const configured = typeof settings[field] === "boolean";
            const enabled = settings[field] === true;
            const maintenance = field === "maintenanceMode";
            return <div key={field} className={`flex items-center justify-between gap-4 p-4 rounded-2xl border ${maintenance ? "bg-amber-50/50 border-amber-200" : "bg-brand-surface-muted border-brand-border-soft"}`}>
              <div className="space-y-0.5">
                <span className={`text-xs sm:text-sm font-bold block ${maintenance ? "text-amber-900" : "text-brand-ink"}`}>{policyFields[field]}{maintenance ? " (Maintenance Mode)" : ""}</span>
                <span className={`text-[11px] block ${maintenance ? "text-amber-800" : "text-brand-muted"}`}>{policyDescriptions[field]}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={policyFields[field]}
                disabled={loading || !configured || savingField !== null}
                onClick={() => void saveField(field)}
                className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${enabled ? maintenance ? "bg-amber-600" : "bg-brand-primary" : "bg-slate-300"}`}
              >
                <span className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${enabled ? "-translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>;
          })}
          {!loading && !loadingError && (Object.keys(policyFields) as PolicyField[]).some((field) => typeof settings[field] !== "boolean") && (
            <p className="text-xs text-amber-800" role="alert">بعض الحقول غير موجودة في رد الخادم؛ ستبقى مفاتيحها معطلة حتى يضيفها الباك إند.</p>
          )}
        </>
      )}
    </section>
  );
}
