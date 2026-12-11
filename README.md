# وحدة النمر — لعبة أكشن للهاتف

مصدر التطوير الوحيد للعبة هو هذا المستودع على GitHub.

## هيكل المشروع
- `www/index.html` الصفحة
- `www/style.css` التصميم والواجهة
- `www/game.js` كل منطق اللعبة (الأسلحة، الأعداء، التحكم)
- `www/models.js` مجسمات الخرايط الواقعية (الطيارات، المقاتلات، الحاويات، الونش، السفينة، البرج، العربيات...) مبنية بالكود وتشتغل أوفلاين. `game.js` بينده عليها من خلال `MD.airliner()` و`MD.fighter()` و`MD.crane()` و`MD.ship()` إلخ.
- `www/airport.js` خريطة المطار (316×236): ترمينال وطيارات وجسور صعود وبرج وهناجر وشحن
- `www/hangar.js` خريطة حظيرة الطائرات (المغلقة): جدران وسقف بكشافات ومقاتلتين وحاويات وصناديق، وإضاءتها وبقع الأرضية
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

## اللعب أونلاين (عبر الإنترنت)
بيشتغل بنفس نظام الواي فاي (المضيف هو المرجع)، بس الرسائل بتعدّي على ريلاي صغير على Cloudflare Workers. بيشتغل في التطبيق وفي نسخة الويب.

### تفعيل الريلاي (مرة واحدة)
1. في Cloudflare: أنشئ API Token بصلاحية **Edit Cloudflare Workers**، وانسخ الـ Account ID.
2. في GitHub: Settings > Secrets and variables > Actions، وأضف `CLOUDFLARE_API_TOKEN` و`CLOUDFLARE_ACCOUNT_ID`.
3. Actions > **Deploy Online Relay** > Run workflow. الرابط هيطلع بالشكل `https://wahdat-relay.<حسابك>.workers.dev`.
4. افتح `www/online-config.js` وحط الرابط بـ `wss://` بدل `https://`:
   `window.ONLINE_URL = "wss://wahdat-relay.<حسابك>.workers.dev";`
5. ارفع التعديل (Deploy Web Version بيتحدّث تلقائي) وابني الـ APK من جديد.

### الاستخدام
القائمة الرئيسية > 🌐 أونلاين: اختار النوع (🎯 مواجهة فرق أو 🚩 وضع العلم) وبعدين الخريطة، وعليها عدد اللاعبين. بتدخل مباراة فيها تلقائي مع اللي اختاروا نفس النوع والخريطة (لحد 12 لاعب، والزيادة بتروح لسيرفر تاني، وعددهم `SHARDS` في `server/worker.js` و`www/online.js`).
أول واحد بيدخل بيبقى المضيف والمباراة بتبدأ على طول، والباقي بيدخلوا أثناء اللعب. لو المضيف خرج، الباقيين بيدخلوا من جديد تلقائي.
وضع العلم أونلاين: المضيف هو اللي بيحدد التقاط العلم وسقوطه ورجوعه والاستيلاء، وأول فريق يوصل 3 بيفوز. نفس الوضع شغال كمان في الواي فاي لو المضيف اختاره من القائمة.
وضع «موجات» لسه مش متاح أونلاين.

### ملفات
- `server/worker.js` + `server/wrangler.toml` الريلاي (غرفة = Durable Object)
- `www/online.js` ناقل الأونلاين (نفس واجهة LanPlugin)
- `tests/online.test.js` و`tests/latejoin.test.js` و`tests/ctf.test.js` اختبار الريلاي والدخول أثناء المباراة
