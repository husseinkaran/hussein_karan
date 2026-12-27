import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme.dart';

enum FahimMouth { none, smile, wave }

/// شخصية فهيم، مرسومة بالكود بدون صور.
///
/// [look] اتجاه النظر: ‎-1 إلى 1 لكل محور (يسار/يمين، فوق/جوّا).
/// [wave] من 0 إلى 1، يحرك موجة الصوت.
class FahimFace extends StatelessWidget {
  const FahimFace({
    super.key,
    required this.color,
    this.look = Offset.zero,
    this.mouth = FahimMouth.none,
    this.wave = 0,
  });

  final Color color;
  final Offset look;
  final FahimMouth mouth;
  final double wave;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
    child: CustomPaint(
      size: Size.infinite,
      painter: _FacePainter(color, look, mouth, wave),
    ),
  );
}

class _FacePainter extends CustomPainter {
  _FacePainter(this.color, this.look, this.mouth, this.wave);

  final Color color;
  final Offset look;
  final FahimMouth mouth;
  final double wave;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height;
    final fill = Paint()..color = color;
    canvas.drawPath(
      Path()
        ..moveTo(0, h)
        ..cubicTo(-w * .02, h * .35, w * .2, 0, w * .5, 0)
        ..cubicTo(w * .8, 0, w * 1.02, h * .35, w, h)
        ..close(),
      fill,
    );

    // العيون.
    final rx = w * .1, ry = w * .12;
    final eyeY = w * .3;
    final pupil = w * .053;
    final ink = Paint()..color = AppColors.ink;
    for (final x in [w * .355, w * .645]) {
      final eye = Offset(x, eyeY);
      canvas.drawOval(
        Rect.fromCenter(center: eye, width: rx * 2, height: ry * 2),
        Paint()..color = Colors.white,
      );
      canvas.drawCircle(
        eye + Offset(look.dx * (rx - pupil), look.dy * (ry - pupil)),
        pupil,
        ink,
      );
    }

    // الحلگ.
    final stroke = Paint()
      ..color = AppColors.ink
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = w * .024;
    switch (mouth) {
      case FahimMouth.none:
        break;
      case FahimMouth.smile:
        final y = w * .475;
        canvas.drawPath(
          Path()
            ..moveTo(w * .445, y)
            ..quadraticBezierTo(w * .5, y + w * .055, w * .555, y),
          stroke,
        );
      case FahimMouth.wave:
        const base = [.15, .5, 1.0, .75, .45, .15];
        for (var i = 0; i < base.length; i++) {
          final beat = .65 + .35 * math.sin(wave * 2 * math.pi + i * 1.3);
          final half = w * .075 * base[i] * beat;
          final x = w * (.5 + (i - 2.5) * .05);
          canvas.drawLine(
            Offset(x, w * .56 - half),
            Offset(x, w * .56 + half),
            stroke,
          );
        }
    }
  }

  @override
  bool shouldRepaint(_FacePainter old) =>
      old.color != color ||
      old.look != look ||
      old.mouth != mouth ||
      old.wave != wave;
}
