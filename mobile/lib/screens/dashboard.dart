import 'dart:math';
import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

int likesOf(Map i) => (i['likedBy'] as List?)?.length ?? 0;
int commentsOf(Map i) => (i['comments'] as List?)?.length ?? 0;
DateTime createdOf(Map i) => DateTime.tryParse('${i['createdAt']}')?.toLocal() ?? DateTime(2000);

/// Mes statistiques en haut, puis le tableau de bord général.
class Dashboard extends StatefulWidget {
  const Dashboard({super.key});
  @override
  State<Dashboard> createState() => _DashboardState();
}

class _DashboardState extends State<Dashboard> {
  List<Map> ideas = [];
  int? days;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    await guard(context, () async {
      final List list = await api('/social/feed');
      final all = list.cast<Map>();
      if (mounted) {
        setState(() => ideas = all);
      }
    });
    if (mounted) setState(() => loading = false);
  }

  Widget heading(String text) => Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Text(text, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: dark)));

  Widget section(String title, List<Widget> children) => Card(
        color: paper,
        margin: const EdgeInsets.only(bottom: 14),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: dark)),
            const SizedBox(height: 10),
            ...children,
          ]),
        ),
      );

  Widget bar(String label, int value, int maximum) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(children: [
          SizedBox(width: 110, child: Text(label, overflow: TextOverflow.ellipsis)),
          Expanded(child: LinearProgressIndicator(value: value / max(1, maximum), minHeight: 10, backgroundColor: cream)),
          SizedBox(width: 30, child: Text('$value', textAlign: TextAlign.end)),
        ]),
      );

  List<Widget> keyFigures(List<Map> list) {
    final figures = [
      (Icons.lightbulb_outline, 'Idées', list.length),
      (Icons.favorite_border, 'J’aime', list.fold<int>(0, (s, i) => s + likesOf(i))),
      (Icons.chat_bubble_outline, 'Commentaires', list.fold<int>(0, (s, i) => s + commentsOf(i))),
    ];
    return [
      Wrap(alignment: WrapAlignment.center, children: [
        for (final p in [(null, 'Tout'), (30, '30 jours'), (7, '7 jours')])
          Padding(
            padding: const EdgeInsets.all(4),
            child: ChoiceChip(label: Text(p.$2), selected: days == p.$1, onSelected: (_) => setState(() => days = p.$1)),
          ),
      ]),
      for (final f in figures)
        Card(
          color: paper,
          child: ListTile(
            leading: Icon(f.$1, color: brown),
            title: Text(f.$2),
            trailing: Text('${f.$3}', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: brown)),
          ),
        ),
    ];
  }

  List<Widget> charts(List<Map> list) {
    if (list.isEmpty) return [const Center(child: Text('Aucune idée pour le moment.'))];

    final byCategory = <String, int>{};
    final users = <String, ({String name, int ideas, int likes, int comments})>{};
    for (final i in list) {
      final raw = '${i['category'] ?? ''}';
      final c = raw.isEmpty ? 'Autre' : raw;
      byCategory[c] = (byCategory[c] ?? 0) + 1;
      final key = '${i['authorKey']}'.toLowerCase();
      final u = users[key];
      users[key] = (name: '${i['authorName']}', ideas: (u?.ideas ?? 0) + 1, likes: (u?.likes ?? 0) + likesOf(i), comments: (u?.comments ?? 0) + commentsOf(i));
    }
    final cats = byCategory.entries.toList()..sort((a, b) => b.value - a.value);
    final topUsers = users.entries.toList()..sort((a, b) {
        final x = a.value, y = b.value;
        if (x.likes != y.likes) return y.likes - x.likes;
        return x.comments != y.comments ? y.comments - x.comments : y.ideas - x.ideas;
      });
    final topIdeas = [...list]
      ..sort((a, b) => likesOf(b) != likesOf(a) ? likesOf(b) - likesOf(a) : commentsOf(b) - commentsOf(a));

    final now = DateTime.now();
    final week = [for (var n = 6; n >= 0; n--) DateTime(now.year, now.month, now.day - n)];
    final counts = [for (final d in week) list.where((i) => DateUtils.isSameDay(createdOf(i), d)).length];
    const names = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];

    return [
      section('Idées par catégorie', [for (final c in cats) bar(c.key, c.value, cats.first.value)]),
      section('Idées publiées (7 derniers jours)', [
        for (var n = 0; n < 7; n++) bar('${names[week[n].weekday - 1]} ${week[n].day}', counts[n], counts.reduce(max)),
      ]),
      section('★ Utilisateurs populaires', [
        for (final u in topUsers.take(5))
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: avatar(avatars[u.key], u.value.name),
            title: Text(u.value.name),
            subtitle: Text('${u.value.ideas} idée${u.value.ideas > 1 ? 's' : ''} · ✎ ${u.value.comments}'),
            trailing: Text('♥️ ${u.value.likes}'),
          ),
      ]),
      section('★ Idées populaires', [
        for (final i in topIdeas.take(5))
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text('${i['title']}'),
            subtitle: Text('${i['category']} · ${i['authorName']}'),
            trailing: Text('♥️ ${likesOf(i)} · ✎ ${commentsOf(i)}'),
          ),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final since = days == null ? null : DateTime.now().subtract(Duration(days: days!));
    final mine = ideas.where((i) => '${i['authorKey']}'.toLowerCase() == myEmail);
    final list = since == null ? mine.toList() : mine.where((i) => !createdOf(i).isBefore(since)).toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Tableau de bord')),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: load,
              child: ListView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(12),
                children: [
                  heading('Mes statistiques'),
                  ...keyFigures(list),
                  const Divider(height: 32),
                  heading('Tableau de bord général'),
                  ...charts(ideas),
                ],
              ),
            ),
    );
  }
}