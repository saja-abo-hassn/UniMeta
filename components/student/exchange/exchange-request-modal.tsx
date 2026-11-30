"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Modal } from "@/components/shared/modal";
import { isPalestinianMobile } from "@/src/lib/palestinian-phone";

type ApplicantField = "fullName" | "nationalId" | "studentId" | "phone";

interface ExchangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: { title: string; category: "أجهزة" | "كتب ومراجع"; ownerName: string };
  initialFullName: string;
}

export function ExchangeRequestModal({ isOpen, onClose, item, initialFullName }: ExchangeRequestModalProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [nationalId, setNationalId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [commitmentAccepted, setCommitmentAccepted] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ApplicantField | "signature" | "commitment", string>>>({});
  const [signatureDataUrl, setSignatureDataUrl] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);

  function validateField(field: ApplicantField, value: string): string | undefined {
    if (!value.trim()) return "هذا الحقل مطلوب.";
    if (field === "nationalId" && !/^\d{9}$/.test(value)) return "رقم الهوية يجب أن يتكون من 9 أرقام.";
    if (field === "phone" && !isPalestinianMobile(value)) return "أدخل رقم جوال يبدأ بـ 059 أو 056 ويتكون من 10 أرقام.";
    return undefined;
  }

  function updateField(field: ApplicantField, value: string) {
    const setters = { fullName: setFullName, nationalId: setNationalId, studentId: setStudentId, phone: setPhone };
    setters[field](value);
    setErrors((current) => ({ ...current, [field]: current[field] ? validateField(field, value) : undefined }));
  }

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  }

  function startDrawing(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const position = point(event);
    const context = canvas?.getContext("2d");
    if (!canvas || !position || !context) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#0057C8";
    context.beginPath();
    context.moveTo(position.x, position.y);
    drawingRef.current = true;
    hasInkRef.current = false;
    setSignatureDataUrl("");
    setCommitmentAccepted(false);
    setErrors((current) => ({ ...current, signature: undefined, commitment: undefined }));
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const position = point(event);
    const context = canvasRef.current?.getContext("2d");
    if (!position || !context) return;
    event.preventDefault();
    context.lineTo(position.x, position.y);
    context.stroke();
    hasInkRef.current = true;
  }

  function finishDrawing() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && hasInkRef.current) setSignatureDataUrl(canvas.toDataURL("image/png"));
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    hasInkRef.current = false;
    setSignatureDataUrl("");
    setCommitmentAccepted(false);
    setErrors((current) => ({ ...current, signature: undefined, commitment: undefined }));
  }

  function validateAndExplain() {
    const nextErrors: Partial<Record<ApplicantField | "signature" | "commitment", string>> = {};
    for (const field of ["fullName", "nationalId", "studentId", "phone"] as const) {
      const value = { fullName, nationalId, studentId, phone }[field];
      const error = validateField(field, value);
      if (error) nextErrors[field] = error;
    }
    if (!commitmentAccepted) nextErrors.commitment = signatureDataUrl ? "ضع علامة الإقرار بعد التوقيع." : "وقّع أولاً ثم ضع علامة الإقرار.";
    if (!signatureDataUrl) nextErrors.signature = "ارسم توقيعك داخل المربع.";
    setErrors(nextErrors);
  }

  function renderField(field: ApplicantField, label: string, value: string, inputType = "text") {
    const inputMode = field === "nationalId" || field === "studentId" || field === "phone" ? "numeric" : undefined;
    return (
      <div className="space-y-1" key={field}>
        <label htmlFor={`exchange-${field}`} className="block text-xs font-bold text-brand-ink">{label}</label>
        <input
          id={`exchange-${field}`}
          type={inputType}
          inputMode={inputMode}
          dir={field === "phone" ? "ltr" : undefined}
          maxLength={field === "nationalId" ? 9 : field === "phone" ? 10 : undefined}
          value={value}
          onChange={(event) => updateField(field, event.target.value)}
          onBlur={() => setErrors((current) => ({ ...current, [field]: validateField(field, value) }))}
          aria-invalid={!!errors[field]}
          className="w-full rounded-xl border border-brand-border-soft bg-brand-surface-muted px-3.5 py-2.5 text-sm font-semibold text-brand-ink outline-hidden focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
          required
        />
        {errors[field] && <p className="text-[11px] text-red-600" role="alert">{errors[field]}</p>}
      </div>
    );
  }

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <Modal.Header title="طلب استعارة أو تبادل" description="أدخلي بيانات مقدم الطلب ووقّعي داخل اللوحة." onClose={onClose} />
      <form onSubmit={(event) => { event.preventDefault(); validateAndExplain(); }}>
        <Modal.Body className="p-5 sm:p-6">
          <div className="space-y-4" dir="rtl">
          <div className="rounded-xl border border-brand-border-soft bg-brand-surface-muted px-4 py-3 text-sm">
            <p className="font-bold text-brand-ink">{item.title}</p>
            <p className="mt-1 text-xs text-brand-muted">{item.category} · صاحب العرض: {item.ownerName}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {renderField("fullName", "الاسم الكامل", fullName)}
            {renderField("nationalId", "رقم الهوية (9 أرقام)", nationalId)}
            {renderField("studentId", "الرقم الجامعي", studentId)}
            {renderField("phone", "رقم الجوال", phone, "tel")}
          </div>

          <div className="space-y-1">
            <p className="block text-xs font-bold text-brand-ink">التعهد</p>
            <div className="flex items-start gap-3 rounded-xl border border-brand-border-soft bg-brand-surface-muted px-3.5 py-3">
              <input
                id="exchange-commitment"
                type="checkbox"
                checked={commitmentAccepted}
                disabled={!signatureDataUrl}
                onChange={(event) => {
                  setCommitmentAccepted(event.target.checked);
                  setErrors((current) => ({ ...current, commitment: undefined }));
                }}
                aria-invalid={!!errors.commitment}
                className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary disabled:cursor-not-allowed"
                required
              />
              <label htmlFor="exchange-commitment" className={`text-sm leading-6 ${signatureDataUrl ? "cursor-pointer text-brand-ink" : "cursor-not-allowed text-brand-muted"}`}>
                أتعهد بإعادة {item.category === "أجهزة" ? "الجهاز" : "الكتاب"} بحالة سليمة، وبسداد المبلغ المتفق عليه، وإعادته في الموعد المحدد.
                <span className="mt-1 block text-xs font-bold">أقرّ وأتعهد بما سبق.</span>
              </label>
            </div>
            {!signatureDataUrl && <p className="text-[11px] text-brand-muted">وقّع أولاً لتتمكن من تأكيد التعهد.</p>}
            {errors.commitment && <p className="text-[11px] text-red-600" role="alert">{errors.commitment}</p>}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="exchange-signature" className="text-xs font-bold text-brand-ink">التوقيع</label>
              <button type="button" onClick={clearSignature} className="rounded-lg border border-brand-border-soft bg-white px-3 py-1.5 text-xs font-bold text-brand-primary hover:bg-brand-surface-muted">مسح التوقيع</button>
            </div>
            <canvas
              id="exchange-signature"
              ref={canvasRef}
              width={640}
              height={180}
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
              className="h-36 w-full touch-none rounded-xl border border-brand-border-soft bg-white"
              aria-label="لوحة رسم التوقيع"
            />
            {errors.signature ? <p className="text-[11px] text-red-600" role="alert">{errors.signature}</p> : <p className="text-[11px] text-brand-muted">ارسمي توقيعك بالماوس أو باللمس. يبقى التوقيع في هذه النافذة فقط.</p>}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900" role="status">
            النموذج جاهز للواجهة، لكن الإرسال متوقف مؤقتاً: الـ API الحالي لا يحفظ بيانات الهوية والجوال والتوقيع، ولا يوفّر مراجعة الأدمن. لن تُرسل هذه البيانات أو تُحفظ قبل تجهيز عقد الباك.
          </div>
          {signatureDataUrl && <span className="sr-only">تم رسم توقيع PNG في الذاكرة المؤقتة لهذه النافذة.</span>}
          </div>
        </Modal.Body>
        <Modal.Footer className="justify-between">
          <button type="button" onClick={onClose} className="rounded-xl border border-brand-border-soft px-4 py-2.5 text-xs font-bold text-brand-muted hover:bg-white">إغلاق</button>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={validateAndExplain} className="rounded-xl border border-brand-border-soft bg-white px-4 py-2.5 text-xs font-bold text-brand-primary hover:bg-brand-surface-muted">فحص البيانات</button>
            <button type="submit" disabled className="cursor-not-allowed rounded-xl bg-brand-primary px-5 py-2.5 text-xs font-bold text-white opacity-50" title="بانتظار دعم الـ API">الإرسال غير متاح حالياً</button>
          </div>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
