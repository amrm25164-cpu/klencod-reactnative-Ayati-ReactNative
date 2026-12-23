# آياتي (Ayati) — مشروع React Native لنظام Android

تطبيق **React Native (TypeScript)** يحوّل تلاوات القرآن الكريم إلى فيديو رأسي MP4 جاهز للنشر (TikTok / Reels / YouTube Shorts)، بواجهة عربية RTL داكنة باللونين الأخضر والذهبي، مع جسر أصلي Kotlin يغلّف محرك **`dev.ffmpegkit-maintained:ffmpeg-kit-full:8.1.9`** مباشرة.

> صدقة جارية على روح منه وإسراء
> التطبيق ده صدقة جارية على روح أختيّ منه وإسراء. اللهم اغفر لهم وارحمهم واجعل قبورهم روضة من رياض الجنة.

## أبرز ما يتضمنه المشروع
- **واجهة React Native كاملة (`App.tsx`)**: شاشة بداية مع الإهداء الثابت، و5 تبويبات (إنشاء، التصميم، تصدير، المكتبة، عن التطبيق)، بدون بطاقات متداخلة، ومصممة لشاشة 360dp.
- **بيانات موثقة فقط**: نص KFGQPC Uthmani Hafs والتفسيران الميسر والجلالين من `api.alquran.cloud`، وملفات الصوت المنفصلة لكل آية من `everyayah.com` (مع قياس المدة الحقيقية لكل ملف عبر `MediaMetadataRetriever`).
- **تخزين دائم بمفتاح واحد**: `ayati_settings_v1` عبر `@react-native-async-storage/async-storage` مع ترحيل تلقائي من أي مفاتيح قديمة ومهلة (timeout) تمنع تعليق أول شاشة.
- **جسر FFmpegKit الأصلي (`android/app/src/main/java/com/ayati/quranvideo/`)**: يستدعي `dev.ffmpegkit-maintained:ffmpeg-kit-full:8.1.9` مع `-movflags +faststart` (`moov` قبل `mdat`) ورسم عربي أصلي عبر `StaticLayout`، وبدون أي ملفات `.mjs` (`.js`/`.ts`/`.tsx` فقط).
- **معاينة متزامنة**: عبر `react-native-video` (Media3 ExoPlayer على Android).

## خطوات التشغيل وربط المشروع

1. **إنشاء غلاف Android قياسي (إن لم يكن لديك) أو نسخ الملفات داخل مشروع React Native**:
   ```bash
   npx @react-native-community/cli init Ayati --version 0.76.6
   ```
   ثم انسخ `App.tsx` و`index.js` و`metro.config.js` و`babel.config.js` و`src/` و`scripts/` و`android/app/src/main/java/com/ayati/quranvideo/*.kt` إلى المشروع.

2. **إضافة اعتماد FFmpegKit في `android/app/build.gradle`**:
   ```gradle
   dependencies {
       implementation("dev.ffmpegkit-maintained:ffmpeg-kit-full:8.1.9")
   }
   ```
   وتسجيل `AyatiExporterPackage()` داخل `MainApplication.kt` في `getPackages()`.

3. **تثبيت الحزم وجلب أصول جزء عم والخطوط الـ 11**:
   ```bash
   npm install
   python3 scripts/fetch_assets.py
   # أو مع صوت العفاسي أوفلاين لجزء عم:
   python3 scripts/fetch_assets.py --with-audio
   ```

4. **التشغيل على Android ثم فحص الفيديو الناتج**:
   ```bash
   npm run android
   python3 scripts/verify_export.py path/to/output.mp4
   ```

## ملاحظة صدق مهمة
- تم تجهيز الكود في بيئة لا تحتوي على Node/npm أو Android SDK أو اتصال إنترنت داخل الطرفية، لذلك **لم يُبنَ ملف APK أو تُشغَّل حزم npm فعلياً بعد**.
- لا يحتوي المشروع على أي آيات مكتوبة يدوياً أو بيانات وهمية؛ النص والتفسير والصوت تُحمَّل فقط من المصادر الموثقة.
