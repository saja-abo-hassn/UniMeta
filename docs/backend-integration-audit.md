# تدقيق ربط UniMeta بالباك إند وخطة إصلاح الفرونت

**الفرع:** `feat/connect-backend`  
**آخر تحديث:** 2026-12-03  
**المراجع:** كود الفرونت، `docs/openapi.yaml`, `types/api.d.ts`، والفحوصات المذكورة أدناه.

## حدود التدقيق

هذا checkout لا يحتوي Laravel `routes/api.php` أو Controllers أو Requests أو Resources أو Policies أو migrations. لذلك النتائج المتعلقة بالباك تصف عقد OpenAPI فقط، ولا تؤكد أن Laravel ينفذه فعليًا. لا توجد جلسة staging أو سجلات Laravel متاحة في هذا التدقيق. لم تُرسل طلبات كتابة إلى API.

## الملخص

| التصنيف | الوحدات |
|---|---:|
| متوافقة/موصولة في الكود وفق العقد | 5 |
| موصولة جزئيًا أو تتطلب تحققًا | 8 |
| APIs موثقة والواجهة لا تستخدمها | 2 |
| احتياجات واجهة لا يحددها العقد الحالي بما يكفي | 2 |
| محلية/ثابتة حاليًا | 3 |

### النتائج الأهم

1. المطلوب: يختار الأدمن واحدة من الخطط الـ11 ويرفع PDF؛ عقد `POST /admin/academic-plans` يدعم multipart بحقل `file`، ويقول إن الخطة تظهر فورًا في `GET /academic-plans` للطلاب. الإنشاء يتطلب `major_id` حقيقيًا. العقد لا يثبت أن رفع PDF يستورد المواد والمتطلبات؛ على علاء تأكيد ربطها وظهورها بعد اختيار الطالب للخطة.
2. رفع محتوى المكتبة صار يطلب خطة ثم يبحث في مساقاتها، ويربط المساق بسجل المادة عبر `course_code` = `subject_code` ومطابقة `major_id` قبل إرسال `subject_id` إلى `POST /admin/library/resources`. هذا يتطلب أن تكون سجلات المواد موجودة ومطابقة في الباك.
3. نموذج Marketplace الآن يرسل حقول الإنشاء الموثقة فقط، ويتيح الإعارة في live mode. تفاصيل الكتاب/فئة الجهاز تحفظ ضمن الوصف. بقي تعارض `contact_phone` بين schema ووصف المسار.
4. `POST /marketplace/offers/{id}/requests` يوثق `message` اختياريًا فقط. الهوية والجوال والتوقيع والتعهد وصندوق مراجعة الأدمن غير محددة بالعقد بما يكفي.
5. حذف إعلان Marketplace غير موثق. **حذف مشروع التخرج موثق** في `DELETE /graduation-projects/{id}` للمالك، 204 عند النجاح و422 بعد انضمام أعضاء.
6. عقود مساهمات المكتبة ومراجعتها لا توضح دورة multipart والحالات والحقول بما يكفي.
7. مقياس الميول موصول بمساراته الموثقة؛ الخادم لا يربط النتيجة بتخصصات ولا توجد نسخة اختبار معتمدة نشطة بحسب وصف OpenAPI. حاسبة الرسوم تبقى تقديراً محلياً لأن schemas الرسوم عامة.
8. الاتفاقيات والتقارير والذكاء الاصطناعي تعتمد على schemas عامة أو مستند `docs/api/completion-contracts.md` غير الموجود.
9. بناء التطبيق وTypeScript وESLint نجحت جميعها في آخر دفعة، دون تحذيرات ESLint.
10. نُفذ `npm audit fix` دون `--force`، وأظهر الفحص بعد التحديث `0 vulnerabilities`.

## مصفوفة الوظائف

| الوظيفة | ملفات الفرونت / العقد | الوضع والمشكلة | المطلوب |
|---|---|---|---|
| تسجيل الدخول والتسجيل والاستعادة | `src/services/auth-service.ts`, `components/auth/*`, `app/api/backend/[...segments]/route.ts`؛ `/auth/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | المسارات مربوطة في الكود، وBFF يضع الجلسة في HttpOnly cookie ويمرر أخطاء الحالة. لا يوجد عقد refresh ظاهر ولا اختبار staging. | علاء يؤكد انتهاء الجلسة/التجديد، ثم اختبار دورة الدخول على staging. |
| الخطط والمسار الأكاديمي | `src/services/academic-service.ts`, `src/contexts/academic-stats-context.tsx`, `app/admin/academic-plans/*`, صفحات المسار؛ `/admin/majors`, `POST /admin/academic-plans`, `/academic-plans`, `/students/me/academic-plan`, `/students/me/courses`, `/academic-plans/{id}/courses|requirements|details` | العقد يدعم إنشاء الخطة مع PDF بحقل multipart `file`، وينص على ظهور الخطة فورًا في قائمة الطالب. الإنشاء يتطلب `major_id` صالحًا. العقد لا يضمن استخراج/ربط المواد والمتطلبات من PDF. هناك تعديل محلي محفوظ للمستخدم في `app/admin/academic-plans/page.tsx`. | علاء يؤكد بيانات وربط الخطط الـ11 بمعرفات التخصصات، وأن مواد ومتطلبات الخطة الجديدة تُقرأ بعد اختيارها من الطالب؛ لا endpoint إنشاء جديد مطلوب وفق العقد. |
| حاسبة المعدل | `app/gpa-calculator/*`, `src/contexts/academic-stats-context.tsx` | الخطة والعلامات قد تأتي من API، لكن إدخالات شاشة الحاسبة والحساب الإضافي محليان في `localStorage`. | قرار منتج إن كان الحفظ المحلي مقصودًا؛ لا يوجد نقص API مثبت من العقد. |
| حاسبة الرسوم | `app/fee-calculator/page.tsx`; GET `/tuition-rates`, POST `/calculators/tuition` | تعرض تقديراً محلياً باستخدام سعر الساعة من الخطة؛ نسبة الزيادة اختيارية وتبدأ بصفر. schemas لهذه المسارات عامة ولا تحدد حقول الطلب/الرد، لذلك لا ترسل الحاسبة طلباً غير موثق. | لا يوجد تعديل باك مطلوب إذا بقيت الحاسبة تقديرية. إذا أريد حساب خادمي، يحدد علاء الحقول والاستجابة الفعلية. |
| المكتبة الرقمية للطالب | `src/services/materials-service.ts`, `app/student/library/*`; `/students/me/academic-plan`, `/academic-plans/{id}/courses`, `/library/subjects`, `/library/subjects/{id}/resources`, `/library/resources/{id}` | الواجهة الحية تعرض فقط المواد التي يطابق `subject_code` فيها `course_code` بخطة الطالب. هذا تقييد عرض بالواجهة؛ الخادم ما زال حسب العقد الحالي يعرض المكتبة دون تقييد الخطة، و`major` معلوماتي وليس قاعدة صلاحية. | علاء يقيّد endpoints القراءة والمعاينة والتنزيل بالخطة المحددة؛ لا تعتبر مطابقة الواجهة حماية للخادم. اختبار staging بخطتين مختلفتين. |
| إدارة مواد ومحتوى المكتبة | `src/services/library-service.ts`, `app/admin/content/*`, `app/admin/library/page.tsx`; GET `/admin/academic-plans`, `/admin/academic-plans/{id}/details`, `/admin/library/subjects`; POST `/admin/library/resources`; PATCH/DELETE `/admin/library/resources/{id}` | نموذج الرفع يختار الخطة ثم يبحث في مساقاتها، ويطابق المساق مع مادة المكتبة بواسطة `course_code` = `subject_code` و`major_id` قبل إرسال `subject_id` إلى API. لا يرفع واجهة الفرونت مادة أو رمزًا تلقائيًا إذا لم يجد ربطًا. | علاء يؤكد تطابق رموز المساقات والمواد وتوفر سجلاتها. إذا الربط غير صحيح، وثّق العلاقة الموجودة في العقد؛ لا endpoint جديد مطلوب مبدئيًا. |
| مساهمات المكتبة ومراجعتها | `src/services/library-service.ts`, `app/student/library/*`, `app/admin/content/*`؛ POST `/library/contributions`; GET `/students/me/library-contributions`, `/admin/library/contributions`; PATCH `/admin/library/contributions/{id}/review` | المسارات موجودة، لكن العقد لا يحدد multipart والحقول والحدود والحالات وقرار المراجعة والتنزيل بما يكفي. | علاء يكمل request/response والحالات والصلاحيات في قسم التسليم. لا نخمن حقولًا. |
| المهام والتركيز والمذكرات | `app/student/productivity/*`; `/tasks`, `/journals`, `/focus-sessions`, `/focus-statistics`, `/students/me/pomodoro-settings` | موصولة بالمسارات الموثقة. الإحصاءات تعتمد UTC وتطلق عدة GETs؛ يلزم تحقق عملي من دلالات الأرقام. | لا طلب API جديد مؤكد؛ راقب الحمل وصحة الحساب في staging. |
| اختبار الميول | `app/student/interests/*`, `src/services/interests-service.ts`; GET `/interest-tests/active`, POST `/interest-attempts`, GET/PUT/POST `/interest-attempts/{id}*`, GET `/students/me/interest-attempts` | صار يحمل الأسئلة، يستعيد المحاولة، يحفظ الإجابات، ويرسلها ويعرض الفئات من الخادم. النتيجة استرشادية و`suggested_majors` دائماً فارغة؛ 404 تعني لا توجد نسخة نشطة. لم يجر اختبار كتابة على staging. | لا تعديل API جديد. يلزم علاء اعتماد/تفعيل محتوى الاختبار إذا لم توجد نسخة نشطة، ولا يوجد ربط نتيجة-تخصص بالعقد. |
| إعلانات الكتب والأجهزة | `src/services/marketplace-service.ts`, `app/student/exchange/books/*`, `devices/*`; GET/POST `/marketplace/offers` | الواجهة ترسل `title`, `description`, `item_type`, `offer_type=LOAN`, `item_condition`, و`contact_phone` فقط. البيع والاستئجار والتبادل غير متاحة في live mode لأن وصف المسار يرفضها؛ لا ترسل الواجهة `price`, `currency`, `duration_days`, أو`item_details` غير الموجودة في create schema. تفاصيل الكتاب/الجهاز تُضمّن في الوصف. تعارض `contact_phone` بين وصف المسار وschema ما زال قائماً. | علاء يحسم سياسة ظهور/حفظ رقم التواصل. إذا كانت الأنواع والحقول الإضافية مطلوبة، يوثق قبولها وإنشاءها وقراءتها قبل إظهارها بالواجهة. |
| طلب التبادل/التعهد/التوقيع | `components/student/exchange/exchange-request-modal.tsx`; POST `/marketplace/offers/{id}/requests`; GET `/students/me/marketplace-requests` | POST موثق بحقل `message` اختياري فقط وحالة أولية `PENDING`. بيانات الهوية والجوال والتوقيع والتعهد لا تدخل العقد، والواجهة لا ترسلها كأنها محفوظة. | دعم عقدي/تحقق/خصوصية من علاء قبل تشغيل الإرسال بهذه البيانات. |
| مراجعة طلبات التبادل | `app/student/agreements/*`, `components/integration/live-marketplace.tsx`; GET `/marketplace/offers/{id}/requests`, POST رفض/سحب، ومسار accept عام | عقد Marketplace لا يصف موافقة أدمن أو اتفاقية؛ GET الموثق للمالك، ويوجد تعارض مع accept ذي schema عام. | علاء يحسم الأدوار والحالات والموافقة والرفض والسبب؛ لا نضيف واجهة أدمن قبل ذلك. |
| مشاريع التخرج | `src/services/projects-service.ts`, `components/student/project-details-view.tsx`, `app/student/projects/*`, `app/student/teams/*`; GET/POST/PATCH/DELETE `/graduation-projects`, `/majors`, applications | الإنشاء والعرض والتقديم والحذف موثقة. زر الحذف موجود في تفاصيل المشروع للمالك مع تأكيد ومعالجة ردود الخطأ؛ DELETE يعيد 204 ويرفض 422 بعد انضمام أعضاء. `project_stage`: `PROJECT_1`, `PROJECT_2`, `BOTH`. بعض بيانات العرض مشتقة داخل adapter. | لا طلب باك مؤكد للحذف. يبقى التحقق runtime في staging وبيانات التخصصات. |
| الاتفاقيات والتقارير والنزاعات | `app/student/agreements/*`, `app/student/reports/*`, `app/admin/agreements/*`, `app/admin/reports/*`; `/agreements`, `/reports`, `/admin/*` | مسارات موجودة لكن بعض schemas عامة وتحيل لوثيقة غير موجودة `docs/api/completion-contracts.md`، وبعض أجزاء الواجهة local/mock. | علاء يوثق العقود الفعلية للحالات والصلاحيات والطلبات والاستجابات. |
| بوت UniMeta AI | `src/services/live-chat-service.ts`, `components/chat/hooks/use-unimeta-chat.ts`; POST `/ai/assistant`, `/ai/sessions/*` | معالجة 429 وRetry-After موجودة في الواجهة/BFF. مخطط AI عام؛ خطأ 500 السابق غير مشخص من دون logs. | علاء يثبت response/error schema ويرسل trace منقحًا مع request ID لمشكلة 500/429. |
| الملف الشخصي والإشعارات | `src/contexts/auth-context.tsx`, `components/integration/live-profile.tsx`, `src/services/notifications-service.ts`؛ `/users/me/profile`, `/notifications`, `/project-context-events` | تكامل profile/notifications قائم في وحدات الربط؛ polling كل 30 ثانية مع توقف عند إخفاء التبويب. لا runtime حديث. | تحقق staging، وعدم اعتبار ذلك اختبارًا لخادم Laravel. |
| لوحة الأدمن والأعضاء | `src/services/admin-service.ts`, `components/integration/live-admin.tsx`, `app/admin/members/*`؛ `/admin/dashboard/overview`, `/admin/users`, `/admin/audit-logs` | بعض الحقول التي تعرضها واجهات قديمة غير موجودة في schema مثل `active_now` أو تفاصيل طالب إضافية. لا ينبغي اختلاقها. | علاء يؤكد الحقول المسموح بها والمتاحة، أو الفرونت يخفي غير المتاح. التراجع عن العمليات غير موثق بما يكفي. |
| الصلاحيات والدعوات | `src/services/moderators/real-moderators-service.ts`, `app/admin/permissions/*`؛ `/admin/moderators*`, `/admin/invitations*` | المسارات موصولة. أزيل تسجيل invite URL والبريد من console في إصلاح الفرونت. | لا فجوة باك مؤكدة هنا؛ اختبر الصلاحيات في staging. |
| إعدادات الطالب/الأدمن | `app/student/settings/page.tsx`, `app/admin/settings/page.tsx`, `src/contexts/admin/use-admin-operations.ts`; PATCH `/users/me/profile`, GET/PATCH `/admin/settings` | الإعدادات محلية في الواجهة ولا تحفظ عبر API. تم حذف بيانات الحساب الوهمية ورسائل النجاح التي توحي بالحفظ الخادمي. العقود عامة بلا حقول محددة، فلا يمكن إرسال payload موثوق حالياً. | لا يلزم باك إن كانت هذه تفضيلات محلية. إذا كان المطلوب حفظها على الخادم، يحدد علاء حقول profile/admin settings والرد. |

## ما يلزم علاء — قائمة تسليم

1. **الخطة التي يضيفها الأدمن وتظهر للطالب:** تدفق اختيار إحدى الخطط الـ11 ورفع PDF مطلوب. العقد الحالي يدعم `POST /admin/academic-plans` بصيغة multipart مع الحقول الأساسية `major_id`, `plan_name`, `plan_year`, `total_required_hours` والملف الاختياري `file`، وينص على ظهور الخطة فورًا في `GET /academic-plans` للطلاب. لا تنشئوا endpoint جديدًا لهذا التدفق. أكدوا أن خيارات الخطط الـ11 مرتبطة بمعرّفات `major_id` حقيقية، وأرسلوا request/response فعليين.
   - **نقطة غير محسومة:** العقد لا يقول إن رفع PDF يستخرج المواد والمتطلبات. وضحوا كيف ستُربط مواد الخطة ومتطلباتها، وتأكدوا أنها تظهر من `/academic-plans/{id}/courses`, `/requirements`, `/details` بعد اختيار الطالب للخطة عبر `PUT /students/me/academic-plan` (`academic_plan_id`). إذا كان رفع الملف يخزن PDF فقط، اذكروا ذلك صراحة وحددوا آلية إدخال وربط المواد القائمة؛ لا نعتبر ظهور بطاقة الخطة وحده اكتمال المسار الأكاديمي.
2. **ملفات مكتبة الطالب حسب الخطة:** أكّدوا أن `subject_code` يطابق `course_code` في الخطة، أو وثقوا علاقة الربط الفعلية. قيّدوا endpoints المكتبة الحالية `/library/subjects`, `/library/subjects/{id}`, `/library/subjects/{id}/resources` وقراءة/معاينة/تنزيل الملف بحيث لا يصل الطالب إلا لموارد مواد خطته. الـOpenAPI الحالي يقول إن تخصص المادة معلوماتي وليس قاعدة صلاحيات، لذلك فلترة الفرونت وحدها غير كافية. لا نطلب endpoint جديدًا إذا أمكن تقييد المسارات الحالية.
2. **إعلانات Marketplace:** `contact_phone` موثق في POST وresponse schema، لكن وصف الخصوصية يقول إن التواصل لا يظهر للطلاب الآخرين؛ يرجى حسم التعارض. `price`, `currency`, `duration_days`, `item_details` معرفة في القراءة وليست في `CreateMarketplaceOfferRequest`، رغم أن الفرونت يرسلها. أكد هل إضافتها للإنشاء مطلوبة وأنواع العروض المدعومة، وأرسل request/response حقيقيين.
3. **طلبات Marketplace:** العقد الحالي `POST /marketplace/offers/{id}/requests` يقبل `message` فقط. حدّد دعم الاسم الكامل والهوية ذات 9 أرقام والرقم الجامعي والجوال والتوقيع PNG والإقرار، والحقول التي تأتي من جلسة المستخدم/الإعلان. وضّح التحقق والتخزين والخصوصية والاستجابة.
4. **سير المراجعة:** حدّد من يقرأ الطلب ويوافق/يرفض (الأدمن أو مالك الإعلان)، حالات الانتقال، سبب الرفض، هل الموافقة تنشئ حجزًا/اتفاقية، ووحّد عقد Marketplace مع `POST /marketplace-requests/{id}/accept` العام. أرسل أمثلة request/response للحالات PENDING/ACCEPTED/REJECTED. لا تمرر معلومات الهوية ضمن `message`.
5. **حذف Marketplace:** لا يظهر DELETE إعلان في OpenAPI؛ أكد إن كان مدعومًا أم لا، وطريقة الحذف وصلاحية المالك ومصير الطلبات التابعة. لا حاجة لإضافة حذف مشروع؛ DELETE المشروع موثق أصلًا.
6. **مساهمات المكتبة:** أكمل عقود POST multipart `/library/contributions`, GET مساهمات الطالب/الأدمن، وPATCH `/admin/library/contributions/{id}/review`: الحقول، أنواع/أحجام الملفات، response، الحالات pending/approved/rejected، سبب المراجعة وصلاحيات التنزيل.
7. **إنشاء مادة المكتبة:** `/admin/library/subjects` موثق ويستخدمه الفرونت الآن؛ أكّد التنفيذ الفعلي وقيود التفرد لـ`subject_code` و`major_id` الموجود.
8. **اتفاقيات/تقارير/AI:** أكمل schemas المسارات الموجودة واستبدل الإحالة المفقودة لـ`docs/api/completion-contracts.md`. حدد حالات الاتفاقية/التقرير والأدوار والتوقيع/الرسائل. وثق استجابات `/ai/assistant` وأخطاء 429/500/502/503 و`Retry-After`.
9. **أعضاء/لوحة الإدارة:** أكد حقول `/admin/dashboard/overview` و`/admin/users` مثل البريد والرقم الجامعي والتخصص/الكلية و`active_now`، وهل التراجع عن عمليات الأدمن مدعوم.
10. **الجلسة والتشخيص:** وضّح انتهاء الجلسة/التجديد (لا refresh موثق حاليًا). لأخطاء 500/429 أرسل trace منقحًا وrequest ID دون tokens أو مفاتيح أو بيانات طلاب.

### أمثلة طلبات توضيحية وليست عقدًا قائمًا

**إعلان Marketplace — حقول القراءة أوسع من طلب الإنشاء، والتواصل يحتاج حسم سياسة الظهور:**

```json
{
  "title": "<title>", "description": "<description>",
  "item_type": "DEVICE", "offer_type": "RENT", "item_condition": "GOOD",
  "contact_phone": "<phone>", "price": 0, "currency": "<currency>",
  "duration_days": 7, "item_details": {}
}
```

**بيانات طلب التبادل — أسماء الحقول والصيغة المقترحة تحتاج موافقة علاء؛ لا تُرسلها قبل اعتمادها:**

```json
{
  "full_name": "<full-name>", "national_id": "<9-digits>",
  "university_id": "<student-number>", "phone": "<phone>",
  "signature": "data:image/png;base64,<signature-data>", "pledge_id": "<pledge-id>"
}
```

**شكل response مطلوب توضيحه لطلب التبادل (مثال توضيحي فقط):**

```json
{
  "data": {
    "id": "<request-id>", "status": "PENDING",
    "offer_id": "<offer-id>", "created_at": "<timestamp>"
  }
}
```

يرجى إرسال schemas الفعلية بدل اعتماد هذه الأمثلة كأسماء حقول نهائية.

## إصلاحات الفرونت المنفذة حتى الآن

- حذف `console.log` الذي كان يطبع رابط دعوة المشرف والبريد.
- حذف imports/متغيرات غير مستخدمة، وتنظيف تصدير PostCSS، وإصلاح اعتماديات hooks وتحذيرات ESLint.
- تحويل صور حساب الأدمن إلى `next/image` مع الأبعاد والسلوك البصري نفسيهما و`unoptimized` للمصادر الديناميكية.
- ربط نموذج إنشاء مادة المكتبة بـ`POST /admin/library/subjects` وجلب التخصصات من `GET /admin/majors`؛ الحقول `subject_name`, `subject_code`, `major_id`, وdescription اختياري. لا يوجد إثبات runtime للحفظ.
- تم تصحيح التقرير: `DELETE /graduation-projects/{id}` موجود في OpenAPI للمالك. لا تطلبه من علاء.

## ما بقي بالفرونت وما تخطيناه

- أُصلحت تحذيرات ESLint الخاصة بالـ hooks باستخدام dependencies صحيحة ومراجع للقيم الحية. تحقق lint الأخير بلا تحذيرات أو أخطاء.
- اختبار الميول صار مربوطاً بعقده مع استعادة المحاولة وحفظ الإجابات وعرض الفئات. يلزم توفير نسخة اختبار نشطة في الباك لاختباره عملياً.
- حاسبة الرسوم تقدير محلي صريح، لا تستدعي `/calculators/tuition` لأن body/response غير معرفين. إعدادات الحساب محلية وتعرض ذلك صراحةً.
- إعلانات Marketplace الحية مقيدة بالإعارة وترسل حقول create الموثقة فقط. `contact_phone` ما زال متناقضاً في العقد؛ مراجعته مع علاء لازمة قبل الاعتماد على ظهوره للآخرين.
- نموذج طلب التبادل بقي غير مرسل لبيانات الهوية والتوقيع والتعهد، ولا توجد واجهة مراجعة أدمن مدعومة بالعقد الحالي.
- حذف المشروع مربوط بالفعل في واجهة التفاصيل للمالك مع تأكيد؛ لم يُختبر على staging.
- تم إصلاح dependencies بتشغيل `npm audit fix` دون `--force`؛ تغير `package-lock.json` وأظهر الفحص `0 vulnerabilities`.
- لم يُنفّذ فحص متصفح responsive/SEO/Lighthouse أو اختبار API staging.

## نتائج الجودة في آخر دفعة

| الفحص | النتيجة |
|---|---|
| `npm run lint` | ناجح بلا أخطاء أو تحذيرات. |
| `npm run build` | ناجح، 51 صفحة static/partial routes؛ تحذير Next.js بأن convention `middleware` deprecated ويوصي بـ`proxy`. |
| `npx tsc --noEmit` | ناجح عند تشغيله بعد انتهاء build. محاولة سابقة بالتوازي مع build أعطت ملفات `.next/types` مفقودة؛ كانت race أثناء التوليد لا خطأ TS ثابتًا. |
| `npm audit fix` | ناجح دون `--force`؛ أضاف/حدّث الحزم وأظهر `0 vulnerabilities`. |

بعد آخر دفعات إصلاح الإعدادات، مقياس الميول، حصر Marketplace، وتحديث التبعيات، أعيدت الفحوصات بالترتيب: `npm run build` ناجح، `npm run lint` ناجح بلا تحذيرات، و`npx tsc --noEmit` ناجح. لم يُختبر runtime مع Laravel أو staging.

## Git وسلامة التعديلات

- الفرع `feat/connect-backend`. لم يُنفّذ commit أو push.
- تعديل المستخدم السابق في `app/admin/academic-plans/page.tsx` بقي كما هو.
- الملفات المعدلة خلال إصلاحات الفرونت في هذه المرحلة: `app/admin/permissions/hooks/use-admin-permissions.ts`, `app/student/productivity/hooks/use-pomodoro.ts`, `components/admin/admin-header.tsx`, `components/admin/admin-sidebar.tsx`, `components/auth/login-form.tsx`, `components/auth/verify-email-form.tsx`, `components/chat/hooks/use-unimeta-chat.ts`, `components/layout/student-shell.tsx`, `components/student/academic-header.tsx`, `components/student/metric-summary-cards.tsx`, `components/student/onboarding-tour/hooks/use-onboarding-tour.ts`, `components/student/tasks/hooks/use-student-tasks.ts`, `postcss.config.mjs`, `src/contexts/academic-stats-context.tsx`, `src/contexts/study-plan-context.tsx`, `src/services/library-service.ts`, `app/admin/content/hooks/use-admin-content.ts`, `app/admin/content/components/create-subject-modal.tsx`, `app/admin/content/components/content-header.tsx`, `app/admin/content/page.tsx`.
- ملف التسليم لعلاء: `docs/backend-handoff-for-alaa.md`.
- أضيف ربط اختبار الميول: `src/services/interests-service.ts` وتحديث `app/student/interests/*` ليتبع عقد OpenAPI دون مطابقة محلية أو اقتراح تخصص وهمي.
- حُصرت إعلانات Marketplace في live mode على `LOAN` وحقول طلب الإنشاء الموثقة؛ واُبقيت بيانات التفاصيل ضمن `description`.
- أزيلت القيم التجريبية ورسائل الحفظ الخادمي الكاذبة من إعدادات الطالب/الأدمن، وصارت حاسبة الرسوم تصف نفسها كتقدير محلي.
