import 'dart:async';
import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import '../screens/friends.dart';
import 'idea.dart';

const types = {
  'friend_request': (Icons.person_add, 'Invitations', 'vous a envoyé une invitation'),
  'friend_accept': (Icons.check, 'Acceptations', 'a accepté votre invitation'),
  'reply': (Icons.reply, 'Réponses', 'a répondu à votre commentaire sur'),
  'like': (Icons.favorite, 'J’aime', 'a aimé votre idée'),
  'comment': (Icons.chat_bubble, 'Commentaires', 'a commenté votre idée'),
  'save': (Icons.bookmark, 'Favoris', 'a ajouté votre idée à ses favoris'),
};

DateTime dateOf(Map n) => DateTime.tryParse('${n['createdAt']}')?.toLocal() ?? DateTime.now();

String timeAgo(DateTime d) {
  final diff = DateTime.now().difference(d);
  if (diff.inMinutes < 1) return 'à l’instant';
  if (diff.inHours < 1) return 'il y a ${diff.inMinutes} min';
  if (diff.inDays < 1) return 'il y a ${diff.inHours} h';
  if (diff.inDays < 7) return 'il y a ${diff.inDays} j';
  return '${d.day}/${d.month}/${d.year}';
}

String groupOf(DateTime d) {
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  if (!d.isBefore(today)) return 'Aujourd’hui';
  if (!d.isBefore(today.subtract(const Duration(days: 1)))) return 'Hier';
  if (!d.isBefore(today.subtract(const Duration(days: 6)))) return 'Cette semaine';
  return 'Plus ancien';
}

class Notifications extends StatefulWidget {
  const Notifications({super.key});
  @override
  State<Notifications> createState() => _NotificationsState();
}

class _NotificationsState extends State<Notifications> {
  List items = [];
  bool loading = true, unreadOnly = false;
  String? type;
  Timer? timer;

  @override
  void initState() {
    super.initState();
    load();
    timer = Timer.periodic(const Duration(seconds: 30), (_) => load());
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  Future<void> load() async {
    await guard(context, () async {
      final List list = await api('/social/notifications');
      if (mounted) setState(() => items = list);
    });
    if (mounted) setState(() => loading = false);
  }

  /// Envoie une modification puis recharge la liste.
  Future<void> send(String path, [String method = 'POST']) => guard(context, () async {
        try {
          await api(path, method: method);
        } finally {
          if (mounted) await load();
        }
      });

  Future<void> openItem(Map n) async {
    if (n['read'] != true) await send('/social/notifications/${n['id']}/read');
    if (!mounted) return;
    final Widget page = n['ideaId'] == null ? const Friends() : IdeaPage(id: n['ideaId']);
    await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
    if (mounted) await load();
  }

  Widget tile(Map n) {
    final meta = types[n['type']] ?? types['like']!;
    final read = n['read'] == true;
    final email = Uri.encodeQueryComponent('${n['fromKey']}');
    return Dismissible(
      key: ValueKey(n['id']),
      direction: DismissDirection.endToStart,
      background: Container(
        color: Colors.red.shade400,
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 24),
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      onDismissed: (_) {
        setState(() => items = items.where((x) => x['id'] != n['id']).toList());
        send('/social/notifications/${n['id']}', 'DELETE');
      },
      child: Card(
        color: read ? paper : cream,
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 8),
        child: Column(children: [
          ListTile(
            onTap: () => openItem(n),
            leading: avatar(avatars['${n['fromKey']}'.toLowerCase()], '${n['fromName']}'),
            title: Text.rich(TextSpan(children: [
              TextSpan(text: '${n['fromName']} ', style: const TextStyle(fontWeight: FontWeight.bold)),
              TextSpan(text: meta.$3),
              if (n['ideaTitle'] != null) TextSpan(text: ' « ${n['ideaTitle']} »'),
            ])),
            subtitle: Text(
                '${'${n['text'] ?? ''}'.isEmpty ? '' : '« ${n['text']} »\n'}${timeAgo(dateOf(n))}',
                style: const TextStyle(color: muted)),
            trailing: Icon(meta.$1, color: brown, size: 20),
          ),
          if (n['type'] == 'friend_request')
            Row(mainAxisAlignment: MainAxisAlignment.end, children: [
              TextButton(onPressed: () => send('/social/friends/refuse?email=$email'), child: const Text('Refuser')),
              TextButton(onPressed: () => send('/social/friends/accept?email=$email'), child: const Text('Accepter')),
            ]),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final shown = items.where((n) => (!unreadOnly || n['read'] != true) && (type == null || n['type'] == type)).toList();
    final unread = items.where((n) => n['read'] != true).length;
    String? group;
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications'), actions: [
        IconButton(
          tooltip: 'Tout marquer comme lu',
          icon: const Icon(Icons.done_all),
          onPressed: unread == 0 ? null : () => send('/social/notifications/read-all'),
        ),
        IconButton(
          tooltip: 'Tout effacer',
          icon: const Icon(Icons.delete_outline),
          onPressed: items.isEmpty
              ? null
              : () async {
                  if (await confirm(context, 'Tout effacer ?') && mounted) {
                    await send('/social/notifications', 'DELETE');
                  }
                },
        ),
      ]),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: load,
              child: ListView(physics: const AlwaysScrollableScrollPhysics(), children: [
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.all(12),
                  child: Row(children: [
                    FilterChip(
                      label: Text('Non lues ($unread)'),
                      selected: unreadOnly,
                      onSelected: (v) => setState(() => unreadOnly = v),
                    ),
                    for (final e in types.entries)
                      Padding(
                        padding: const EdgeInsets.only(left: 8),
                        child: FilterChip(
                          label: Text(e.value.$2),
                          selected: type == e.key,
                          onSelected: (v) => setState(() => type = v ? e.key : null),
                        ),
                      ),
                  ]),
                ),
                if (shown.isEmpty)
                  const Padding(padding: EdgeInsets.all(32), child: Center(child: Text('Aucune notification.'))),
                for (final n in shown) ...[
                  if (group != (group = groupOf(dateOf(n))))
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                      child: Text(group!, style: const TextStyle(fontWeight: FontWeight.bold, color: dark)),
                    ),
                  tile(n),
                ],
              ]),
            ),
    );
  }
}

/// Affiche l'idée concernée par une notification.
class IdeaPage extends StatefulWidget {
  final String id;
  const IdeaPage({super.key, required this.id});
  @override
  State<IdeaPage> createState() => _IdeaPageState();
}

class _IdeaPageState extends State<IdeaPage> {
  Map? idea;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    await guard(context, () async {
      final List list = await api('/social/feed');
      final found = list.where((i) => i['id'] == widget.id);
      if (mounted) setState(() => idea = found.isEmpty ? null : found.first);
    });
    if (mounted) setState(() => loading = false);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Idée')),
        body: loading
            ? const Center(child: CircularProgressIndicator())
            : idea == null
                ? const Center(child: Text('Cette idée n’est plus disponible.'))
                : ListView(padding: const EdgeInsets.only(top: 12), children: [IdeaCard(idea: idea!, reload: load)]),
      );
}
