import 'package:fahim_app/assistant.dart';
import 'package:fahim_app/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

const _demo = DemoAssistant(delay: Duration.zero);

class _FailsOnce implements Assistant {
  int calls = 0;

  @override
  Future<ChatMessage> reply(List<ChatMessage> conversation) async {
    if (++calls == 1) throw Exception('offline');
    return const TextReply('وصل الرد');
  }
}

void _phone(WidgetTester tester, {Size size = const Size(390, 844)}) {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

void main() {
  testWidgets('الواجهة من اليمين لليسار', (tester) async {
    _phone(tester);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    final context = tester.element(find.text('فهيم'));
    expect(Directionality.of(context), TextDirection.rtl);
  });

  testWidgets('كتابة سؤال تفتح المحادثة ويطلع الرد', (tester) async {
    _phone(tester);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    await tester.enterText(find.byType(TextField), 'رتبلي سفرة لأربيل');
    await tester.tap(find.byTooltip('دز'));
    await tester.pumpAndSettle();
    expect(find.text('شقلاوة'), findsOneWidget);
    expect(find.text('٤٦٠ ألف'), findsOneWidget);
  });

  testWidgets('السؤال الفارغ ما ينرسل', (tester) async {
    _phone(tester);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    await tester.enterText(find.byType(TextField), '   ');
    await tester.tap(find.byTooltip('دز'));
    await tester.pumpAndSettle();
    expect(find.text('كمّل من وين وگفت'), findsOneWidget);
  });

  testWidgets('أزرار الخطة تغير الكلفة واليوم الثاني', (tester) async {
    _phone(tester);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    await tester.tap(find.text('سفرة أربيل ٣ أيام'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('أرخص'));
    await tester.pumpAndSettle();
    expect(find.text('٣٨٠ ألف'), findsOneWidget);
    await tester.tap(find.text('بدّل يوم ٢'));
    await tester.pumpAndSettle();
    expect(find.text('شلال گلي علي بگ'), findsOneWidget);
  });

  testWidgets('إذا فشل الرد تطلع إعادة المحاولة وتشتغل', (tester) async {
    _phone(tester);
    await tester.pumpWidget(FahimApp(assistant: _FailsOnce()));
    await tester.tap(find.text('شرح فاتورة الكهرباء'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('حاول مرة ثانية'));
    await tester.pumpAndSettle();
    expect(find.text('وصل الرد'), findsOneWidget);
    expect(find.text('حاول مرة ثانية'), findsNothing);
  });

  testWidgets('الصوت يكتب الكلام ويفتح المحادثة', (tester) async {
    _phone(tester);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    await tester.tap(find.byTooltip('احچي ويا فهيم'));
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.pump(const Duration(seconds: 5));
    await tester.tap(find.text('خلصت كلامي'));
    await tester.pumpAndSettle();
    expect(find.textContaining('التذكيرات تحتاج ربط'), findsOneWidget);
  });

  testWidgets('شاشة صغيرة وخط كبير بدون أخطاء', (tester) async {
    _phone(tester, size: const Size(320, 640));
    tester.platformDispatcher.textScaleFactorTestValue = 1.4;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await tester.pumpWidget(const FahimApp(assistant: _demo));
    await tester.ensureVisible(find.text('سفرة أربيل ٣ أيام'));
    await tester.tap(find.text('سفرة أربيل ٣ أيام'));
    await tester.pumpAndSettle();
    expect(find.text('شقلاوة'), findsOneWidget);
  });
}
