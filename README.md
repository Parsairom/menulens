# MenuLens

Snap a photo of a menu, get a digital one back. That's basically the whole pitch.

I built this after getting annoyed at how many restaurants around me still only
have a laminated paper menu or a blurry PDF from 2019. MenuLens reads the photo
with AI, lets you clean up anything it got wrong, and spits out a proper mobile
menu with its own QR code — no manual typing, no spreadsheet wrangling.

**[العربية / فارسی below ⤵](#فارسی)**

---

## What it does

- Drop in a photo (or a few) or a PDF, AI reads every category, item, price,
  and flags anything it wasn't sure about so you can double check it
- Inline editing — fix a name, drag items around, toggle VAT (7%/19%),
  allergens, vegan/spicy tags, whatever
- Publish it and you get a clean public menu page + a downloadable QR code
- Export to Excel (POS-ready, German VAT formatting) or raw JSON
- One-click translation into English / Farsi / Arabic, with proper RTL
- Optional login (magic-link email, no password) so you can manage a few
  restaurants from one dashboard, pick a theme, set a logo/accent color,
  and see basic view/QR-scan counts

## Screenshots

<p align="center">
  <img src=".github/readme-assets/landing.png" width="800" alt="Landing page" />
</p>
<p align="center">
  <img src=".github/readme-assets/edit.png" width="800" alt="Edit screen" />
</p>
<p align="center">
  <img src=".github/readme-assets/public-menu.png" width="800" alt="Public menu" />
</p>

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind · Prisma + Postgres (Neon) ·
Supabase (file storage + auth) · an AI vision model for the actual reading part

## Running it locally

You'll need free accounts on a couple of services — none of it costs anything
at this scale, and none of them ask for a phone number.

**1. Install deps**

```bash
npm install
```

**2. A Postgres database — [neon.tech](https://neon.tech)**

Sign up, make a project, grab the connection string from **Connect** (use the
pooled one if it asks).

**3. An AI API key — [console.anthropic.com](https://console.anthropic.com)**

Sign up, create an API key under **API Keys**, and set a small spending cap
under **Billing** just to be safe — extractions cost a few cents each.

**4. A Supabase project — [supabase.com](https://supabase.com)**

This handles storing the uploaded photos and the login emails.

- **Storage** → **New bucket** → name it `menu-images`, turn on **Public bucket**
- **Project Settings** → **API Keys** → copy the Project URL, the `sb_secret_...`
  secret key, and the `sb_publishable_...` publishable key
- **Authentication** → **URL Configuration** → set Site URL to
  `http://localhost:3000` and add `http://localhost:3000/**` to Redirect URLs

**5. Environment variables**

```bash
cp .env.example .env
```

and fill it in with everything from steps 2–4.

**6. Set up the database + optional demo data**

```bash
npm run db:push
npm run seed   # optional — loads a fake Berlin café so you have something to look at
```

**7. Run it**

```bash
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

## A few things worth knowing

- Editing a menu uses a long secret link (`/edit/...`) instead of a login —
  don't post that link publicly, only share the `/m/...` one
- Supabase's free built-in email sender is rate-limited to a handful of
  emails/hour. Fine for testing, annoying for real users — swap in a real
  SMTP provider (Resend's free tier works well) before you actually launch
- Uploaded photos get their EXIF data stripped automatically
- PDFs cap out at 10 pages per upload

---

# فارسی

یه عکس از منو می‌گیری، یه منوی دیجیتال تحویل می‌گیری. خلاصه‌ی داستان همینه.

ساختمش چون خسته شده بودم از این‌همه رستوران دور و برم که هنوز فقط یه منوی
کاغذی لمینت‌شده یا یه PDF قدیمی و تار دارن. MenuLens عکس رو با هوش مصنوعی
می‌خونه، بهت اجازه می‌ده هرچی رو که اشتباه خونده درست کنی، و در نهایت یه
منوی موبایلی مرتب با کد QR خودش تحویلت می‌ده — بدون تایپ دستی، بدون کلنجار
با اکسل.

## چیکار می‌کنه

- یه عکس (یا چندتا) یا یه PDF بده، هوش مصنوعی هر دسته، آیتم، و قیمت رو
  می‌خونه و هرچی مطمئن نبوده رو علامت می‌زنه تا خودت چک کنی
- ویرایش مستقیم توی صفحه — اسم رو عوض کن، آیتم‌ها رو جابه‌جا کن، مالیات
  (۷٪/۱۹٪) و آلرژی‌زا و برچسب وگان/تند رو بزن
- با یه کلیک منتشرش کن، یه صفحه‌ی عمومی تمیز + یه کد QR قابل‌دانلود می‌گیری
- خروجی اکسل (آماده برای POS، با فرمت مالیات آلمان) یا JSON خام
- ترجمه‌ی یک‌کلیکی به انگلیسی/فارسی/عربی، با پشتیبانی درست راست‌به‌چپ
- ورود اختیاری (لینک ایمیل، بدون رمز) تا چندتا رستوران رو از یه داشبورد
  مدیریت کنی، تم انتخاب کنی، لوگو/رنگ برند بذاری، و آمار ساده‌ی بازدید ببینی

## نصب و اجرا روی سیستم خودت

به چندتا سرویس رایگان نیاز داری — هیچ‌کدوم توی این حد هزینه نمی‌گیرن و
هیچ‌کدوم هم شماره موبایل نمی‌خوان.

**۱. نصب پکیج‌ها**

```bash
npm install
```

**۲. دیتابیس Postgres — [neon.tech](https://neon.tech)**

ثبت‌نام کن، یه پروژه بساز، connection string رو از بخش **Connect** بردار
(اگه گزینه داشت، نسخه‌ی pooled رو بردار).

**۳. کلید API هوش مصنوعی — [console.anthropic.com](https://console.anthropic.com)**

ثبت‌نام کن، یه کلید از **API Keys** بساز، و یه سقف هزینه‌ی کوچیک هم زیر
**Billing** بذار — هر استخراج فقط چند سنت هزینه داره.

**۴. پروژه‌ی Supabase — [supabase.com](https://supabase.com)**

این سرویس مسئول ذخیره‌ی عکس‌های آپلودی و ایمیل‌های ورود هست.

- **Storage** → **New bucket** → اسمش رو `menu-images` بذار، **Public bucket** رو روشن کن
- **Project Settings** → **API Keys** → آدرس پروژه، کلید محرمانه (`sb_secret_...`)
  و کلید عمومی (`sb_publishable_...`) رو کپی کن
- **Authentication** → **URL Configuration** → روی Site URL بذار
  `http://localhost:3000` و به Redirect URLs اضافه کن `http://localhost:3000/**`

**۵. متغیرهای محیطی**

```bash
cp .env.example .env
```

و مقادیر مرحله‌ی ۲ تا ۴ رو توش بذار.

**۶. ساخت دیتابیس + داده‌ی نمونه (اختیاری)**

```bash
npm run db:push
npm run seed   # اختیاری — یه کافه‌ی ساختگی توی برلین می‌سازه که چیزی داشته باشی ببینی
```

**۷. اجرا**

```bash
npm run dev
```

→ [http://localhost:3000](http://localhost:3000)

## چندتا نکته

- ویرایش هر منو با یه لینک مخفی و طولانی (`/edit/...`) انجام می‌شه، نه با
  لاگین — این لینک رو جایی عمومی منتشر نکن، فقط لینک `/m/...` رو به اشتراک بذار
- سرویس ایمیل رایگان و پیش‌فرض Supabase محدود به چند ایمیل در ساعته. برای
  تست خوبه، برای کاربر واقعی اذیت‌کننده‌ست — قبل از راه‌اندازی واقعی یه
  SMTP واقعی (پلن رایگان Resend خوب جواب می‌ده) وصل کن
- عکس‌های آپلودی خودکار از اطلاعات EXIF پاک می‌شن
- هر آپلود PDF حداکثر ۱۰ صفحه‌ش پردازش می‌شه
