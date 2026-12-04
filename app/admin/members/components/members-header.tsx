"use client";

import React from "react";

export function MembersHeader() {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-primary" />
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            إدارة المستخدمين
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-brand-ink tracking-tight">
          الأعضاء والطلاب
        </h1>
        <p className="text-xs sm:text-sm text-brand-muted leading-relaxed max-w-2xl">
          سجل حسابات الطلاب المسجلين في منصة UniMeta، مع متابعة حالة الحساب وتاريخ التسجيل.
        </p>
      </div>
    </div>
  );
}

