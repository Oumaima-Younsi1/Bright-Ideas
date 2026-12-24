import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'idea.dart';

/// Profil d'un ami, en lecture seule.
class FriendProfile extends StatefulWidget {
  final Map person;
  const FriendProfile({super.key, required this.person});
  @override
  State<FriendProfile> createState() => _FriendProfileState();
}

class _FriendProfileState extends State<FriendProfile> {
  List ideas = [];
  bool loading = true, recent = true;
  int tab = 0;
  String bannerData = '';

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    await guard(context, () async {
      final List list = await api('/social/feed');
      final full = await api('/social/profile?email=${Uri.encodeQueryComponent('${widget.person['email']}')}');
      if (mounted) setState(() => bannerData = '${full['banner'] ?? ''}');
      final email = '${widget.person['email']}'.toLowerCase();
      if (mounted) setState(() => ideas = list);
    });
    if (mounted) setState(() => loading = false);
  }

  String value(String key) => '${widget.person[key] ?? ''}';

  Widget card(List<Widget> children) => Card(
        color: paper,
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        ),
      );

  @override
  Widget build(BuildContext context) {
    final name = value('name').isEmpty ? value('alias') : value('name');
    final banner = imageOf(bannerData);
    final email = value('email').toLowerCase();
    final theirs = ideas.where((i) => '${i['authorKey']}'.toLowerCase() == email).toList();
    final list = tab == 0 ? [...theirs] : ideas.where((i) => (i['savedBy'] as List).contains(email)).toList();
    list.sort((a, b) => (recent ? -1 : 1) * '${a['createdAt']}'.compareTo('${b['createdAt']}'));
    return Scaffold(
      appBar: AppBar(title: Text(name)),
      body: RefreshIndicator(
        onRefresh: load,
        child: ListView(padding: const EdgeInsets.symmetric(vertical: 12), children: [
          card([
            SizedBox(
              height: 180,
              child: Stack(children: [
                Container(
                  height: 130,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(16),
                    gradient: const LinearGradient(colors: [Color(0xFF5A2F11), Color(0xFFDFA457)]),
                    image: banner == null ? null : DecorationImage(image: banner, fit: BoxFit.cover),
                  ),
                ),
                Positioned(left: 12, bottom: 0, child: avatar(value('avatar'), name, 52)),
              ]),
            ),
            const SizedBox(height: 10),
            Text(name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: dark)),
            if (value('alias').isNotEmpty) Text('@${value('alias')}', style: const TextStyle(color: muted)),
            if (value('role').isNotEmpty) Text(value('role'), style: const TextStyle(color: brown)),
            if (value('bio').isNotEmpty) Text(value('bio')),
            const SizedBox(height: 10),
            Text('${theirs.length} idées', style: const TextStyle(fontWeight: FontWeight.bold)),
          ]),
          card([
            const Text('À propos', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text(value('about').isEmpty ? 'Rien à afficher pour l’instant.' : value('about')),
          ]),
          Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
            for (final (n, label) in ['💡 Ses idées', '☆ Ses favoris'].indexed)
              ChoiceChip(label: Text(label), selected: tab == n, onSelected: (_) => setState(() => tab = n)),
          ]),
          Center(
            child: TextButton(
              onPressed: () => setState(() => recent = !recent),
              child: Text(recent ? 'Les plus récentes ⇅' : 'Les plus anciennes ⇅'),
            ),
          ),
          if (loading)
            const Center(child: CircularProgressIndicator())
          else if (list.isEmpty)
            card([const Text('Aucune idée à afficher.')]),
          for (final i in list) IdeaCard(key: ValueKey(i['id']), idea: i, reload: load),
        ]),
      ),
    );
  }
}