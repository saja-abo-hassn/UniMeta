"use client";

import { useInterestsQuiz } from "./hooks/use-interests-quiz";
import { InterestsHeader } from "./components/interests-header";
import { QuizQuestionCard } from "./components/quiz-question-card";
import { QuizResultView } from "./components/quiz-result-view";

export default function StudentInterestsPage() {
  const quiz = useInterestsQuiz();

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <InterestsHeader />
      <div className="max-w-3xl mx-auto">
        {quiz.screen === "loading" && (
          <div className="p-8 rounded-3xl bg-white border border-brand-border-soft text-center text-sm text-brand-muted" role="status">جارٍ تحميل اختبار الميول من الخادم...</div>
        )}

        {quiz.screen === "unavailable" && (
          <div className="p-8 rounded-3xl bg-white border border-brand-border-soft text-center space-y-3">
            <h2 className="text-lg font-bold text-brand-ink">الاختبار غير متاح حالياً</h2>
            <p className="text-sm text-brand-muted">لا توجد نسخة اختبار مفعّلة على الخادم بعد.</p>
            <button type="button" onClick={quiz.retry} className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-bold">إعادة المحاولة</button>
          </div>
        )}

        {quiz.screen === "error" && (
          <div className="p-6 rounded-3xl bg-white border border-red-200 space-y-3" role="alert">
            <p className="text-sm text-red-700">{quiz.error}</p>
            <button type="button" onClick={quiz.retry} className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-sm font-bold">إعادة المحاولة</button>
          </div>
        )}

        {quiz.screen === "ready" && (
          <div className="p-8 rounded-3xl bg-white border border-brand-border-soft shadow-xs text-center space-y-4">
            <h2 className="text-xl font-extrabold text-brand-ink">{quiz.test?.title}</h2>
            <p className="text-sm text-brand-muted">الأسئلة والإجابات والنتيجة تأتي من الخادم. النتيجة إرشادية ولا تختار خطة نيابةً عنك.</p>
            <p className="text-xs text-brand-subtle">عدد الأسئلة: {quiz.test?.question_count} · النسخة: {quiz.test?.version_label}</p>
            {quiz.error && <p role="alert" className="text-sm text-red-700">{quiz.error}</p>}
            <button type="button" disabled={quiz.busy} onClick={() => void quiz.startNewAttempt()} className="px-6 py-3 rounded-xl bg-brand-primary text-white font-bold disabled:opacity-50">
              {quiz.busy ? "جارٍ بدء الاختبار..." : "ابدئي الاختبار"}
            </button>
          </div>
        )}

        {quiz.screen === "in_progress" && quiz.currentQuestion && (
          <>
            {quiz.error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{quiz.error}</p>}
            <QuizQuestionCard
              currentIdx={quiz.currentIdx}
              currentQuestion={quiz.currentQuestion}
              questionCount={quiz.questions.length}
              progressPercent={quiz.progressPercent}
              selectedOptionId={quiz.selectedOptionId}
              hasRestoredProgress={quiz.hasRestoredProgress}
              busy={quiz.busy}
              onSelectOption={(optionId) => void quiz.handleSelectOption(optionId)}
              onPrevious={quiz.handlePrevious}
              onRestart={quiz.handleRestart}
            />
          </>
        )}

        {quiz.screen === "finished" && quiz.result && <QuizResultView result={quiz.result} onRestart={quiz.handleRestart} />}
      </div>
    </div>
  );
}
