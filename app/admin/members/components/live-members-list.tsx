"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { components } from "@/types/api";
import { apiClient } from "@/src/services/api-client";
import { requireData } from "@/src/services/api-result";
import { PermissionGuard } from "@/components/admin/permission-guard";
import { MembersHeader } from "./members-header";

type StudentAccount = components["schemas"]["AdminStudent"];

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("ar", { dateStyle: "medium" }).format(date);
}

export function LiveMembersList() {
  const [students, setStudents] = useState<StudentAccount[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | StudentAccount["account_status"]>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = requireData(await apiClient.all<StudentAccount>("/admin/users"));
      setStudents(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل حسابات الطلاب.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetching is an external synchronization; the async result updates the rendered state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStudents();
  }, [loadStudents]);

  const counts = useMemo(() => ({
    total: students.length,
    active: students.filter((student) => student.account_status === "ACTIVE").length,
    suspended: students.filter((student) => student.account_status === "SUSPENDED").length,
  }), [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return students.filter((student) => {
      if (status !== "all" && student.account_status !== status) return false;
      return !query || student.full_name.toLocaleLowerCase().includes(query) || String(student.id).includes(query);
    });
  }, [search, status, students]);

  return (
    <PermissionGuard permission="manage_members">
      <div className="space-y-6 animate-fade-in" dir="rtl">
        <MembersHeader />

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4" aria-label="إحصائيات حسابات الطلاب">
          {[
            ["إجمالي الطلاب", counts.total, "text-brand-ink"],
            ["الحسابات النشطة", counts.active, "text-emerald-800"],
            ["الحسابات المعلقة", counts.suspended, "text-amber-800"],
          ].map(([label, count, color]) => (
            <div key={label} className="p-5 rounded-2xl bg-white border border-brand-border-soft shadow-xs space-y-1">
              <span className="text-xs font-semibold text-brand-muted block">{label}</span>
              <div className={`text-2xl sm:text-3xl font-black ${color}`}>{count}</div>
            </div>
          ))}
        </section>

        <section className="p-4 sm:p-5 rounded-2xl bg-white border border-brand-border-soft shadow-xs space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setStatus("all")} className={`px-3 py-2 rounded-lg text-xs font-bold ${status === "all" ? "bg-brand-surface-blue text-brand-primary" : "text-brand-muted"}`}>
              جميع الحسابات ({counts.total})
            </button>
            <button type="button" onClick={() => setStatus("ACTIVE")} className={`px-3 py-2 rounded-lg text-xs font-bold ${status === "ACTIVE" ? "bg-emerald-50 text-emerald-800" : "text-brand-muted"}`}>
              النشطة ({counts.active})
            </button>
            <button type="button" onClick={() => setStatus("SUSPENDED")} className={`px-3 py-2 rounded-lg text-xs font-bold ${status === "SUSPENDED" ? "bg-amber-50 text-amber-800" : "text-brand-muted"}`}>
              المعلقة ({counts.suspended})
            </button>
          </div>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث باسم الطالب أو معرّف الحساب..."
            aria-label="ابحث باسم الطالب أو معرّف الحساب"
            className="w-full px-4 py-2.5 rounded-xl border border-brand-border-soft bg-brand-surface-muted text-xs sm:text-sm font-semibold text-brand-ink focus:outline-none focus:border-brand-primary focus:bg-white"
          />
          <p className="text-xs text-brand-muted">المعروض من بيانات الخادم: اسم الطالب، معرّف الحساب، حالة الحساب، وتاريخ التسجيل.</p>
        </section>

        <section className="bg-white rounded-2xl border border-brand-border-soft overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-12 text-center text-sm text-brand-muted" role="status" aria-busy="true">جارٍ تحميل حسابات الطلاب...</div>
          ) : error ? (
            <div className="p-8 text-center space-y-3" role="alert">
              <p className="font-bold text-red-700">تعذر تحميل حسابات الطلاب</p>
              <p className="text-sm text-brand-muted">{error}</p>
              <button type="button" onClick={() => void loadStudents()} className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-bold">إعادة المحاولة</button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <h2 className="text-base font-bold text-brand-ink">{students.length ? "لا توجد حسابات مطابقة للبحث" : "لا توجد حسابات طلاب في الخادم"}</h2>
              <p className="text-xs text-brand-muted">{students.length ? "جرّب اسماً أو معرّف حساب آخر." : "ستظهر هنا حسابات الطلاب التي أنشأها التسجيل عند توفرها في الباك إند."}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead><tr className="bg-brand-surface-muted border-b border-brand-border-soft text-brand-muted font-semibold">
                  <th className="py-3 px-4 text-start">معرّف الحساب</th>
                  <th className="py-3 px-4 text-start">اسم الطالب</th>
                  <th className="py-3 px-4 text-start">تاريخ التسجيل</th>
                  <th className="py-3 px-4 text-start">حالة الحساب</th>
                </tr></thead>
                <tbody className="divide-y divide-brand-border-soft/60">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-brand-surface-muted transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-brand-primary" dir="ltr">{student.id}</td>
                      <td className="py-3.5 px-4 font-bold text-brand-ink">{student.full_name}</td>
                      <td className="py-3.5 px-4 text-brand-muted">{formatDate(student.created_at)}</td>
                      <td className="py-3.5 px-4"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${student.account_status === "ACTIVE" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                        {student.account_status === "ACTIVE" ? "نشط" : "معلق"}
                      </span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </PermissionGuard>
  );
}
