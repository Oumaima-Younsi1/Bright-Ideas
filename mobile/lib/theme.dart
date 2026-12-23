import 'dart:math';
import 'package:flutter/material.dart';
import 'api.dart';

// Couleurs reprises des fichiers CSS de la version web.
const brown = Color(0xFF7B3F00), dark = Color(0xFF3B2314), ink = Color(0xFF482B1C);
const muted = Color(0xFF94775D), cream = Color(0xFFFFF1DF), paper = Color(0xFFFFFDF9);

/// Photos des auteurs, indexées par email.
Map<String, String> avatars = {};

OutlineInputBorder _border(Color c, double r) =>
    OutlineInputBorder(borderRadius: BorderRadius.circular(r), borderSide: BorderSide(color: c));

final appTheme = ThemeData(
  colorScheme: ColorScheme.fromSeed(seedColor: brown, primary: brown, surface: paper, onSurface: ink),
  scaffoldBackgroundColor: const Color(0xFFFBF5EF),
  appBarTheme: const AppBarTheme(backgroundColor: paper, foregroundColor: ink, surfaceTintColor: Colors.transparent),
  inputDecorationTheme: InputDecorationTheme(
    filled: true,
    fillColor: Colors.white,
    hintStyle: const TextStyle(color: Color(0xFFB49B84)),
    enabledBorder: _border(const Color(0xFFE3D2C3), 8),
    focusedBorder: _border(brown, 8),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      backgroundColor: brown,
      minimumSize: const Size(88, 46),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
    ),
  ),
);

Widget avatar(String? image, String name, [double radius = 21]) {
  final picture = imageOf(image);
  return CircleAvatar(
    radius: radius,
    backgroundColor: const Color(0xFFF6E5D0),
    foregroundImage: picture,
    child: Text(name.isEmpty ? '?' : name[0].toUpperCase(),
        style: TextStyle(color: brown, fontWeight: FontWeight.bold, fontSize: radius * .8)),
  );
}

/// Carte centrée des pages de connexion, comme « loginCard » sur le web.
class AuthCard extends StatelessWidget {
  final String title, subtitle;
  final List<Widget> children;
  const AuthCard({super.key, required this.title, required this.subtitle, required this.children});

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(),
        body: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: const Color(0xFFFBF5EF),
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0xFFE3D2C3)),
                boxShadow: const [BoxShadow(color: Color(0x1F3B2314), blurRadius: 25, offset: Offset(0, 10))],
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Image.asset('assets/logo.png', height: 80),
                const SizedBox(height: 12),
                Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 24, color: dark, fontWeight: FontWeight.bold)),
                Text(subtitle, textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF8B7563))),
                const SizedBox(height: 20),
                ...children,
              ]),
            ),
          ),
        ),
      );
}

/// Bannière brune de l'accueil avec ses rayons lumineux.
class WebBanner extends StatelessWidget {
  final String name;
  final List<Widget> buttons;
  const WebBanner({super.key, required this.name, this.buttons = const []});

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.all(12),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: const LinearGradient(
              colors: [Color(0xFF5A2F11), Color(0xFF7D4519), Color(0xFFB8742F), Color(0xFFDFA457)],
              stops: [0, .38, .72, 1]),
        ),
        child: CustomPaint(
          painter: _Rays(),
          child: Padding(
            padding: const EdgeInsets.all(22),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(name.isEmpty ? 'Bonjour 👋' : 'Bonjour, $name 👋',
                  style: const TextStyle(color: Color(0xFFFFE2A8), fontSize: 26, fontWeight: FontWeight.bold)),
              const SizedBox(height: 6),
              const Text('Bienvenue sur Bright Ideas', style: TextStyle(color: Colors.white, fontSize: 17)),
              const Text('Partagez vos idées et découvrez celles de toute la communauté.',
                  style: TextStyle(color: Color(0xFFF8E4C6))),
              if (buttons.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Wrap(spacing: 10, children: buttons)),
            ]),
          ),
        ),
      );
}

class _Rays extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final centre = Offset(size.width * .9, size.height * .35);
    final line = Paint()
      ..color = const Color(0x44FFE2A8)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    for (var i = 0; i < 32; i++) {
      final d = Offset(cos(i * pi / 16), sin(i * pi / 16));
      canvas.drawLine(centre + d * 50, centre + d * (i.isOdd ? 160 : 240), line);
    }
    for (final r in [30.0, 48.0, 68.0]) {
      canvas.drawCircle(centre, r, line);
    }
  }

  @override
  bool shouldRepaint(CustomPainter oldDelegate) => false;
}
