import 'dart:async';

import 'package:flutter/material.dart';

import '../assistant.dart';
import '../theme.dart';
import '../widgets/fahim_face.dart';
import 'chat_screen.dart';

/// شاشة الصوت. الكلام هنا تجريبي ويطلع كلمة كلمة؛
/// للصوت الحقيقي بدّل [_tick] بنتائج باكج مثل speech_to_text.
class VoiceScreen extends StatefulWidget {
  const VoiceScreen({super.key, required this.assistant});

  final Assistant assistant;

  @override
  State<VoiceScreen> createState() => _VoiceScreenState();
}

class _VoiceScreenState extends State<VoiceScreen>
    with SingleTickerProviderStateMixin {
  static const _step = Duration(milliseconds: 500);
  static const _words = [
    'ذكّرني',
    'باچر',
    'الصبح',
    'أدفع',
    'فاتورة',
    'الكهرباء',
    'قبل',
    'الدوام',
  ];

  late final _wave = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  );
  late final Timer _timer;
  int _ticks = 0;

  int get _heard => _ticks.clamp(0, _words.length);

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(_step, _tick);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // يحترم إعداد "تقليل الحركة" بالموبايل.
    if (MediaQuery.disableAnimationsOf(context)) {
      _wave.stop();
    } else if (!_wave.isAnimating) {
      _wave.repeat();
    }
  }

  void _tick(Timer _) => setState(() => _ticks++);

  @override
  void dispose() {
    _timer.cancel();
    _wave.dispose();
    super.dispose();
  }

  void _finish() {
    final text = _words.take(_heard).join(' ');
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => ChatScreen(
          assistant: widget.assistant,
          title: text,
          firstPrompt: text,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final elapsed = _step * _ticks;
    final seconds = (elapsed.inSeconds % 60).toString().padLeft(2, '0');
    // آخر كلمة تطلع باهتة لأن بعدها ما مؤكدة.
    final settled = _words.take(_heard > 0 ? _heard - 1 : 0).join(' ');
    final latest = _heard > 0 ? _words[_heard - 1] : '';
    final allHeard = _ticks > _words.length;

    return Scaffold(
      backgroundColor: AppColors.pink,
      body: Stack(
        children: [
          Positioned(
            left: -30,
            right: -30,
            bottom: 0,
            height: 440,
            child: AnimatedBuilder(
              animation: _wave,
              builder: (_, _) => FahimFace(
                color: AppColors.green,
                look: const Offset(0, -.6),
                mouth: FahimMouth.wave,
                wave: _wave.value,
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      const BackButton(color: AppColors.ink),
                      const Expanded(
                        child: Text(
                          'أسمعك',
                          style: TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      Text(
                        arabicDigits('${elapsed.inMinutes}:$seconds'),
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(text: settled),
                        if (settled.isNotEmpty) const TextSpan(text: ' '),
                        TextSpan(
                          text: latest,
                          style: TextStyle(
                            color: AppColors.ink.withValues(
                              alpha: allHeard ? 1 : .55,
                            ),
                          ),
                        ),
                      ],
                    ),
                    style: display(36),
                  ),
                  const Spacer(),
                  Center(
                    child: FilledButton(
                      onPressed: _heard > 0 ? _finish : null,
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.paper,
                        foregroundColor: AppColors.ink,
                        disabledBackgroundColor: AppColors.paper,
                        minimumSize: const Size(170, 56),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(18),
                        ),
                        textStyle: const TextStyle(
                          fontFamily: 'IBMPlexSansArabic',
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      child: const Text('خلصت كلامي'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
