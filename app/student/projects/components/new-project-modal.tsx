"use client";

import React from "react";
import { apiClient } from "@/src/services/api-client";
import { Modal } from "@/components/shared/modal";
import type { components } from "@/types/api";

type Major = components["schemas"]["Major"];
type ProjectStage = components["schemas"]["CreateGraduationProjectRequest"]["project_stage"];

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  newTitle: string;
  onTitleChange: (v: string) => void;
  newProjectStage: ProjectStage | "";
  onProjectStageChange: (v: ProjectStage | "") => void;
  newMajor: string;
  onMajorChange: (v: string) => void;
  majors: Major[];
  majorsLoading: boolean;
  majorsError: string | null;
  onRetryMajors: () => void;
  newSupervisor: string;
  onSupervisorChange: (v: string) => void;
  newSummary: string;
  onSummaryChange: (v: string) => void;
  newNeededRole: string;
  onNeededRoleChange: (v: string) => void;
}

export function NewProjectModal({
  isOpen,
  onClose,
  onSubmit,
  newTitle,
  onTitleChange,
  newProjectStage,
  onProjectStageChange,
  newMajor,
  onMajorChange,
  majors,
  majorsLoading,
  majorsError,
  onRetryMajors,
  newSupervisor,
  onSupervisorChange,
  newSummary,
  onSummaryChange,
  newNeededRole,
  onNeededRoleChange,
}: NewProjectModalProps) {
  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <Modal.Header
          title="نشر إعلان مشروع تخرج"
          description="اعرض فكرة المشروع لاستقبال طلبات الانضمام لفريقك."
          onClose={onClose}
        />

        <Modal.Body className="p-5 sm:p-6 space-y-3.5 text-xs">
          <div className="space-y-1">
            <label className="font-bold text-brand-ink block">عنوان المشروع المقترح:</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder="مثال: نظام ذكي للتنبؤ بالأعطال باستخدام تعلم الآلة"
              className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="new-project-stage" className="font-bold text-brand-ink block">نوع المشروع:</label>
            <select
              id="new-project-stage"
              required
              value={newProjectStage}
              onChange={(e) => onProjectStageChange(e.target.value as ProjectStage | "")}
              className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
            >
              <option value="" disabled>اختر نوع المشروع</option>
              <option value="PROJECT_1">مشروع 1</option>
              <option value="PROJECT_2">مشروع 2</option>
              <option value="BOTH">مشروع 1 و2</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-brand-ink block">التخصص الأكاديمي:</label>
              <select
                value={newMajor}
                onChange={(e) => onMajorChange(e.target.value)}
                disabled={!apiClient.isUsingMock() && (majorsLoading || majors.length === 0)}
                required={!apiClient.isUsingMock()}
                className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
              >
                {apiClient.isUsingMock() ? <>
                  <option value="هندسة البرمجيات ونظم المعلومات">هندسة البرمجيات ونظم المعلومات</option>
                  <option value="علوم الحاسوب">علوم الحاسوب</option>
                  <option value="هندسة أنظمة الحاسوب">هندسة أنظمة الحاسوب</option>
                  <option value="الوسائط المتعددة">الوسائط المتعددة</option>
                  <option value="هندسة الميكاترونكس">هندسة الميكاترونكس</option>
                </> : <>
                  <option value="">{majorsLoading ? "جارٍ تحميل التخصصات…" : majorsError ?? (majors.length ? "اختر التخصص" : "لا توجد تخصصات متاحة حالياً.")}</option>
                  {majors.map(m=><option key={m.id} value={m.name}>{m.name}</option>)}
                </>}
              </select>
              {majorsError && <div className="flex flex-wrap items-center gap-2 text-[11px] text-red-600"><span>{majorsError}</span><button type="button" onClick={onRetryMajors} disabled={majorsLoading} className="underline font-bold disabled:opacity-50">إعادة المحاولة</button></div>}
            </div>

            <div className="space-y-1">
              <label className="font-bold text-brand-ink block">المشرف المقترح:</label>
              <input
                type="text"
                value={newSupervisor}
                onChange={(e) => onSupervisorChange(e.target.value)}
                placeholder="اسم الدكتور أو المدرس المقترح"
                className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-brand-ink block">ملخص الفكرة والأهداف:</label>
            <textarea
              rows={3}
              required
              value={newSummary}
              onChange={(e) => onSummaryChange(e.target.value)}
              placeholder="اشرح المشكلة والحل المقترح والتقنيات المستخدمة..."
              className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-brand-ink block">الدور الشاغر المطلوب انضمامه:</label>
            <input
              type="text"
              value={newNeededRole}
              onChange={(e) => onNeededRoleChange(e.target.value)}
              placeholder="مثال: مطور بايثون أو مهندس روبوتات أو مصمم تجربة مستخدم"
              className="w-full px-3.5 py-2 rounded-xl border border-brand-border-soft font-semibold text-brand-ink bg-brand-surface-muted"
            />
          </div>
        </Modal.Body>

        <Modal.Footer>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-brand-border-soft text-brand-ink font-semibold hover:bg-brand-surface-muted cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!apiClient.isUsingMock() && (majorsLoading || majors.length === 0 || !newMajor)}
            className="px-5 py-2 rounded-xl bg-brand-primary text-white font-bold shadow-xs hover:bg-brand-hover-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            نشر الإعلان
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
