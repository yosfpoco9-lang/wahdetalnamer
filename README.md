# وحدة النمر — لعبة أكشن للهاتف

مصدر التطوير الوحيد للعبة هو هذا المستودع على GitHub.

## هيكل المشروع
- `www/index.html` الصفحة
- `www/style.css` التصميم والواجهة
- `www/game.js` كل منطق اللعبة (الأسلحة، الأعداء، التحكم)
- `www/models.js` مجسمات الخرايط الواقعية (الطيارات، المقاتلات، الحاويات، الونش، السفينة، البرج، العربيات...) مبنية بالكود وتشتغل أوفلاين. `game.js` بينده عليها من خلال `MD.airliner()` و`MD.fighter()` و`MD.crane()` و`MD.ship()` إلخ.
- `www/desert.js` خريطة الصحرا (300×300): تلال وجبال وواحات وبلد وقاعدتين والعربيتين، بتتبني أول مرة تتختار فيها
- `scripts/` نسخ three.js وتعديل الأندرويد (أفقي + ملء الشاشة)
- `.github/workflows/` النشر والبناء التلقائي

## أول إعداد (مرة واحدة)
1. أنشئ مستودعًا على GitHub وارفع هذه الملفات على فرع `main`.
2. من Settings > Pages اختر Source: GitHub Actions.

## كل تعديل
1. عدّل الملفات داخل `www/` وارفعها (commit/push).
2. خلال دقيقة يتحدّث رابط النسخة الويب تلقائيًا (Actions > Deploy Web Version)، وتجربه من المتصفح على الهاتف.
3. تطبيق الأندرويد: Actions > Build APK > Run workflow، ونزّل app-debug.apk من Artifacts.

## على الكمبيوتر (اختياري)
npm install
npm run dev     # http://localhost:5173
npm run android:add   # مرة واحدة
npm run sync && npm run android:open
