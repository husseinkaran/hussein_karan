import 'package:flutter/material.dart';

import '../assistant.dart';
import '../theme.dart';
import '../widgets/fahim_face.dart';
import '../widgets/round_button.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({
    super.key,
    required this.assistant,
    required this.title,
    required this.firstPrompt,
  });

  final Assistant assistant;
  final String title;
  final String firstPrompt;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _input = TextEditingController();
  final _scroll = ScrollController();
  final _messages = <ChatMessage>[];
  bool _thinking = false;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _send(widget.firstPrompt);
  }

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  void _send(String raw) {
    final text = raw.trim();
    if (text.isEmpty || _thinking) return;
    _input.clear();
    _messages.add(UserMessage(text));
    _askAssistant();
  }

  Future<void> _askAssistant() async {
    setState(() {
      _thinking = true;
      _failed = false;
    });
    _scrollToEnd();
    try {
      final reply = await widget.assistant.reply(List.unmodifiable(_messages));
      if (!mounted) return;
      setState(() => _messages.add(reply));
    } catch (_) {
      if (!mounted) return;
      setState(() => _failed = true);
    }
    setState(() => _thinking = false);
    _scrollToEnd();
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || !_scroll.hasClients) return;
      _scroll.animateTo(
        _scroll.position.maxScrollExtent,
        duration: const Duration(milliseconds: 250),
        curve: Curves.easeOut,
      );
    });
  }

  void _save() => ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('الحفظ بعده ما مربوط بقاعدة بيانات')),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Column(
        children: [
          _Header(title: widget.title, thinking: _thinking),
          Expanded(
            child: SingleChildScrollView(
              controller: _scroll,
              padding: const EdgeInsets.fromLTRB(22, 20, 22, 20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final (i, message) in _messages.indexed)
                    switch (message) {
                      UserMessage(:final text) => _UserBubble(text),
                      TextReply(:final text) => Padding(
                        padding: const EdgeInsets.only(bottom: 24),
                        child: Text(
                          text,
                          style: const TextStyle(fontSize: 17, height: 1.7),
                        ),
                      ),
                      PlanReply() => _PlanView(
                        plan: message,
                        // الأزرار تطلع لآخر خطة فقط.
                        onAction: i == _messages.length - 1 ? _send : null,
                        onSave: _save,
                      ),
                    },
                  if (_thinking)
                    const Text(
                      'فهيم يفكر…',
                      style: TextStyle(fontSize: 16, color: AppColors.muted),
                    ),
                  if (_failed) _Failure(onRetry: _askAssistant),
                ],
              ),
            ),
          ),
          _Composer(
            controller: _input,
            onSend: _thinking ? null : () => _send(_input.text),
          ),
        ],
      ),
    ),
  );
}

class _Header extends StatelessWidget {
  const _Header({required this.title, required this.thinking});

  final String title;
  final bool thinking;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.fromLTRB(20, 8, 8, 8),
    decoration: const BoxDecoration(
      border: Border(bottom: BorderSide(color: AppColors.line, width: 1.5)),
    ),
    child: Row(
      children: [
        const BackButton(color: AppColors.ink),
        const SizedBox(width: 4),
        Expanded(
          child: Text(
            title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: display(20),
          ),
        ),
        const SizedBox(width: 12),
        SizedBox(
          width: 48,
          height: 38,
          child: FahimFace(
            color: AppColors.pink,
            // يباوع فوق من يفكر، وعلى المحادثة من يخلص.
            look: thinking ? const Offset(0, -.9) : const Offset(0, .5),
          ),
        ),
      ],
    ),
  );
}

class _UserBubble extends StatelessWidget {
  const _UserBubble(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Align(
    alignment: AlignmentDirectional.centerEnd,
    child: Container(
      constraints: const BoxConstraints(maxWidth: 290),
      margin: const EdgeInsets.only(bottom: 20),
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
      decoration: const BoxDecoration(
        color: AppColors.ink,
        borderRadius: BorderRadiusDirectional.only(
          topStart: Radius.circular(20),
          topEnd: Radius.circular(20),
          bottomStart: Radius.circular(20),
          bottomEnd: Radius.circular(5),
        ),
      ),
      child: Text(
        text,
        style: const TextStyle(color: Colors.white, fontSize: 17, height: 1.6),
      ),
    ),
  );
}

class _PlanView extends StatelessWidget {
  const _PlanView({
    required this.plan,
    required this.onAction,
    required this.onSave,
  });

  final PlanReply plan;
  final ValueChanged<String>? onAction;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 24),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(plan.intro, style: const TextStyle(fontSize: 17, height: 1.7)),
        for (final (i, day) in plan.days.indexed) _DayRow(i + 1, day),
        Container(
          margin: const EdgeInsets.symmetric(vertical: 16),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          decoration: BoxDecoration(
            color: AppColors.green,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              const Expanded(
                child: Text('المجموع التقريبي', style: TextStyle(fontSize: 17)),
              ),
              Text(
                '${arabicDigits(plan.totalThousands)} ألف',
                style: display(24),
              ),
            ],
          ),
        ),
        if (onAction case final action?)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _ActionChip('أرخص', () => action('أريدها أرخص')),
              _ActionChip('بدّل يوم ٢', () => action('بدّل يوم ٢')),
              _ActionChip('احفظها', onSave),
            ],
          ),
      ],
    ),
  );
}

class _DayRow extends StatelessWidget {
  const _DayRow(this.number, this.day);

  final int number;
  final PlanDay day;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(vertical: 12),
    decoration: const BoxDecoration(
      border: Border(bottom: BorderSide(color: AppColors.line, width: 1.5)),
    ),
    child: Row(
      children: [
        SizedBox(
          width: 56,
          child: Text(arabicDigits(number), style: display(36)),
        ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                day.title,
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                day.note,
                style: const TextStyle(fontSize: 15, color: AppColors.muted),
              ),
            ],
          ),
        ),
      ],
    ),
  );
}

class _ActionChip extends StatelessWidget {
  const _ActionChip(this.label, this.onTap);

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => OutlinedButton(
    onPressed: onTap,
    style: OutlinedButton.styleFrom(
      foregroundColor: AppColors.ink,
      side: const BorderSide(color: AppColors.ink, width: 2),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      minimumSize: const Size(48, 48),
      padding: const EdgeInsets.symmetric(horizontal: 16),
      textStyle: const TextStyle(
        fontFamily: 'IBMPlexSansArabic',
        fontSize: 15,
        fontWeight: FontWeight.w600,
      ),
    ),
    child: Text(label),
  );
}

class _Failure extends StatelessWidget {
  const _Failure({required this.onRetry});

  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      const Expanded(
        child: Text(
          'ما وصل الرد. تأكد من الإنترنت.',
          style: TextStyle(fontSize: 16),
        ),
      ),
      _ActionChip('حاول مرة ثانية', onRetry),
    ],
  );
}

class _Composer extends StatelessWidget {
  const _Composer({required this.controller, required this.onSend});

  final TextEditingController controller;
  final VoidCallback? onSend;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.fromLTRB(18, 0, 18, 16),
    padding: const EdgeInsetsDirectional.fromSTEB(18, 4, 6, 4),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: AppColors.ink, width: 2.5),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Row(
      children: [
        Expanded(
          child: TextField(
            controller: controller,
            minLines: 1,
            maxLines: 4,
            textInputAction: TextInputAction.send,
            onSubmitted: (_) => onSend?.call(),
            style: const TextStyle(fontSize: 17),
            decoration: const InputDecoration(
              hintText: 'اكتب ردك',
              hintStyle: TextStyle(color: AppColors.muted),
              border: InputBorder.none,
            ),
          ),
        ),
        RoundButton(
          icon: Icons.arrow_upward_rounded,
          label: 'دز',
          color: AppColors.pink,
          onPressed: onSend,
        ),
      ],
    ),
  );
}
