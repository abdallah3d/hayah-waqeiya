# حياة واقعية — كود اللعبة

- `src/game.js` كود اللعبة كامل (مع three.js) بملف واحد مقروء.
- `src/defense.js` وضع الدفاع (غزاة الصحراء)، ينحط داخل `game.js` وقت البناء.
- `src/index.html` و`src/style.css` و`src/fonts.css` الواجهة والتنسيق والخطوط.
- `npm install` ثم `node build.mjs` يبني `dist/index.html` (ملف واحد يشتغل بدون نت).
- انسخ `dist/index.html` إلى `app/src/main/assets/www/index.html` وارفع للمستودع: GitHub يبني الـ APK على فرع `apk`.
- الفحوص في `test/` (تحتاج Chrome): `node test/smoke.mjs`، `node test/stress.mjs 10`، `node test/monkey.mjs`.
