import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import '../screens/dashboard.dart';
import '../screens/friend_profile.dart';
import 'idea.dart';


class Profile extends StatefulWidget {
  const Profile({super.key});
  @override
  State<Profile> createState() => _ProfileState();
}

class _ProfileState extends State<Profile> {
  Map<String, dynamic>? me;
  List ideas = [], friends = [], suggestions = [], sent = [], requests = [];
  int tab = 0;
  bool recent = true;
  String? viewed; // email de l'ami dont on affiche les idées

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() => guard(context, () async {
        final r = await Future.wait([
          for (final p in ['me', 'feed', 'friends', 'friends/suggestions', 'friends/sent', 'friends/requests'])
            api('/social/$p')
        ]);
        if (!mounted) return;
        setState(() {
          me = Map<String, dynamic>.from(r[0]);
          ideas = r[1];
          friends = r[2];
          suggestions = r[3];
          sent = r[4];
          requests = r[5];
        });
      });

  String value(String key) => '${me?[key] ?? ''}';
  String nameOf(Map p) => '${p['name'] ?? p['alias'] ?? ''}';

  Future<void> save(Map<String, String> changes) => guard(context, () async {
        final body = {
          for (final k in ['name', 'alias', 'role', 'bio', 'about', 'avatar', 'banner']) k: changes[k] ?? value(k)
        };
        await api('/social/me', method: 'PUT', body: body);
        if (mounted) setState(() => me!.addAll(body));
      });

  Future<void> choose(String key) => guard(context, () async {
        final picked = await pickImage();
        if (picked != null && mounted) await save({key: picked});
      });

  /// Fenêtre de modification : champ -> (libellé, longueur maximale).
  Future<void> edit(String title, Map<String, (String, int)> fields) async {
    final inputs = {for (final k in fields.keys) k: TextEditingController(text: value(k))};
    final ok = await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            for (final e in fields.entries)
              TextField(
                controller: inputs[e.key],
                maxLength: e.value.$2,
                minLines: 1,
                maxLines: e.value.$2 > 100 ? 5 : 1,
                decoration: InputDecoration(labelText: e.value.$1),
              ),
          ]),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Annuler')),
          FilledButton(onPressed: () => Navigator.pop(d, true), child: const Text('Enregistrer')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    final changes = {for (final e in inputs.entries) e.key: e.value.text.trim()};
    if (changes['name'] == '') changes.remove('name'); // le nom est obligatoire
    await save(changes);
  }

  Future<void> open(Widget page) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
    if (mounted) await load();
  }

  Widget card(List<Widget> children) => Card(
        color: paper,
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children),
        ),
      );

  Widget header(int count) {
    final banner = imageOf(value('banner'));
    return card([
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
          Positioned(
            right: 8,
            top: 8,
            child: IconButton.filledTonal(
                tooltip: 'Changer la bannière', onPressed: () => choose('banner'), icon: const Icon(Icons.photo_camera)),
          ),
          Positioned(left: 12, bottom: 0, child: avatar(value('avatar'), value('name'), 52)),
          Positioned(
            left: 80,
            bottom: 0,
            child: IconButton.filledTonal(
                tooltip: 'Changer la photo', onPressed: () => choose('avatar'), icon: const Icon(Icons.photo_camera, size: 18)),
          ),
        ]),
      ),
      const SizedBox(height: 10),
      Text(value('name').isEmpty ? value('alias') : value('name'),
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: dark)),
      if (value('alias').isNotEmpty) Text('@${value('alias')}', style: const TextStyle(color: muted)),
      if (value('role').isNotEmpty) Text(value('role'), style: const TextStyle(color: brown)),
      const SizedBox(height: 8),
      Text(value('bio').isEmpty ? 'Ajoute une courte bio pour te présenter.' : value('bio')),
      const SizedBox(height: 10),
      Text('$count idées  ·  ${friends.length} amis', style: const TextStyle(fontWeight: FontWeight.bold)),
      const SizedBox(height: 10),
      FilledButton.icon(
        icon: const Icon(Icons.edit, size: 18),
        label: const Text('Modifier mon profil'),
        onPressed: () => edit('Modifier mon profil', {
          'name': ('Nom', 40),
          'alias': ('Alias', 30),
          'role': ('Titre', 50),
          'bio': ('Courte bio', 160),
        }),
      ),
    ]);
  }

  Widget about() => card([
        Row(children: [
          const Expanded(child: Text('À propos de moi', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold))),
          IconButton(
              tooltip: 'Modifier À propos',
              onPressed: () => edit('À propos de moi', {'about': ('Texte', 300)}),
              icon: const Icon(Icons.edit, size: 18)),
        ]),
        Text(value('about').isEmpty ? 'Présente-toi en quelques mots.' : value('about')),
        const Divider(height: 28),
        Row(children: [
          const Expanded(child: Text('Mes amis', style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold))),
          TextButton(onPressed: () => setState(() => tab = 2), child: const Text('Voir tout →')),
        ]),
        if (friends.isEmpty) const Text('Aucun ami pour l’instant.'),
        Wrap(spacing: 8, children: [
          for (final f in friends.take(6))
            ActionChip(
                onPressed: () => open(FriendProfile(person: f)),
                avatar: avatar('${f['avatar'] ?? ''}', nameOf(f), 12), label: Text(nameOf(f))),
        ]),
      ]);

  Widget person(Map p, List<Widget> actions, {VoidCallback? onTap}) => card([
        InkWell(
          onTap: onTap,
          child: Column(children: [
            avatar('${p['avatar'] ?? ''}', nameOf(p), 30),
            Text(nameOf(p), style: const TextStyle(fontWeight: FontWeight.bold)),
          ]),
        ),
        Wrap(alignment: WrapAlignment.center, children: actions),
      ]);

  Widget friendButton(String label, Map p, [String method = 'POST']) => TextButton(
        onPressed: () => guard(context, () async {
          await api('/social/friends?email=${Uri.encodeQueryComponent('${p['email']}')}', method: method);
          await load();
        }),
        child: Text(label),
      );

  Widget post(Map i) => IdeaCard(key: ValueKey(i['id']), idea: i, reload: load);

  Widget heading(String text) => Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
      child: Text(text, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.bold, color: dark)));

  List<Widget> network() {
    final waiting = requests.map((p) => p['email']).toSet();
    return [
      heading('Mon réseau'),
      if (friends.isEmpty) card([const Text('Tu n’as pas encore d’amis.')]),
      for (final f in friends) ...[
        person(f, [
          TextButton(
            onPressed: () => setState(() => viewed = viewed == f['email'] ? null : f['email']),
            child: Text(viewed == f['email'] ? 'Masquer ses idées' : 'Voir ses idées'),
          ),
          friendButton('Retirer', f, 'DELETE'),
        ], onTap: () => open(FriendProfile(person: f))),
        if (viewed == f['email'])
          for (final i in ideas.where((i) => '${i['authorKey']}'.toLowerCase() == '${f['email']}'.toLowerCase())) post(i),
      ],
      heading('Personnes à ajouter'),
      for (final p in suggestions.where((p) => !waiting.contains(p['email'])))
        person(p, [
          sent.contains('${p['email']}'.toLowerCase())
              ? const Padding(padding: EdgeInsets.all(8), child: Text('Invitation envoyée'))
              : friendButton('＋ Ajouter', p)
        ]),
    ];
  }

  List<Widget> posts(List mine) {
    final list = tab == 0 ? [...mine] : ideas.where((i) => (i['savedBy'] as List).contains(myEmail)).toList();
    list.sort((a, b) => (recent ? -1 : 1) * '${a['createdAt']}'.compareTo('${b['createdAt']}'));
    return [
      heading(tab == 0 ? 'Mes idées' : 'Mes idées favorites'),
      Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
        child: Wrap(spacing: 10, children: [
          if (tab == 0)
            FilledButton(onPressed: () => open(const IdeaForm()), child: const Text('＋ Partager une idée')),
          TextButton(
            onPressed: () => setState(() => recent = !recent),
            child: Text(recent ? 'Les plus récentes ⇅' : 'Les plus anciennes ⇅'),
          ),
        ]),
      ),
      if (list.isEmpty)
        card([Text(tab == 0 ? 'Tu n’as pas encore partagé d’idée.' : 'Aucun favori pour l’instant.')]),
      for (final i in list) post(i),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final mine = ideas.where((i) => '${i['authorKey']}'.toLowerCase() == myEmail).toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Mon profil'), actions: [
        IconButton(
            tooltip: 'Tableau de bord',
            onPressed: () => open(const Dashboard()),
            icon: const Icon(Icons.insights)),
      ]),
      body: me == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: load,
              child: ListView(padding: const EdgeInsets.symmetric(vertical: 12), children: [
                header(mine.length),
                about(),
                Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
                  for (final (n, label) in ['💡 Mes idées', '☆ Mes favoris', '♧ Mon réseau'].indexed)
                    ChoiceChip(label: Text(label), selected: tab == n, onSelected: (_) => setState(() => tab = n)),
                ]),
                const SizedBox(height: 12),
                if (tab == 2) ...network() else ...posts(mine),
              ]),
            ),
    );
  }
}