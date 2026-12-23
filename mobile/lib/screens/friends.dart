import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';
import '../screens/friend_profile.dart';

class Friends extends StatefulWidget {
  const Friends({super.key});
  @override
  State<Friends> createState() => _FriendsState();
}

class _FriendsState extends State<Friends> {
  List requests = [], friends = [], others = [], sent = [];

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() => guard(context, () async {
        final r = await Future.wait([
          for (final p in ['/requests', '', '/suggestions', '/sent']) api('/social/friends$p')
        ]);
        if (mounted) {
          setState(() {
            requests = r[0];
            friends = r[1];
            others = r[2];
            sent = r[3];
          });
        }
      });

  Widget button(String label, String path, Map p, [String method = 'POST']) => TextButton(
        onPressed: () => guard(context, () async {
          await api('/social/friends$path?email=${Uri.encodeQueryComponent(p['email'])}', method: method);
          await load();
        }),
        child: Text(label),
      );

  Widget person(Map p, List<Widget> actions) => ListTile(
        onTap: friends.contains(p)
            ? () => Navigator.push(context, MaterialPageRoute(builder: (_) => FriendProfile(person: p)))
            : null,
        leading: avatar('${p['avatar'] ?? ''}', '${p['name'] ?? p['alias']}'),
        title: Text('${p['name'] ?? p['alias']}'),
        trailing: Row(mainAxisSize: MainAxisSize.min, children: actions),
      );

  Widget heading(String t) => Padding(padding: const EdgeInsets.all(16), child: Text(t, style: const TextStyle(fontSize: 18)));

  @override
  Widget build(BuildContext context) {
    final waiting = requests.map((p) => p['email']).toSet();
    return Scaffold(
      appBar: AppBar(title: const Text('Amis')),
      body: RefreshIndicator(
        onRefresh: load,
        child: ListView(children: [
          heading('Invitations reçues'),
          for (final p in requests) person(p, [button('Accepter', '/accept', p), button('Refuser', '/refuse', p)]),
          heading('Mes amis'),
          for (final p in friends) person(p, [button('Retirer', '', p, 'DELETE')]),
          heading('Suggestions'),
          for (final p in others.where((p) => !waiting.contains(p['email'])))
            person(p, [
              sent.contains('${p['email']}'.toLowerCase()) ? const Text('Invitation envoyée') : button('Ajouter', '', p)
            ]),
        ]),
      ),
    );
  }
}