import Image from "next/image";
import type { InterestResult } from "@/src/services/interests-service";

interface QuizResultViewProps {
  result: InterestResult;
  onRestart: () => void;
}

export function QuizResultView({ result, onRestart }: QuizResultViewProps) {
  return (
    <div className="p-6 sm:p-9 rounded-3xl bg-white border border-brand-border-soft shadow-sm space-y-7 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-center gap-4 p-5 rounded-2xl bg-gradient-to-r from-brand-surface-blue via-[#F4FAFF] to-brand-surface-blue border border-[#BEE3F8]">
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 mascot-stationary-float select-none">
          <Image src="/mascot/think.png" alt="مساعد UniMeta" fill className="object-contain drop-shadow-md" />
        </div>
        <div className="text-center sm:text-start">
          <span className="text-xs font-bold text-brand-primary block">نتيجة مقياس الميول الأكاديمية</span>
          <h2 className="text-xl sm:text-2xl font-black text-brand-ink mt-0.5">ملخص ميولك</h2>
          <p className="text-xs text-brand-muted mt-1">النتيجة إرشادية فقط ولا تحدد تخصصاً أو خطة دراسية.</p>
        </div>
      </div>

      {result.categories.length ? (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-brand-ink">المجالات الأقرب لإجاباتك</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {result.categories.map((category) => (
              <article key={category.code} className="p-4 rounded-2xl bg-brand-surface-muted border border-brand-border-soft space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-brand-ink">{category.name}</h4>
                  <span className="shrink-0 text-xs font-extrabold text-brand-primary bg-white px-2 py-0.5 rounded-md border border-brand-border-soft">{category.percentage}%</span>
                </div>
                <p className="text-xs text-brand-muted leading-relaxed">{category.description}</p>
                <div className="h-1.5 rounded-full bg-white border border-brand-border-soft overflow-hidden">
                  <div className="h-full bg-brand-primary rounded-full" style={{ width: `${category.percentage}%` }} />
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <p role="status" className="p-4 rounded-xl bg-brand-surface-blue text-sm text-brand-muted">أُرسلت إجاباتك، لكن لا توجد مجالات مصنفة في نتيجة الخادم.</p>
      )}

      <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs leading-relaxed">
        هذه مؤشرات استرشادية غير تشخيصية، ولا تربط النتيجة بخطة أو قرار قبول جامعي.
      </div>

      <div className="text-[11px] text-brand-subtle">نسخة الاختبار: {result.version_label} · وقت الإكمال: {new Date(result.submitted_at).toLocaleString("ar")}</div>

      <div className="pt-2 flex justify-center">
        <button type="button" onClick={onRestart} className="w-full sm:w-auto px-5 py-3 rounded-xl border border-brand-border-soft text-brand-copy-muted hover:bg-[#F0F6FA] hover:text-brand-ink font-semibold text-xs transition-colors">
          العودة إلى الاختبار
        </button>
      </div>
    </div>
  );
}
