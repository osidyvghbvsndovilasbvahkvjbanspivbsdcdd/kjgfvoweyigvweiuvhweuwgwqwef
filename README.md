# 🌐 Domain CRM Pro

نظام إدارة وتسويق الدومينات — Domain Sales Management System

---

## ✅ ما تم إصلاحه / What was fixed

- ✅ استبدال `window.storage` (خاص بـ Claude) بـ `localStorage` (يعمل في أي متصفح)
- ✅ نظام نسخ احتياطي JSON (تصدير واستيراد) لنقل البيانات بين الأجهزة
- ✅ تحسين CSV export باستخدام Blob API
- ✅ إضافة PWA support (يعمل offline + يُثبَّت على الهاتف)
- ✅ GitHub Actions للنشر التلقائي على GitHub Pages

---

## 🚀 طريقة النشر على GitHub Pages (مجاني)

### الخطوات:

**1. رفع المشروع على GitHub**
```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO-NAME.git
git push -u origin main
```

**2. تفعيل GitHub Pages**
- افتح مستودعك على GitHub
- اذهب إلى: Settings → Pages
- Source: اختر **GitHub Actions**
- انتظر دقيقة واحدة، ثم الرابط سيكون:
  `https://USERNAME.github.io/REPO-NAME/`

**3. ⚠️ مهم: غيّر اسم المستودع في `vite.config.js`**
```js
// غيّر "domain-crm" لاسم مستودعك الفعلي
const BASE = process.env.GITHUB_PAGES === "true" ? "/REPO-NAME/" : "/";
```

---

## ⚡ طريقة النشر على Vercel/Netlify (أسهل + أسرع)

### Vercel:
1. اذهب إلى [vercel.com](https://vercel.com)
2. Import Repository → اختر مستودعك
3. Framework: Vite
4. في Environment Variables أضف: `GITHUB_PAGES = false`
5. Deploy ✓

### Netlify:
1. اذهب إلى [netlify.com](https://netlify.com)  
2. New site → Import from Git
3. Build command: `npm run build`
4. Publish directory: `dist`
5. في Environment Variables أضف: `GITHUB_PAGES = false`
6. Deploy ✓

---

## 📱 تثبيت التطبيق على الهاتف (PWA)

### Android (Chrome):
1. افتح رابط الموقع في Chrome
2. ستظهر رسالة "Add to Home Screen" تلقائياً
3. أو: القائمة (⋮) → "Add to Home Screen"

### iPhone (Safari):
1. افتح الموقع في Safari
2. اضغط على زر المشاركة (☐↑)
3. اختر "Add to Home Screen"

### Desktop (Chrome/Edge):
1. افتح الموقع
2. في شريط العنوان ستجد أيقونة تثبيت (⊕)
3. اضغط عليها → Install

---

## 💻 تشغيل محلي للتطوير

```bash
npm install
npm run dev
```

ثم افتح: `http://localhost:5173`

---

## 💾 نظام النسخ الاحتياطي

### نقل البيانات بين الأجهزة:
1. في التطبيق → **الإعدادات** → **النسخ الاحتياطي**
2. اضغط **"تصدير بيانات كاملة (JSON)"** → سيُحمَّل ملف JSON
3. على الجهاز الجديد → **الإعدادات** → **استيراد نسخة احتياطية** → اختر الملف
4. ✅ تم النقل!

> كل مستخدم يحفظ بياناته في متصفحه الخاص (localStorage)  
> البيانات لا تُشارك بين المستخدمين

---

## 🗂️ هيكل المشروع

```
domain-crm/
├── src/
│   ├── main.jsx          # نقطة الدخول
│   └── App.jsx           # التطبيق الكامل
├── public/
│   ├── icon-192.png      # أيقونة PWA
│   ├── icon-512.png      # أيقونة PWA كبيرة
│   └── favicon.ico       # أيقونة المتصفح
├── .github/workflows/
│   └── deploy.yml        # GitHub Actions
├── index.html
├── package.json
├── vite.config.js
└── .gitignore
```
