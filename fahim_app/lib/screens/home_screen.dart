import 'package:flutter/material.dart';

import '../assistant.dart';
import '../theme.dart';
import '../widgets/fahim_face.dart';
import '../widgets/round_button.dart';
import 'chat_screen.dart';
import 'voice_screen.dart';

/// محادثات تجريبية. بدّلها بقاعدة بياناتك.
const _history = [
  (
    title: 'سفرة أربيل ٣ أيام',
    when: 'اليوم',
    prompt: 'رتبلي سفرة لأربيل ٣ أيام، ويا العائلة، وبميزانية ٥٠٠ ألف',
  ),
  (
    title: 'شرح فاتورة الكهرباء',
    when: 'البارحة',
    prompt: 'اشرحلي فاتورة الكهرباء',
  ),
  (
    title: 'إيميل للمدير عن الإجازة',
    when: 'الأحد',
    prompt: 'اكتبلي إيميل للمدير أطلب بيه إجازة',
  ),
];

class HomeScreen extends StatefulWidget {
  const HomeScreen({
    super.key,
    required this.assistant,
    required this.userName,
  });

  final Assistant assistant;
  final String userName;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _input = TextEditingController();

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  void _openChat(String title, String prompt) {
    FocusScope.of(context).unfocus();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ChatScreen(
          assistant: widget.assistant,
          title: title,
          firstPrompt: prompt,
        ),
      ),
    );
  }

  void _send() {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    _input.clear();
    _openChat(text, text);
  }

  void _openVoice() => Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (_) => VoiceScreen(assistant: widget.assistant),
    ),
  );

  void _openCamera() => ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('التصوير بعده ما مربوط بالكاميرا')),
  );

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Stack(
              children: [
                Positioned(
                  top: 0,
                  left: 0,
                  right: 0,
                  height: top + 372,
                  child: const ColoredBox(color: AppColors.green),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Padding(
                      padding: EdgeInsets.fromLTRB(24, top + 18, 24, 0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('فهيم', style: display(24)),
                          const SizedBox(height: 14),
                          Text(
                            'هلا ${widget.userName}،\nشنو محيّرك؟',
                            style: display(42).copyWith(height: 1.2),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    const Align(
                      alignment: Alignment(-.75, 0),
                      child: SizedBox(
                        width: 256,
                        height: 150,
                        child: FahimFace(
                          color: AppColors.pink,
                          look: Offset(.6, .6),
                          mouth: FahimMouth.smile,
                        ),
                      ),
                    ),
                    _AskBox(
                      controller: _input,
                      onSend: _send,
                      onVoice: _openVoice,
                      onCamera: _openCamera,
                    ),
                  ],
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 24, 24, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('كمّل من وين وگفت', style: display(21)),
                  for (final item in _history)
                    _HistoryRow(
                      title: item.title,
                      when: item.when,
                      last: item == _history.last,
                      onTap: () => _openChat(item.title, item.prompt),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AskBox extends StatelessWidget {
  const _AskBox({
    required this.controller,
    required this.onSend,
    required this.onVoice,
    required this.onCamera,
  });

  final TextEditingController controller;
  final VoidCallback onSend, onVoice, onCamera;

  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.symmetric(horizontal: 18),
    padding: const EdgeInsets.fromLTRB(12, 6, 12, 10),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: AppColors.ink, width: 2.5),
      borderRadius: BorderRadius.circular(22),
    ),
    child: Column(
      children: [
        TextField(
          controller: controller,
          minLines: 1,
          maxLines: 4,
          textInputAction: TextInputAction.send,
          onSubmitted: (_) => onSend(),
          style: const TextStyle(fontSize: 18),
          decoration: const InputDecoration(
            hintText: 'اكتب سؤالك، أو صوّر ورقة ما فهمتها',
            hintStyle: TextStyle(color: AppColors.muted, fontSize: 17),
            border: InputBorder.none,
            contentPadding: EdgeInsets.symmetric(horizontal: 8, vertical: 10),
          ),
        ),
        Row(
          children: [
            RoundButton(
              icon: Icons.photo_camera_outlined,
              label: 'صوّر ورقة',
              onPressed: onCamera,
            ),
            const SizedBox(width: 8),
            RoundButton(
              icon: Icons.mic_none_rounded,
              label: 'احچي ويا فهيم',
              onPressed: onVoice,
            ),
            const Spacer(),
            RoundButton(
              icon: Icons.arrow_upward_rounded,
              label: 'دز',
              color: AppColors.pink,
              onPressed: onSend,
            ),
          ],
        ),
      ],
    ),
  );
}

class _HistoryRow extends StatelessWidget {
  const _HistoryRow({
    required this.title,
    required this.when,
    required this.last,
    required this.onTap,
  });

  final String title, when;
  final bool last;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    child: Container(
      constraints: const BoxConstraints(minHeight: 54),
      decoration: BoxDecoration(
        border: last
            ? null
            : const Border(
                bottom: BorderSide(color: AppColors.line, width: 1.5),
              ),
      ),
      child: Row(
        children: [
          Expanded(child: Text(title, style: const TextStyle(fontSize: 17))),
          const SizedBox(width: 12),
          Text(
            when,
            style: const TextStyle(fontSize: 14, color: AppColors.muted),
          ),
        ],
      ),
    ),
  );
}
