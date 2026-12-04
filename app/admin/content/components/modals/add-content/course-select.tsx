"use client";

import React, { useState } from "react";

export interface CourseOption {
  id: string;
  code: string;
  name: string;
  subjectId?: string;
}

interface CourseSelectProps {
  courses: CourseOption[];
  selectedCourseId: string;
  onChange: (course: CourseOption | null) => void;
  error?: string;
}

export function CourseSelect({
  courses,
  selectedCourseId,
  onChange,
  error,
}: CourseSelectProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const selectedCourse = courses.find((course) => course.id === selectedCourseId);
  const visibleQuery = selectedCourse ? `[${selectedCourse.code}] ${selectedCourse.name}` : query;
  const filteredCourses = courses.filter((course) =>
    `${course.code} ${course.name}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  );

  return (
    <div className="space-y-1.5 text-start">
      <div className="flex items-center justify-between">
        <label htmlFor="course-select-input" className="text-xs font-bold text-brand-ink block">
          المادة الدراسية <span className="text-red-500">*</span>
        </label>
        <span className="text-[10px] text-brand-muted">إجباري لربط المحتوى بالخطة</span>
      </div>

      <input
        id="course-select-input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls="course-select-options"
        autoComplete="off"
        value={visibleQuery}
        onFocus={() => setIsOpen(true)}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 100)}
        onChange={(event) => {
          const value = event.target.value;
          setQuery(value);
          setIsOpen(true);
          if (selectedCourse && value !== `[${selectedCourse.code}] ${selectedCourse.name}`) onChange(null);
        }}
        placeholder="اكتب اسم المادة أو رمزها للبحث ضمن مواد الخطة"
        className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold text-brand-ink bg-white transition-colors focus:outline-none ${
          error ? "border-red-400 bg-red-50/30" : "border-brand-border-soft focus:border-brand-primary"
        }`}
      />

      {isOpen && (
        <ul id="course-select-options" role="listbox" className="max-h-48 overflow-y-auto rounded-xl border border-brand-border-soft bg-white shadow-sm">
          {filteredCourses.length === 0 ? (
            <li className="px-3 py-2 text-xs text-brand-muted" role="status">لا توجد مواد مطابقة في الخطة المختارة.</li>
          ) : filteredCourses.map((course) => (
            <li key={course.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={course.id === selectedCourseId}
                disabled={course.subjectId === undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (course.subjectId === undefined) return;
                  setQuery("");
                  setIsOpen(false);
                  onChange(course);
                }}
                className="w-full px-3 py-2 text-start text-xs font-semibold text-brand-ink hover:bg-brand-surface-blue disabled:cursor-not-allowed disabled:text-brand-muted"
              >
                [{course.code}] {course.name}{course.subjectId === undefined ? " — لا توجد مادة مكتبية مرتبطة" : ""}
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="text-[11px] text-red-600 font-medium" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

