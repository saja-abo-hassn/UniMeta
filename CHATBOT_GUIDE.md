# دليل بناء شات بوت لموقع ويب

هذا تطبيق تدريجي بسيط باستخدام Next.js App Router وReact، ومثال المزود فيه OpenAI. المبدأ نفسه ينطبق على Claude أو Gemini؛ غالباً يتغير SDK واسم النموذج وطريقة استخراج النص فقط.

## 1. فكرة الشات بوت

```text
المستخدم ⇄ واجهة React → API Route في Next.js → مزود AI
المستخدم ⇄ واجهة React ← رد API Route ← رد مزود AI
```

المتصفح يتحدث مع Route تابع لموقعك. الـ Route وحده يتصل بمزود AI ويحفظ المفتاح بعيداً عن المتصفح.

## 2. المتطلبات

- Node.js بإصدار مدعوم من مشروعك، ومحرر مثل VS Code.
- حساب لدى OpenAI: أنشئي مشروعاً من [منصة OpenAI](https://platform.openai.com/)، ثم أنشئي API key من إعدادات المشروع. قد تحتاجين لإضافة وسيلة دفع أو رصيد.
- لا تضعي المفتاح في رسالة أو مستودع Git.

## 3. الخطوة الأولى: تجهيز المشروع والبيئة

**شو بنعمل؟** نثبت SDK ونضع إعدادات المزود في ملف محلي.

**ليش؟** لأن المفتاح السري يجب أن يبقى على الخادم. أي متغير يبدأ بـ `NEXT_PUBLIC_` يُرسل للمتصفح، لذلك لا تستخدمي هذا الاسم للمفتاح.

```bash
npm install openai
```

أنشئي `.env.local` في جذر المشروع:

```dotenv
OPENAI_API_KEY=replace_with_your_private_key
OPENAI_MODEL=gpt-6.2-sol
```

أضيفي إلى `.gitignore` إذا لم يكن موجوداً:

```gitignore
.env.local
```

بعد تعديل متغيرات البيئة، أوقفي `npm run dev` وشغليه من جديد.

## 4. الخطوة الثانية: API Route في الباك إند

**شو بنعمل؟** ننشئ `app/api/chat/route.ts` ليستقبل الرسائل، يضيف تعليمات النظام، يستدعي النموذج، ثم يعيد JSON.

**ليش؟** كل ما يخص المفتاح وتعليمات البوت يبقى على الخادم. لا ترسلي `system prompt` من المتصفح؛ المستخدم يستطيع تغييره.

أنشئي `app/api/chat/route.ts`:

```ts
import OpenAI from "openai";

const SYSTEM_PROMPT = `
أنت مساعد ودود لموقع UniMeta.
أجب بالعربية الواضحة وباختصار، وقل بصراحة عندما لا تعرف الإجابة.
لا تخترع معلومات عن مواعيد أو سياسات الموقع.
`;

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "إعداد خدمة المحادثة غير مكتمل." }, { status: 503 });
  }

  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "صيغة الطلب غير صحيحة." }, { status: 400 });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 20) {
    return Response.json({ error: "أرسلي من رسالة واحدة إلى 20 رسالة." }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (
      !item || typeof item !== "object" ||
      !("role" in item) || !("content" in item) ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string" || !item.content.trim() || item.content.length > 2000
    ) {
      return Response.json({ error: "تأكدي من محتوى الرسائل (حد الرسالة 2000 حرف)." }, { status: 400 });
    }
    messages.push({ role: item.role, content: item.content.trim() });
  }

  try {
    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30_000,
      maxRetries: 0,
    });
    const result = await client.responses.create({
      model: process.env.OPENAI_MODEL ?? "gpt-6.2-sol",
      instructions: SYSTEM_PROMPT,
      input: messages,
    });
    return Response.json({ reply: result.output_text });
  } catch (error) {
    // سجّلي التفاصيل على الخادم فقط؛ لا ترسلي مفاتيح أو stack trace للمتصفح.
    console.error("Chat provider request failed:", error);
    return Response.json({ error: "تعذر الحصول على رد الآن. حاولي مرة أخرى." }, { status: 502 });
  }
}
```

تعليمات النظام هي قواعد سلوك البوت. أمثلة أخرى: «استخدم نقاطاً قصيرة»، «لا تقدم نصيحة طبية»، أو «أجب عن خدمات الجامعة فقط». أبقي التعليمات واضحة ومحددة.

## 5. الخطوة الثالثة: واجهة React

**شو بنعمل؟** نبني زر فتح، نافذة، رسائل، حقل إرسال، وحالتي انتظار وخطأ.

**ليش؟** `useState` تحفظ الرسائل أثناء بقاء الصفحة مفتوحة، و`fetch` يرسلها إلى Route موقعنا بدلاً من مزود AI مباشرة.

أنشئي `components/chat-widget.tsx`:

```tsx
"use client";

import { FormEvent, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data: { reply?: string; error?: string } = await response.json();
      if (!response.ok || !data.reply) throw new Error(data.error ?? "لم يصل رد صالح.");
      setMessages([...nextMessages, { role: "assistant", content: data.reply }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر الاتصال. حاولي مرة أخرى.");
      // اتركي نص السؤال في السجل حتى لا يضيع عند الفشل.
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir="rtl">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "إغلاق المحادثة" : "افتحي المساعد"}
      </button>
      {open && (
        <section aria-label="محادثة المساعد" className="chat-panel">
          <h2>مساعد UniMeta</h2>
          <div className="chat-messages" aria-live="polite">
            {messages.map((message, index) => (
              <p key={`${index}-${message.role}`} className={`message ${message.role}`}>
                {message.content}
              </p>
            ))}
            {loading && <p role="status">يكتب…</p>}
            {error && <p role="alert">{error}</p>}
          </div>
          <form onSubmit={sendMessage}>
            <label htmlFor="chat-input">اكتبي رسالتك</label>
            <input
              id="chat-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={2000}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()}>
              {loading ? "جارٍ الإرسال…" : "إرسال"}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
```

استعملي المكوّن في صفحة أو layout مناسب:

```tsx
import { ChatWidget } from "@/components/chat-widget";

export default function Page() {
  return <><main>{/* محتوى الصفحة */}</main><ChatWidget /></>;
}
```

`dir="rtl"` يضبط اتجاه النص العربي. أضيفي إلى `app/globals.css` تنسيقاً أساسياً قابلاً للتعديل حسب هوية موقعك:

```css
.chat-panel {
  position: fixed;
  inset-inline-end: 1rem;
  inset-block-end: 5rem;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: min(92vw, 24rem);
  max-height: min(75dvh, 40rem);
  overflow: hidden;
  padding: 1rem;
  border: 1px solid #dbeafe;
  border-radius: 1rem;
  background: white;
  box-shadow: 0 12px 36px #0f172a22;
}
.chat-messages { min-height: 8rem; overflow-y: auto; overflow-wrap: anywhere; }
.message { max-width: 100%; white-space: pre-wrap; word-break: break-word; }
.message.user { margin-inline-start: auto; }
.message.assistant { margin-inline-end: auto; }
.chat-panel input { min-width: 0; width: 100%; }
```

## 6. الخطوة الرابعة (تطوير): الرد التدريجي Streaming

**شو بنعمل؟** نرسل أجزاء الرد فور وصولها بدلاً من انتظار اكتماله.

**ليش؟** يرى المستخدم أن المساعد يعمل، وهذا يحسن الإحساس بالسرعة. استخدمي هذا بدلاً من Route العادي، وغيّري الواجهة لتقرأ `ReadableStream`.

في `route.ts`، استبدلي محتوى `try` بنمط البث التالي:

```ts
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 30_000,
  maxRetries: 0,
});
const stream = await client.responses.create({
  model: process.env.OPENAI_MODEL ?? "gpt-6.2-sol",
  instructions: SYSTEM_PROMPT,
  input: messages,
  stream: true,
});

const encoder = new TextEncoder();
const bodyStream = new ReadableStream({
  async start(controller) {
    try {
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: event.delta })}\n\n`));
        }
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    } catch {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: "انقطع الاتصال أثناء الرد." })}\n\n`));
      controller.close();
    }
  },
});

return new Response(bodyStream, {
  headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
});
```

مع البث، لا تستعملي `response.json()` في الواجهة؛ اقرئي `response.body` بواسطة `getReader()`، واجمعي أحداث `data:` حتى تصلي إلى `[DONE]`.

استبدلي جزء قراءة JSON في `sendMessage` بهذا المثال المختصر لتحديث فقاعة الرد مع كل جزء:

```ts
if (!response.ok || !response.body) throw new Error("الخدمة غير متاحة حالياً.");
const reader = response.body.getReader();
const decoder = new TextDecoder();
let buffer = "";
let reply = "";
setMessages([...nextMessages, { role: "assistant", content: "" }]);

while (true) {
  const { value, done } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });
  const chunks = buffer.split("\n\n");
  buffer = chunks.pop() ?? "";
  for (const chunk of chunks) {
    const line = chunk.split("\n").find((part) => part.startsWith("data: "));
    if (!line || line === "data: [DONE]") continue;
    const event = JSON.parse(line.slice(6)) as { delta?: string; error?: string };
    if (event.error) throw new Error(event.error);
    if (event.delta) {
      reply += event.delta;
      setMessages([...nextMessages, { role: "assistant", content: reply }]);
    }
  }
}
```

## 7. الخطوة الخامسة (تطوير): معرفة من بيانات المشروع

**شو بنعمل؟** نضيف معلومات موثوقة إلى تعليمات النظام، أو نجلبها من قاعدة البيانات على الخادم قبل استدعاء النموذج.

**ليش؟** النموذج لا يعرف بيانات موقعك الخاصة تلقائياً. لا تثقي بمعلومات يرسلها المتصفح كمصدر للحقيقة.

لمعلومات عامة صغيرة، أنشئي `lib/project-info.ts`:

```ts
export const projectInfo = `
اسم المنصة: UniMeta.
الجمهور: طلبة الجامعة.
الخدمات: المكتبة الرقمية، المسار الأكاديمي، ومشاريع التخرج.
للدعم المتخصص، وجّه الطالب إلى صفحة التواصل الرسمية.
`;
```

وفي `route.ts`:

```ts
import { projectInfo } from "@/lib/project-info";

const instructions = `${SYSTEM_PROMPT}\n\nمعلومات موثوقة عن الموقع:\n${projectInfo}`;
```

لبيانات متغيرة، استخدمي دالة خادمية مثل `getProjectContext()` تقرأ من قاعدة البيانات بعد التحقق من صلاحية المستخدم، ثم ضعي فقط المعلومات اللازمة في سياق الطلب. لا تحمّلي سجلات خاصة كاملة إلى النموذج.

## 8. الأمان

- أبقي `OPENAI_API_KEY` في `.env.local` وعلى إعدادات استضافة الخادم فقط، ولا تسمّي المتغير `NEXT_PUBLIC_*`.
- تحققي من نوع كل حقل وطول الرسالة على الخادم؛ فحص الواجهة وحده لا يكفي.
- قلّصي عدد الرسائل المرسلة والسياق حتى لا تكبر التكلفة.
- أضيفي rate limit. مثال بسيط داخل Route (للتجربة المحلية فقط):

```ts
const hits = new Map<string, { count: number; expiresAt: number }>();

function isRateLimited(key: string) {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.expiresAt < now) {
    hits.set(key, { count: 1, expiresAt: now + 60_000 });
    return false;
  }
  current.count += 1;
  return current.count > 10;
}
```

استدعيها قبل مزود AI بمفتاح المستخدم بعد التحقق من جلسته، أو بعنوان الشبكة من proxy موثوق. `Map` لا يعمل كحد مشترك بين نسخ Vercel؛ للإنتاج استخدمي Redis أو خدمة rate limit مركزية.

- إذا كانت المحادثة خاصة بالمستخدم، تحققي من الجلسة داخل Route قبل استدعاء المزود، ولا تأخذي `userId` من body كإثبات هوية.
- لا تسجلي المفتاح أو بيانات شخصية في logs. لا تظهري تفاصيل الخطأ الداخلية للمتصفح.

## 9. الاختبار محلياً

1. ضعي القيم الوهمية في `.env.local` بعد استبدال المفتاح بمفتاح مشروعك الحقيقي محلياً فقط.
2. شغلي `npm run dev`.
3. افتحي `http://localhost:3000` ثم افتحي نافذة المحادثة.
4. أرسلي سؤالاً قصيراً، ثم سؤالاً ثانياً للتأكد من إرسال سجل المحادثة.
5. جرّبي رسالة فارغة وطويلة، وافحصي `Network` أن المتصفح يطلب `/api/chat` فقط ولا يتصل مباشرة بمزود AI.
6. أوقفي المفتاح مؤقتاً للتحقق من ظهور رسالة إعداد واضحة، ثم أعيدي القيمة الصحيحة.

## 10. النشر على Vercel

1. افتحي إعدادات المشروع في Vercel ثم **Settings → Environment Variables**.
2. أضيفي `OPENAI_API_KEY` و`OPENAI_MODEL` لبيئات Preview وProduction حسب الحاجة.
3. لا ترفعي `.env.local` إلى Git.
4. أعيدي النشر بعد إضافة المتغيرات، ثم اختبري المحادثة على رابط Preview قبل Production.
5. راقبي logs وميزانية مزود AI وحدود الاستخدام.

## 11. مشاكل شائعة وحلولها

| المشكلة | ما تفحصينه |
|---|---|
| المفتاح غير موجود | اسم المتغير، مكان `.env.local`، وإعادة تشغيل `npm run dev`. |
| الرد لا يظهر | افحصي `Network` وstatus والـ JSON؛ تأكدي من `data.reply` ومن أن `response.ok` صحيح. |
| خطأ CORS | إذا كان الطلب إلى `/api/chat` على نفس الموقع فلا تحتاجين CORS عادةً. لا تتصلي بالمزود من المتصفح؛ إن كان الـ API على دومين آخر، اضبطي CORS هناك للـ origin المطلوب فقط. |
| النموذج بطيء | قللي الرسائل والسياق، اختاري نموذجاً مناسباً، أظهري حالة انتظار، واضبطي timeout ورسالة مفهومة. |
| خطأ 429 | افحصي حدود الاستخدام و`Retry-After`، وامتنعي عن retry تلقائي متكرر؛ اعرضي للمستخدم متى يعيد المحاولة إن توفرت المدة. |

## 12. هيكل الملفات النهائي

```text
app/
  api/
    chat/
      route.ts          # يتحقق من الطلب ويتصل بمزود AI
  page.tsx              # يضع واجهة المحادثة في الصفحة
components/
  chat-widget.tsx       # زر ونافذة الرسائل وحقل الإدخال
lib/
  project-info.ts       # معلومات عامة موثوقة اختيارية
.env.local              # مفتاح وإعدادات محلية، لا يرفع إلى Git
```

### كيف تطبقين الفكرة على Stack آخر؟

الفصل نفسه يبقى: واجهة ترسل إلى backend آمن، والـ backend يتحقق من المدخلات ويستدعي مزود AI. في Express أو Laravel أو Django ضعي endpoint على الخادم، وفي React أو Vue أو Svelte أرسلي له بـ `fetch`. تتغير طريقة تعريف المسار وقراءة الطلب فقط. مع Claude أو Gemini استبدلي مكتبة SDK واسم النموذج وطريقة قراءة الرد، وأبقي المفتاح على الخادم.

### مراجع رسمية

- [Next.js Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route)
- [Next.js Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [OpenAI API quickstart](https://platform.openai.com/docs/quickstart)
