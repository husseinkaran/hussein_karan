import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'assistant.dart';
import 'screens/home_screen.dart';
import 'theme.dart';

void main() => runApp(const FahimApp());

class FahimApp extends StatelessWidget {
  const FahimApp({super.key, this.assistant = const DemoAssistant()});

  final Assistant assistant;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'فهيم',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      // اللغة العربية تخلي كل الواجهة من اليمين لليسار.
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: HomeScreen(assistant: assistant, userName: 'حسين'),
    );
  }
}
