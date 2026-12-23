import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart' as t show avatar;
import '../theme.dart' hide avatar;
import 'idea.dart';

class Profile extends StatefulWidget {
  const Profile({super.key});
  @override
  State<Profile> createState() => _ProfileState();
}

class _ProfileState extends State<Profile> {
  final name = TextEditingController(), alias = TextEditingController();
  final role = TextEditingController(), bio = TextEditingController(), about = TextEditingController();
  String avatar = '', banner = '';
  bool ready = false;
  List ideas = [];

  Future<void> loadIdeas() => guard(context, () async {
        final list = await api('/social/feed');
        if (mounted) setState(() => ideas = list);
      });

  Map<String, TextEditingController> get fields =>
      {'name': name, 'alias': alias, 'role': role, 'bio': bio, 'about': about};

  @override
  void initState() {
    super.initState();
    loadIdeas();
    guard(context, () async {
      final me = await api('/social/me');
      if (!mounted) return;
      setState(() {
        fields.forEach((key, c) => c.text = me[key] ?? '');
        avatar = me['avatar'] ?? '';
        banner = me['banner'] ?? '';
        ready = true;
      });
    });
  }

  Future<void> choose(bool isAvatar) => guard(context, () async {
        final picked = await pickImage();
        if (picked == null || !mounted) return;
        setState(() => isAvatar ? avatar = picked : banner = picked);
      });

  Future<void> save() => guard(context, () async {
        await api('/social/me', method: 'PUT', body: {
          for (final e in fields.entries) e.key: e.value.text,
          'avatar': avatar,
          'banner': banner,
        });
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Profil enregistré.')));
      });

  Widget list(Iterable items, String empty) => ListView(children: [
        if (items.isEmpty) Padding(padding: const EdgeInsets.all(32), child: Center(child: Text(empty))),
        for (final i in items) IdeaCard(key: ValueKey(i['id']), idea: i, reload: loadIdeas),
      ]);

  Widget form() => !ready
      ? const Center(child: CircularProgressIndicator())
      : ListView(padding: const EdgeInsets.all(16), children: [
                SizedBox(
                  height: 190,
                  child: Stack(alignment: Alignment.bottomCenter, children: [
                    Positioned(
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 140,
                      child: Container(
                        clipBehavior: Clip.antiAlias,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(20),
                          gradient: const LinearGradient(colors: [Color(0xFF5A2F11), Color(0xFFDFA457)]),
                        ),
                        child: imageOf(banner) == null ? null : Image(image: imageOf(banner)!, fit: BoxFit.cover),
                      ),
                    ),
                    CircleAvatar(radius: 54, backgroundColor: paper, child: t.avatar(avatar, name.text, 50)),
                  ]),
                ),
                Wrap(alignment: WrapAlignment.center, children: [
                  TextButton(onPressed: () => choose(true), child: const Text('Changer la photo')),
                  TextButton(onPressed: () => choose(false), child: const Text('Changer la couverture')),
                ]),
                field(name, 'Nom'),
                field(alias, 'Pseudo'),
                field(role, 'Métier'),
                field(bio, 'Bio'),
                field(about, 'À propos'),
                FilledButton(onPressed: save, child: const Text('Enregistrer')),
              ]);

  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 3,
        child: Scaffold(
          appBar: AppBar(
            title: const Text('Mon profil'),
            bottom: const TabBar(tabs: [Tab(text: 'Infos'), Tab(text: 'Mes idées'), Tab(text: 'Favoris')]),
          ),
          body: TabBarView(children: [
            form(),
            list(ideas.where((i) => '${i['authorKey']}'.toLowerCase() == myEmail), 'Vous n’avez pas encore publié d’idée.'),
            list(ideas.where((i) => (i['savedBy'] as List).contains(myEmail)), 'Aucune idée enregistrée.'),
          ]),
        ),
      );
}
