import 'package:flutter/material.dart';

import '../theme.dart';

class RoundButton extends StatelessWidget {
  const RoundButton({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
    this.color = AppColors.greenSoft,
  });

  final IconData icon;

  /// يقراه قارئ الشاشة ويطلع عند الضغط المطوّل.
  final String label;
  final VoidCallback? onPressed;
  final Color color;

  @override
  Widget build(BuildContext context) => IconButton(
    onPressed: onPressed,
    tooltip: label,
    icon: Icon(icon, size: 24),
    style: IconButton.styleFrom(
      backgroundColor: color,
      foregroundColor: AppColors.ink,
      disabledBackgroundColor: color.withValues(alpha: .4),
      fixedSize: const Size.square(48),
    ),
  );
}
