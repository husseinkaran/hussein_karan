# فهيم

واجهة مساعد ذكي بالعربي، مكتوبة بـ Flutter: الرئيسية، المحادثة، والصوت.

## التشغيل

```bash
flutter pub get
flutter run
```

## الملفات

| الملف | شنو بيه |
|---|---|
| `lib/theme.dart` | الألوان والخطوط |
| `lib/assistant.dart` | الرسائل، وواجهة `Assistant`، والردود التجريبية |
| `lib/screens/` | الشاشات الثلاث |
| `lib/widgets/fahim_face.dart` | رسم الشخصية |

## شنو بعده تجريبي

- **الردود** ثابتة. اكتب كلاس ينفذ `Assistant` ومرره إلى `FahimApp`. خلي مفتاح الـ API بالسيرفر، مو بالتطبيق.
- **الصوت** ما يسمع المايك. بدّل `_tick` بـ `voice_screen.dart` بباكج للتعرف على الكلام.
- **الكاميرا والحفظ وسجل المحادثات** ما مربوطة.

الخطوط Baloo Bhaijaan 2 وIBM Plex Sans Arabic من Google Fonts، برخصة SIL Open Font License.
