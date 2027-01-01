# Bot Image Forensics + Auto-Posting

## 1. Messenger/Telegram theke image forensic — এখন কী অবস্থা

- **এখন হয় না।** Telegram-এ ছবি পাঠালে বট শুধু বলে "factcheckbd.org/forensic ব্যবহার করুন"; Messenger-এ attachment এলে একই রকম টেক্সট রিপ্লাই।
- **করা সম্ভব — হ্যাঁ।** দুই প্ল্যাটফর্মেই ছবি সার্ভার থেকে ডাউনলোড করা যায় (Telegram `getFile` + gateway `/file/`, Messenger attachment URL), আর ব্যাকএন্ডে পুরো পাইপলাইন (`analyze-image` = forensics, `image-factcheck` = OCR + claim + evidence) ইতিমধ্যেই তৈরি আছে। শুধু বট → পাইপলাইন লিংকটা নেই।
- একটাই বাধা: `image-factcheck` এখন লগইন করা ইউজার ছাড়া চলে না (`getCaller` বাধ্যতামূলক)। বটের জন্য একটা সার্ভিস-লেভেল কল-পাথ লাগবে, চ্যানেল+chat id দিয়ে রেট-লিমিট সহ।

## 2. যা বানানো হবে

### A. বট ইমেজ ফরেনসিক
- Telegram: `msg.photo` (largest size) / image `document` এলে → `getFile` → bytes → base64।
- Messenger: `attachments[].type === "image"` → payload URL ডাউনলোড → base64।
- দুই বটেই: "🔬 ছবি বিশ্লেষণ করা হচ্ছে..." → `analyze-image` (AI-generated/manipulation স্কোর) + `image-factcheck` (OCR, দাবি, প্রমাণ, রায়) একসাথে চালানো।
- ক্যাপশন থাকলে সেটাই context/claim হিসেবে যাবে।
- রিপ্লাই ফরম্যাট (`_shared/verdict-format.ts`-এ নতুন `buildImageVerdictMessage`, দুই চ্যানেলে অভিন্ন):
  AI-generated সম্ভাবনা %, manipulation %, রায়, কারণ ২-৩ লাইন, সূত্র (সর্বোচ্চ ৩), confidence, এবং "মানব রিভিউ চলছে" ট্যাগ যেখানে প্রযোজ্য।
- ছবি + সাইট রেজাল্ট লিংক (`/forensic` case link) রিপ্লাইয়ে থাকবে।

### B. বট থেকে আসা টেক্সট দাবির অটো-পোস্ট
- টেক্সট দাবি ইতিমধ্যেই `fact-check-ai`-তে অটো-পাবলিশ হয় (`requires_human_review` না হলে)। এখন যোগ হবে: বট থেকে এলে `source_channel` (telegram/messenger) রেকর্ড, ডুপ্লিকেট হলে পুরনো পোস্টই রিইউজ, high-risk হলে unpublished → admin queue।
- অর্থাৎ Telegram/Messenger-এ যা জিজ্ঞেস করা হয় তা সাইটে অটো পোস্ট — হ্যাঁ, সম্ভব এবং চালু থাকবে।

### C. সাইটে ইউজারের deepfake/image চেক → অটো পোস্ট
- এখন প্রতিটি ইমেজ কেস `status: "pending_review"`-এ বসে থাকে, কেউ approve না করলে পোস্ট হয় না।
- নতুন নিয়ম (auto-publish gate):
  - confidence ≥ থ্রেশহোল্ড (ধরা যাক ৭৫) **এবং** evidence যথেষ্ট **এবং** ক্যাটেগরি high-risk নয় (রাজনীতি/স্বাস্থ্য/সংঘাত/ধর্ম) → `fact_checks`-এ অটো পাবলিশ, ব্যাজ "AI যাচাই — প্রাথমিক ফল"।
  - বাকি সব → আগের মতো admin queue-তে।
  - ডুপ্লিকেট image hash হলে নতুন পোস্ট নয়, পুরনো পোস্টই দেখানো হবে।
- ইউজারের আপলোড করা ছবি পোস্টে ব্যবহারের আগে স্টোরেজে কপি + লো-রেজ্যুলিউশন, EXIF ছাড়া।
- Admin dashboard-এ একটা টগল: auto-publish চালু/বন্ধ ও থ্রেশহোল্ড।

## 3. টেকনিক্যাল কাজের তালিকা

1. `_shared/factcheck-core.ts` — bot/service caller path (`getCaller` bypass + channel-based rate limit)।
2. `_shared/verdict-format.ts` — `buildImageVerdictMessage` (Telegram HTML / Messenger plain)।
3. `telegram-webhook/index.ts` — photo/document handling, `getFile` download।
4. `messenger-webhook/index.ts` — image attachment download।
5. `image-factcheck/index.ts` — auto-publish gate + `source_channel`/`submitted_via` কলাম।
6. Migration — `image_fact_checks`-এ `source_channel`, `auto_published`; `app_settings`-এ auto-publish টগল/থ্রেশহোল্ড (RLS + GRANT সহ)।
7. Admin UI — ImageReviewQueue-তে auto-published ফিল্টার + সেটিংস টগল।

## 4. সীমাবদ্ধতা

- Messenger লাইভ টেস্ট Meta key ছাড়া হবে না (কোড রেডি থাকবে)।
- ভিডিও ফরেনসিক এখন নয় — ভিডিও এলে বট আগের মতো `/forensic`-এ পাঠাবে।
- অটো-পোস্ট মানে AI-এর প্রাথমিক রায়; ভুল হলে admin edit/unpublish করতে পারবে, প্রতিটি পোস্টে সংশোধন নোটিশ থাকবে।
