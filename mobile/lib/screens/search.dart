import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import 'dashboard.dart' show createdOf, likesOf;
import 'friend_profile.dart';
import 'idea.dart';
import 'profil.dart';

const _icons = {
  'Environnement': '🌱',
  'Technologie': '💻',
  'Innovation': '💡',
  'Éducation': '🎓',
  'Santé': '🩺',
  'Société': '🤝',
  'Autre': '✨',
};

/// Minuscules et sans accents : « energie » trouve « énergie ».
String _plain(String text) {
  const from = 'àâäáãçéèêëîïíìôöóòõùûüúÿñ';
  const to = 'aaaaaceeeeiiiiooooouuuuyn';
  return text.toLowerCase().split('').map((c) {
    final i = from.indexOf(c);
    return i < 0 ? c : to[i];
  }).join();
}

String _categoryOf(Map i) {
  final c = '${i['category'] ?? ''}';
  return c.isEmpty ? 'Autre' : c;
}

String _nameOf(Map p) {
  final name = '${p['name'] ?? ''}';
  return name.isEmpty ? '${p['alias'] ?? ''}' : name;
}

/// Recherche d'idées et de profils. Renvoie une catégorie si l'on choisit
/// « Voir ces idées sur la page ».
class Search extends StatefulWidget {
  const Search({super.key});
  @override
  State<Search> createState() => _SearchState();
}

class _SearchState extends State<Search> {
  final input = TextEditingController();
  final images = <String, ImageProvider?>{}; // évite de redécoder à chaque lettre
  List<Map> ideas = [], people = [];
  String? category;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  Future<void> load() async {
    await guard(context, () async {
      final List feed = await api('/social/feed');
      // La liste des profils est réservée aux membres connectés.
      final List profiles = token == null ? [] : await api('/social/profiles');
      if (!mounted) return;
      setState(() {
        ideas = feed.cast<Map>().toList()..sort((a, b) => createdOf(b).compareTo(createdOf(a)));
        people = profiles.cast<Map>().toList()
          ..sort((a, b) => _plain(_nameOf(a)).compareTo(_plain(_nameOf(b))));
      });
    });
    if (mounted) setState(() => loading = false);
  }

  ImageProvider? cached(String? s) => images.putIfAbsent(s ?? '', () => imageOf(s));

  Future<void> open(Widget page) async {
    FocusScope.of(context).unfocus();
    await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
    if (mounted) await load();
  }

  void choose(String? name) => setState(() {
        category = name;
        input.clear();
      });

  Widget title(String text) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
        child: Text(text, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: dark)),
      );

  Widget empty(String text) =>
      Padding(padding: const EdgeInsets.all(24), child: Center(child: Text(text, textAlign: TextAlign.center)));

  Widget personTile(Map p) {
    final email = '${p['email']}'.toLowerCase();
    final details = [
      if ('${p['alias'] ?? ''}'.isNotEmpty) '@${p['alias']}',
      if ('${p['role'] ?? ''}'.isNotEmpty) '${p['role']}',
    ].join(' · ');
    return ListTile(
      leading: avatar('${p['avatar'] ?? ''}', _nameOf(p)),
      title: Text(_nameOf(p)),
      subtitle: details.isEmpty ? null : Text(details, maxLines: 1, overflow: TextOverflow.ellipsis),
      trailing: const Icon(Icons.chevron_right, color: muted),
      onTap: () => open(email == myEmail ? const Profile() : FriendProfile(person: p)),
    );
  }

  Widget ideaTile(Map i) {
    final picture = cached('${i['image'] ?? ''}');
    return ListTile(
      leading: Container(
        width: 52,
        height: 52,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: cream,
          borderRadius: BorderRadius.circular(10),
          image: picture == null ? null : DecorationImage(image: picture, fit: BoxFit.cover),
        ),
        child: picture == null ? const Text('💡') : null,
      ),
      title: Text('${i['title']}', maxLines: 1, overflow: TextOverflow.ellipsis),
      subtitle: Text('${_categoryOf(i)} · par ${i['authorName']} · ♥ ${likesOf(i)}',
          maxLines: 1, overflow: TextOverflow.ellipsis),
      onTap: () => open(IdeaPage(idea: i)),
    );
  }

  /// Tuile d'une catégorie, illustrée par sa dernière idée avec image.
  Widget tile(String name) {
    final list = ideas.where((i) => _categoryOf(i) == name).toList();
    final withImage = list.where((i) => '${i['image'] ?? ''}'.isNotEmpty);
    final picture = withImage.isEmpty ? null : cached('${withImage.first['image']}');
    return InkWell(
      onTap: () => choose(name),
      borderRadius: BorderRadius.circular(16),
      child: Ink(
        decoration: BoxDecoration(
          color: const Color(0xFF8A5423),
          borderRadius: BorderRadius.circular(16),
          image: picture == null
              ? null
              : DecorationImage(
                  image: picture,
                  fit: BoxFit.cover,
                  colorFilter: const ColorFilter.mode(Color(0x77000000), BlendMode.darken)),
        ),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(mainAxisAlignment: MainAxisAlignment.end, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${_icons[name] ?? '💡'} $name',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            Text('${list.length} idée${list.length > 1 ? 's' : ''}',
                style: const TextStyle(color: Color(0xFFF8E4C6), fontSize: 12)),
          ]),
        ),
      ),
    );
  }

  List<Widget> content() {
    final words = _plain(input.text).split(RegExp(r'[^\p{L}\p{N}]+', unicode: true)).where((w) => w.isNotEmpty).toList();
    bool matches(String text) {
      final plain = _plain(text);
      return words.every(plain.contains);
    }

    bool ideaMatches(Map i) => matches('${i['title']} ${i['description']} ${i['authorName']} ${_categoryOf(i)}');

    // 1) une catégorie est ouverte : ses idées
    if (category != null) {
      final found = ideas.where((i) => _categoryOf(i) == category && ideaMatches(i)).toList();
      return [
        title('${_icons[category] ?? '💡'} $category'),
        if (found.isEmpty) empty('Aucune idée à afficher.'),
        for (final i in found) ideaTile(i),
        Padding(
          padding: const EdgeInsets.all(16),
          child: FilledButton(
              onPressed: () => Navigator.pop(context, category), child: const Text('Voir ces idées sur la page')),
        ),
      ];
    }

    // 2) rien de tapé : catégories puis personnes
    if (words.isEmpty) {
      return [
        title('Découvrir par catégorie'),
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 12),
          crossAxisCount: 2,
          childAspectRatio: 1.6,
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          children: [for (final c in categories) tile(c)],
        ),
        if (people.isNotEmpty) title('Profils'),
        for (final p in people) personTile(p),
        if (token == null) empty('Connectez-vous pour rechercher des profils.'),
      ];
    }

    // 3) recherche globale : profils (par nom ou alias) puis idées
    final foundPeople = people.where((p) => matches('${p['name'] ?? ''} ${p['alias'] ?? ''}')).toList();
    final foundIdeas = ideas.where(ideaMatches).take(30).toList();
    return [
      if (foundPeople.isNotEmpty) title('Profils'),
      for (final p in foundPeople) personTile(p),
      if (foundIdeas.isNotEmpty) title('Idées'),
      for (final i in foundIdeas) ideaTile(i),
      if (foundPeople.isEmpty && foundIdeas.isEmpty) empty('Aucun résultat.'),
      if (token == null) empty('Connectez-vous pour rechercher des profils.'),
    ];
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          titleSpacing: 0,
          title: Padding(
            padding: const EdgeInsets.only(right: 12),
            child: TextField(
              controller: input,
              autofocus: true,
              maxLength: 100,
              textInputAction: TextInputAction.search,
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                counterText: '',
                isDense: true,
                hintText: category == null ? 'Idée ou profil…' : 'Rechercher dans $category…',
                suffixIcon: input.text.isEmpty
                    ? null
                    : IconButton(
                        tooltip: 'Effacer la recherche',
                        icon: const Icon(Icons.close),
                        onPressed: () => setState(input.clear)),
              ),
            ),
          ),
        ),
        // Le retour quitte d'abord la catégorie ouverte.
        body: PopScope(
          canPop: category == null,
          onPopInvokedWithResult: (didPop, result) {
            if (!didPop) choose(null);
          },
          child: loading
              ? const Center(child: CircularProgressIndicator())
              : ListView(
                  keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                  padding: const EdgeInsets.only(bottom: 24),
                  children: content(),
                ),
        ),
      );
}

/// Une seule idée, ouverte depuis la recherche.
class IdeaPage extends StatefulWidget {
  final Map idea;
  const IdeaPage({super.key, required this.idea});
  @override
  State<IdeaPage> createState() => _IdeaPageState();
}

class _IdeaPageState extends State<IdeaPage> {
  late Map idea = widget.idea;

  Future<void> reload() => guard(context, () async {
        final List list = await api('/social/feed');
        if (!mounted) return;
        final found = list.cast<Map>().where((i) => i['id'] == idea['id']);
        if (found.isEmpty) {
          Navigator.pop(context); // l'idée vient d'être supprimée
        } else {
          setState(() => idea = found.first);
        }
      });

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Idée')),
        body: ListView(
          padding: const EdgeInsets.symmetric(vertical: 12),
          children: [IdeaCard(idea: idea, reload: reload)],
        ),
      );
}