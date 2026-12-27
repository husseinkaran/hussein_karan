import 'package:flutter/material.dart';

/// كل ألوان التطبيق هنا. غيّرها من هذا الملف فقط.
abstract final class AppColors {
  static const pink = Color(0xFFFF5B8D);
  static const green = Color(0xFFDCEBAA);
  static const greenSoft = Color(0xFFEEF4D6);
  static const paper = Color(0xFFF7FAEC);
  static const ink = Color(0xFF2B1A12);
  static const muted = Color(0xFF75675D);
  static const line = Color(0xFFDFE6C8);
}

/// ستايل العناوين والأرقام الكبيرة.
TextStyle display(double size, {Color color = AppColors.ink}) => TextStyle(
  fontFamily: 'BalooBhaijaan2',
  fontWeight: FontWeight.w700,
  fontSize: size,
  height: 1.3,
  color: color,
);

ThemeData buildTheme() {
  final base = ThemeData(
    fontFamily: 'IBMPlexSansArabic',
    scaffoldBackgroundColor: AppColors.paper,
    colorScheme: ColorScheme.fromSeed(
      seedColor: AppColors.pink,
      primary: AppColors.ink,
      surface: AppColors.paper,
      onSurface: AppColors.ink,
    ),
  );
  return base.copyWith(
    textTheme: base.textTheme.apply(
      bodyColor: AppColors.ink,
      displayColor: AppColors.ink,
    ),
    textSelectionTheme: const TextSelectionThemeData(
      cursorColor: AppColors.pink,
    ),
    snackBarTheme: const SnackBarThemeData(
      backgroundColor: AppColors.ink,
      behavior: SnackBarBehavior.floating,
      contentTextStyle: TextStyle(
        fontFamily: 'IBMPlexSansArabic',
        fontSize: 16,
        color: Colors.white,
      ),
    ),
  );
}

/// يحوّل الأرقام 0-9 إلى ٠-٩.
String arabicDigits(Object value) => value.toString().replaceAllMapped(
  RegExp('[0-9]'),
  (m) => String.fromCharCode(0x0660 + int.parse(m[0]!)),
);
