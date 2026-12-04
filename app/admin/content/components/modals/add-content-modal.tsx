"use client";

import React, { useMemo, useRef, useState } from "react";
import { Modal } from "@/components/shared/modal";
import { ContentFormData } from "../../types";
import { useContentUpload } from "./add-content/use-content-upload";
import { ContentForm } from "./add-content/content-form";
import { CourseOption } from "./add-content/course-select";
import { ContentFormValues, ContentFormErrors } from "./add-content/types";
import type { LibrarySubject } from "@/src/services/library-service";
import { universityPlansService, type UniversityPlan } from "@/src/services/university-plans-service";

interface AddContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  formData: ContentFormData;
  setFormData: React.Dispatch<React.SetStateAction<ContentFormData>>;
  formError: string;
  isUploading: boolean;
  availableCourses: CourseOption[];
  librarySubjects: LibrarySubject[];
  academicPlans: UniversityPlan[];
  areAcademicPlansLoading: boolean;
  academicPlansError: string;
  retryAcademicPlans: () => void;
  isMock: boolean;
  onSubmit: (file: File | null, subjectId: string) => Promise<boolean>;
}

export function AddContentModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  formError: externalError,
  isUploading,
  availableCourses,
  librarySubjects,
  academicPlans,
  areAcademicPlansLoading,
  academicPlansError,
  retryAcademicPlans,
  isMock,
  onSubmit,
}: AddContentModalProps) {
  const { uploadState, handleFile, removeFile, resetUpload } = useContentUpload();

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [planCourses, setPlanCourses] = useState<CourseOption[]>([]);
  const [isLoadingPlanCourses, setIsLoadingPlanCourses] = useState(false);
  const [planCoursesError, setPlanCoursesError] = useState("");
  const planRequestSequence = useRef(0);
  const [internalErrors, setInternalErrors] = useState<ContentFormErrors>({});
  const selectedCourseOptions = isMock
    ? availableCourses.map((course) => ({ ...course, subjectId: course.id }))
    : planCourses;

  const formValues: ContentFormValues = useMemo(
    () => ({
      courseId: selectedCourseId,
      courseName: formData.courseName,
      courseCode: formData.courseCode,
      type:
        formData.category === "الكتب"
          ? "مصدر"
          : formData.category === "الفيديوهات"
          ? "شرح"
          : formData.category === "النماذج السابقة"
          ? "امتحان"
          : "ملخص",
      category: formData.category,
      title: formData.title,
      description: formData.description,
      author: formData.author,
      status: formData.status,
      url: formData.url,
    }),
    [formData, selectedCourseId]
  );

  const handleCourseChange = (course: CourseOption | null) => {
    if (!course) {
      setSelectedCourseId("");
      setFormData((prev) => ({ ...prev, courseName: "", courseCode: "" }));
      return;
    }
    setSelectedCourseId(course.id);
    setFormData((prev) => ({
      ...prev,
      courseName: course.name,
      courseCode: course.code,
    }));
    setInternalErrors((prev) => ({ ...prev, courseId: undefined }));
  };

  const loadPlanCourses = async (planId: string) => {
    const sequence = ++planRequestSequence.current;
    setIsLoadingPlanCourses(true);
    setPlanCoursesError("");
    setPlanCourses([]);
    try {
      const plan = academicPlans.find((item) => String(item.id) === planId);
      if (!plan) throw new Error("تعذر العثور على الخطة المختارة.");
      const details = await universityPlansService.details(plan.id);
      if (sequence !== planRequestSequence.current) return;
      setPlanCourses(details.courses.map((course) => {
        const subject = librarySubjects.find((item) =>
          item.major_id === plan.major_id &&
          item.subject_code.trim().toUpperCase() === course.course_code.trim().toUpperCase()
        );
        return {
          id: String(course.id),
          code: course.course_code,
          name: course.course_name,
          subjectId: subject ? String(subject.id) : undefined,
        };
      }));
    } catch (error) {
      if (sequence === planRequestSequence.current) {
        setPlanCoursesError(error instanceof Error ? error.message : "تعذر تحميل مواد الخطة.");
      }
    } finally {
      if (sequence === planRequestSequence.current) setIsLoadingPlanCourses(false);
    }
  };

  const handlePlanChange = (planId: string) => {
    setSelectedPlanId(planId);
    setSelectedCourseId("");
    setFormData((prev) => ({ ...prev, courseName: "", courseCode: "" }));
    setInternalErrors((prev) => ({ ...prev, courseId: undefined }));
    if (planId) void loadPlanCourses(planId);
    else {
      planRequestSequence.current += 1;
      setPlanCourses([]);
      setPlanCoursesError("");
      setIsLoadingPlanCourses(false);
    }
  };

  const handleFormValuesChange = (
    updater: (prev: ContentFormValues) => ContentFormValues
  ) => {
    const updated = updater(formValues);
    setFormData((prev) => ({
      ...prev,
      title: updated.title,
      category: updated.category,
      description: updated.description,
      author: updated.author,
      status: updated.status,
      url: updated.url,
    }));
    if (updated.title.trim()) {
      setInternalErrors((prev) => ({ ...prev, title: undefined }));
    }
  };

  const handleFileSelect = (file: File) => {
    const ok = handleFile(file);
    if (ok) {
      setFormData((prev) => ({
        ...prev,
        title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
        fileSize: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      }));
      setInternalErrors((prev) => ({ ...prev, file: undefined }));
    }
  };

  const handleFileRemove = () => {
    removeFile();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploading || uploadState.isUploading) return;
    const errors: ContentFormErrors = {};

    if (!selectedCourseId || !formData.courseName.trim()) {
      errors.courseId = "اختر الخطة أولاً، ثم مادة من موادها.";
    } else if (!isMock && !selectedCourseOptions.find((course) => course.id === selectedCourseId)?.subjectId) {
      errors.courseId = "لا توجد مادة مكتبية مرتبطة بهذا المساق حتى الآن.";
    }
    if (!formData.title.trim()) {
      errors.title = "يرجى كتابة عنوان واضح للمحتوى التعليمي.";
    }
    if (!isMock && !uploadState.file) {
      errors.file = "أرفق الملف التعليمي قبل النشر.";
    }

    if (Object.keys(errors).length > 0) {
      setInternalErrors(errors);
      return;
    }

    const selectedCourse = selectedCourseOptions.find((course) => course.id === selectedCourseId);
    const subjectId = isMock ? selectedCourseId : selectedCourse?.subjectId;
    if (!subjectId) return;

    if (await onSubmit(uploadState.file, subjectId)) {
      resetUpload();
      setSelectedCourseId("");
      setSelectedPlanId("");
      setPlanCourses([]);
      setInternalErrors({});
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    resetUpload();
    setSelectedCourseId("");
    setSelectedPlanId("");
    planRequestSequence.current += 1;
    setPlanCourses([]);
    setPlanCoursesError("");
    setInternalErrors({});
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <Modal.Header
          title="إضافة ملف تعليمي للمادة"
          description="اختر الخطة والمادة التابعة لها، ثم ارفع الملف لربطه بمكتبة المادة"
          onClose={handleClose}
        />

        <Modal.Body className="p-6">
          {!isMock && (
            <div className="mb-4 space-y-1.5 text-start">
              <label htmlFor="content-plan-select" className="block text-xs font-bold text-brand-ink">
                الخطة الدراسية <span className="text-red-500">*</span>
              </label>
              <select
                id="content-plan-select"
                required
                value={selectedPlanId}
                disabled={areAcademicPlansLoading || academicPlans.length === 0}
                onChange={(event) => handlePlanChange(event.target.value)}
                className="w-full rounded-xl border border-brand-border-soft bg-white px-3 py-2 text-xs font-semibold text-brand-ink focus:border-brand-primary focus:outline-none sm:text-sm"
              >
                <option value="">-- اختر الخطة الدراسية --</option>
                {academicPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.plan_name} · {plan.plan_year}
                  </option>
                ))}
              </select>
              {areAcademicPlansLoading && <p role="status" className="text-[11px] text-brand-muted">جارٍ تحميل الخطط...</p>}
              {academicPlansError && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-red-600" role="alert">
                  <span>{academicPlansError}</span>
                  <button type="button" onClick={retryAcademicPlans} className="rounded-lg border border-red-200 px-2 py-1 font-bold">إعادة المحاولة</button>
                </div>
              )}
              {!areAcademicPlansLoading && !academicPlansError && academicPlans.length === 0 && (
                <p role="status" className="text-[11px] text-brand-muted">لا توجد خطط منشورة من الخادم حالياً.</p>
              )}
              {isLoadingPlanCourses && <p role="status" className="text-[11px] text-brand-muted">جارٍ تحميل مواد الخطة...</p>}
              {planCoursesError && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-red-600" role="alert">
                  <span>{planCoursesError}</span>
                  <button type="button" onClick={() => void loadPlanCourses(selectedPlanId)} className="rounded-lg border border-red-200 px-2 py-1 font-bold">إعادة المحاولة</button>
                </div>
              )}
            </div>
          )}
          <ContentForm
            values={formValues}
            errors={{
              ...internalErrors,
              general: externalError || internalErrors.general,
            }}
            courses={selectedCourseOptions}
            courseSelectResetKey={selectedPlanId}
            uploadState={uploadState}
            onCourseChange={handleCourseChange}
            onValuesChange={handleFormValuesChange}
            onFileSelect={handleFileSelect}
            onFileRemove={handleFileRemove}
          />
        </Modal.Body>

        <Modal.Footer>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl border border-brand-border-soft text-xs font-bold text-brand-muted hover:bg-brand-surface-muted cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={isUploading || uploadState.isUploading || !selectedCourseId}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover-medium disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
          >
            {(isUploading || uploadState.isUploading) && (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            <span>حفظ ورفع المحتوى</span>
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
