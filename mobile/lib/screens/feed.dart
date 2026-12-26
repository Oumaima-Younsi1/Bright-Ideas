import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import '../screens/notification_bell.dart';
import '../screens/auth.dart';
import '../screens/dashboard.dart';
import '../screens/friends.dart';
import '../screens/idea.dart';
import '../screens/notifications.dart';
import '../screens/profil.dart';
import '../screens/search.dart';

class Feed extends StatefulWidget {
  const Feed({super.key});
  @override
  State<Feed> createState() => _FeedState();
}

class _FeedState extends State<Feed> {
  List ideas = [];
  String? category;
  bool popular = false;
  String myName = '';

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() => guard(context, () async {
        final list = await api('/social/feed');
        if (token != null) {
          final List people = await api('/social/profiles');
          final me = await api('/social/me');
          avatars = {for (final p in people) '${p['email']}'.toLowerCase(): '${p['avatar'] ?? ''}'};
          myName = '${me['name'] ?? me['alias'] ?? ''}';
        } else {
          myName = '';
        }
        if (mounted) setState(() => ideas = list);
      });

  Future<void> open(Widget page) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
    if (!mounted) return;
    setState(() {});
    await load();
  }

  /// La recherche peut renvoyer une catégorie à afficher sur la page.
  Future<void> search() async {
    final chosen = await Navigator.push<String>(context, MaterialPageRoute(builder: (_) => const Search()));
    if (!mounted) return;
    if (chosen != null) setState(() => category = chosen);
    await load();
  }

  Future<void> logout() => guard(context, () async {
        try {
          await api('/social/logout', method: 'POST');
        } finally {
          token = null;
          myEmail = '';
          myName = '';
          if (mounted) setState(() {});
        }
      });

  @override
  Widget build(BuildContext context) {
    final member = token != null;
    final shown = ideas.where((i) => category == null || i['category'] == category).toList();
    if (popular) {
      shown.sort((a, b) => (b['likedBy'] as List).length.compareTo((a['likedBy'] as List).length));
    }
    return Scaffold(
      appBar: AppBar(title: const Text('Bright Ideas'), actions: [
        if (member) const NotificationBell(),
        IconButton(
          tooltip: popular ? 'Tri : plus aimées' : 'Tri : plus récentes',
          icon: Icon(popular ? Icons.local_fire_department : Icons.schedule),
          onPressed: () => setState(() => popular = !popular),
        ),
      ]),
      drawer: Drawer(
        backgroundColor: cream,
        child: SafeArea(
          child: Builder(builder: (drawer) {
            Widget item(IconData icon, String label, VoidCallback run, {bool active = false}) => ListTile(
                  leading: Icon(icon, color: ink),
                  title: Text(label),
                  selected: active,
                  selectedTileColor: const Color(0xFFF4DFC5),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  onTap: () {
                    Navigator.pop(drawer);
                    run();
                  },
                );
            return ListView(padding: const EdgeInsets.all(14), children: [
              ClipRRect(borderRadius: BorderRadius.circular(20), child: Image.asset('assets/logo.png', height: 130)),
              const SizedBox(height: 16),
              item(Icons.home_outlined, 'Accueil', () {}, active: true),
              if (member) ...[
                item(Icons.add, 'Ajouter une idée', () => open(const IdeaForm())),
                item(Icons.notifications_outlined, 'Notifications', () => open(const Notifications())),
                item(Icons.bar_chart, 'Tableau de bord', () => open(const Dashboard())),
                item(Icons.people_outline, 'Mes amis', () => open(const Friends())),
                item(Icons.person_outline, 'Mon profil', () => open(const Profile())),
                item(Icons.logout, 'Déconnexion', logout),
              ] else
                item(Icons.login, 'Se connecter', () => open(const Auth())),
            ]);
          }),
        ),
      ),
      body: RefreshIndicator(
        onRefresh: load,
        child: ListView(padding: const EdgeInsets.only(bottom: 80), children: [
          WebBanner(name: myName, buttons: [
            if (!member)
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: const Color(0xFFFFF4DF), foregroundColor: const Color(0xFF5A2F11), shape: const StadiumBorder()),
                onPressed: () => open(const Auth()),
                child: const Text('Se connecter / Créer un compte'),
              ),
          ]),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
            child: TextField(
              readOnly: true,
              onTap: search,
              decoration: const InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Rechercher une idée…',
                  enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.all(Radius.circular(30)), borderSide: BorderSide(color: Color(0xFFEFDDC8))),
                  focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.all(Radius.circular(30)), borderSide: BorderSide(color: brown))),
            ),
          ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(children: [
              for (final c in categories)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    label: Text(c),
                    selected: category == c,
                    onSelected: (on) => setState(() => category = on ? c : null),
                  ),
                ),
            ]),
          ),
          if (shown.isEmpty)
            const Padding(padding: EdgeInsets.all(32), child: Center(child: Text('Aucune idée à afficher.'))),
          for (final i in shown) IdeaCard(key: ValueKey(i['id']), idea: i, reload: load),
        ]),
      ),
      floatingActionButton: member
          ? FloatingActionButton(onPressed: () => open(const IdeaForm()), child: const Icon(Icons.add))
          : null,
    );
  }
}