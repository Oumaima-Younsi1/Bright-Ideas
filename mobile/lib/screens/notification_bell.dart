import 'dart:async';
import 'package:flutter/material.dart';
import '../api.dart';
import '../screens/notifications.dart';

/// Cloche avec le nombre de notifications non lues (actualisé toutes les 20 s).
class NotificationBell extends StatefulWidget {
  const NotificationBell({super.key});
  @override
  State<NotificationBell> createState() => _NotificationBellState();
}

class _NotificationBellState extends State<NotificationBell> {
  int unread = 0;
  Timer? timer;

  @override
  void initState() {
    super.initState();
    refresh();
    timer = Timer.periodic(const Duration(seconds: 20), (_) => refresh());
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  Future<void> refresh() async {
    if (token == null) return;
    try {
      final res = await api('/social/notifications/unread-count');
      if (mounted) setState(() => unread = res['count']);
    } catch (_) {
      // silencieux : on réessaiera au prochain passage
    }
  }

  @override
  Widget build(BuildContext context) => IconButton(
        tooltip: 'Notifications',
        icon: Badge(
          isLabelVisible: unread > 0,
          label: Text(unread > 99 ? '99+' : '$unread'),
          child: const Icon(Icons.notifications_outlined),
        ),
        onPressed: () async {
          await Navigator.push(context, MaterialPageRoute(builder: (_) => const Notifications()));
          await refresh();
        },
      );
}
