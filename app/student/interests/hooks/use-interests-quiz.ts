"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/src/services/api-client";
import { ApiError } from "@/src/services/api-result";
import { interestsService, type ActiveInterestTest, type InterestAttempt, type InterestResult } from "@/src/services/interests-service";

type ScreenState = "loading" | "ready" | "in_progress" | "finished" | "unavailable" | "error";
const EMPTY_QUESTIONS: ActiveInterestTest["questions"] = [];

export function useInterestsQuiz() {
  const [screen, setScreen] = useState<ScreenState>("loading");
  const [test, setTest] = useState<ActiveInterestTest | null>(null);
  const [attempt, setAttempt] = useState<InterestAttempt | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<InterestResult | null>(null);
  const [hasRestoredProgress, setHasRestoredProgress] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setScreen("loading");
    setError(null);
    if (apiClient.isUsingMock()) {
      setScreen("error");
      setError("اختبار الميول يحتاج اتصالاً بالخادم، وهو غير متاح في وضع البيانات التجريبية.");
      return;
    }
    try {
      const activeTest = await interestsService.activeTest(signal);
      if (!activeTest) {
        setTest(null);
        setAttempt(null);
        setScreen("unavailable");
        return;
      }
      setTest(activeTest);

      const attempts = await interestsService.attempts(signal);
      const latestInProgress = attempts.find((item) => item.status === "IN_PROGRESS");
      if (latestInProgress) {
        const savedAttempt = await interestsService.attempt(latestInProgress.id, signal);
        if (savedAttempt.status === "IN_PROGRESS") {
          const restoredAnswers = Object.fromEntries(savedAttempt.answers.map((answer) => [answer.question_id, answer.option_id]));
          const firstUnanswered = savedAttempt.questions.findIndex((question) => restoredAnswers[question.id] === undefined);
          setAttempt(savedAttempt);
          setAnswers(restoredAnswers);
          setHasRestoredProgress(true);
          setCurrentIdx(firstUnanswered === -1 ? Math.max(savedAttempt.questions.length - 1, 0) : firstUnanswered);
          setScreen("in_progress");
          return;
        }
      }
      setAttempt(null);
      setAnswers({});
      setHasRestoredProgress(false);
      setCurrentIdx(0);
      setScreen("ready");
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === "AbortError") return;
      setScreen("error");
      setError(loadError instanceof Error ? loadError.message : "تعذر تحميل اختبار الميول.");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  const questions = attempt?.questions ?? test?.questions ?? EMPTY_QUESTIONS;
  const currentQuestion = questions[currentIdx] ?? null;
  const progressPercent = questions.length ? Math.round(((currentIdx + 1) / questions.length) * 100) : 0;
  const selectedOptionId = currentQuestion ? answers[currentQuestion.id] : undefined;

  const startNewAttempt = useCallback(async () => {
    if (!test || busy) return;
    if (attempt?.status === "IN_PROGRESS" && !window.confirm("بدء اختبار جديد سيُنهي المحاولة الحالية غير المكتملة. هل تريد المتابعة؟")) return;
    setBusy(true);
    setError(null);
    try {
      const newAttempt = await interestsService.start(test.id);
      setAttempt(newAttempt);
      setAnswers(Object.fromEntries(newAttempt.answers.map((answer) => [answer.question_id, answer.option_id])));
      setHasRestoredProgress(false);
      setCurrentIdx(0);
      setResult(null);
      setScreen("in_progress");
    } catch (startError) {
      setError(startError instanceof Error ? startError.message : "تعذر بدء الاختبار.");
    } finally {
      setBusy(false);
    }
  }, [attempt, busy, test]);

  const handleSelectOption = useCallback(async (optionId: number) => {
    if (!attempt || !currentQuestion || busy) return;
    const nextAnswers = { ...answers, [currentQuestion.id]: optionId };
    const answerRows = Object.entries(nextAnswers).map(([questionId, selectedId]) => ({ question_id: Number(questionId), option_id: selectedId }));
    setAnswers(nextAnswers);
    setBusy(true);
    setError(null);
    try {
      const saved = await interestsService.saveAnswers(attempt.id, answerRows);
      setAttempt(saved);
      if (currentIdx + 1 < questions.length) {
        setCurrentIdx((index) => index + 1);
      } else {
        const submitted = await interestsService.submit(attempt.id);
        setAttempt({ ...saved, status: "SUBMITTED" });
        setResult(submitted);
        setScreen("finished");
      }
    } catch (saveError) {
      setError(saveError instanceof ApiError && saveError.status === 422
        ? "تعذر حفظ الإجابة أو إكمال الاختبار. حدّث الصفحة وحاول مجدداً."
        : saveError instanceof Error ? saveError.message : "تعذر حفظ الإجابة.");
    } finally {
      setBusy(false);
    }
  }, [answers, attempt, busy, currentIdx, currentQuestion, questions.length]);

  const handlePrevious = useCallback(() => {
    if (!busy) setCurrentIdx((index) => Math.max(0, index - 1));
  }, [busy]);

  const handleRestart = useCallback(() => {
    if (attempt?.status === "IN_PROGRESS") {
      void startNewAttempt();
      return;
    }
    setAttempt(null);
    setAnswers({});
    setResult(null);
    setHasRestoredProgress(false);
    setCurrentIdx(0);
    setError(null);
    setScreen(test ? "ready" : "loading");
  }, [attempt, startNewAttempt, test]);

  const retry = useCallback(() => void load(), [load]);

  return useMemo(() => ({
    screen, test, attempt, currentIdx, questions, currentQuestion, progressPercent, hasRestoredProgress,
    selectedOptionId, result, busy, error, startNewAttempt, handleSelectOption,
    handlePrevious, handleRestart, retry,
  }), [screen, test, attempt, currentIdx, questions, currentQuestion, progressPercent,
    hasRestoredProgress, selectedOptionId, result, busy, error, startNewAttempt, handleSelectOption,
    handlePrevious, handleRestart, retry]);
}
