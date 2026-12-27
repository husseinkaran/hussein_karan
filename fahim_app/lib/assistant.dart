/// رسائل المحادثة.
sealed class ChatMessage {
  const ChatMessage();
}

class UserMessage extends ChatMessage {
  const UserMessage(this.text);
  final String text;
}

class TextReply extends ChatMessage {
  const TextReply(this.text);
  final String text;
}

class PlanReply extends ChatMessage {
  const PlanReply({
    required this.intro,
    required this.days,
    required this.totalThousands,
  });

  final String intro;
  final List<PlanDay> days;
  final int totalThousands;
}

class PlanDay {
  const PlanDay(this.title, this.note);
  final String title;
  final String note;
}

/// اربط الذكاء الاصطناعي الحقيقي بكلاس ينفذ هذي الواجهة.
///
/// لا تخلي مفتاح الـ API داخل التطبيق، لأن أي شخص يگدر يستخرجه.
/// خلي التطبيق يتصل بسيرفرك، والسيرفر يتصل بخدمة الـ AI.
abstract interface class Assistant {
  Future<ChatMessage> reply(List<ChatMessage> conversation);
}

/// ردود ثابتة للتجربة، بدون إنترنت.
class DemoAssistant implements Assistant {
  const DemoAssistant({this.delay = const Duration(milliseconds: 900)});

  final Duration delay;

  static const _plan = PlanReply(
    intro: 'خليت المشي قليل علمود الأطفال:',
    totalThousands: 460,
    days: [
      PlanDay('القلعة والسوق القديم', 'العصر أحسن، الجو أبرد'),
      PlanDay('شقلاوة', 'طلعة يوم كامل، غدا هناك'),
      PlanDay('حديقة سامي عبد الرحمن', 'الصبح، وبعدها ترجعون'),
    ],
  );

  @override
  Future<ChatMessage> reply(List<ChatMessage> conversation) async {
    await Future<void>.delayed(delay);
    final question = conversation.whereType<UserMessage>().last.text;
    final plan = conversation.whereType<PlanReply>().lastOrNull;

    if (plan != null && question.contains('أرخص')) {
      return PlanReply(
        intro: 'نزّلت الكلفة بفندق أبسط وغدا من السوق:',
        days: plan.days,
        totalThousands: 380,
      );
    }
    if (plan != null && question.contains('بدّل يوم')) {
      return PlanReply(
        intro: 'بدّلت اليوم الثاني:',
        days: [
          plan.days[0],
          const PlanDay('شلال گلي علي بگ', 'اطلعوا الصبح، الطريق طويل'),
          plan.days[2],
        ],
        totalThousands: plan.totalThousands,
      );
    }
    if (question.contains('أربيل')) return _plan;
    if (question.contains('ذكّرني')) {
      return const TextReply(
        'هذا رد تجريبي. التذكيرات تحتاج ربط بإشعارات الموبايل.',
      );
    }
    return const TextReply(
      'هذا رد تجريبي. اربط خدمة ذكاء اصطناعي حتى أجاوبك على سؤالك.',
    );
  }
}
