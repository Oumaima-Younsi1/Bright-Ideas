import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

import '../screens/friend_profile.dart';
import '../screens/profil.dart';

class IdeaCard extends StatelessWidget {
  final Map idea;
  final Future<void> Function() reload;
  const IdeaCard({super.key, required this.idea, required this.reload});

  Future<void> send(BuildContext context, String path, {String method = 'POST', Map<String, dynamic>? body}) =>
      guard(context, () async {
        await api('/social/ideas/${idea['id']}$path', method: method, body: body);
        await reload();
      });

  /// Ouvre le profil de l'auteur de l'idée (le mien si c'est mon idée).
  Future<void> openAuthor(BuildContext context) => guard(context, () async {
        final email = '${idea['authorKey']}'.toLowerCase();
        Widget page = const Profile();
        if (email != myEmail) {
          final List people = await api('/social/profiles');
          final found = people.where((p) => '${p['email']}'.toLowerCase() == email);
          if (found.isEmpty) throw 'Profil introuvable.';
          page = FriendProfile(person: found.first);
        }
        if (!context.mounted) return;
        await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
        await reload();
      });

  /// Insère l'emoji à la position du curseur.
  void addEmoji(TextEditingController c, String emoji) {
    final sel = c.selection;
    final start = sel.isValid ? sel.start : c.text.length;
    final end = sel.isValid ? sel.end : c.text.length;
    final text = c.text.replaceRange(start, end, emoji);
    if (text.length > 300) return;
    c.value = TextEditingValue(text: text, selection: TextSelection.collapsed(offset: start + emoji.length));
  }

  Future<void> comment(BuildContext context, [Map? parent]) async {
    final c = TextEditingController();
    bool emojis = false;
    final text = await showDialog<String>(
      context: context,
      builder: (d) => StatefulBuilder(
        builder: (d, update) => AlertDialog(
          title: Text(parent == null ? 'Commenter' : 'Répondre à ${parent['authorName']}'),
          content: SizedBox(
            width: 320,
            child: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                TextField(
                  controller: c,
                  maxLength: 300,
                  maxLines: 3,
                  autofocus: true,
                  decoration: InputDecoration(
                    suffixIcon: IconButton(
                      tooltip: 'Ajouter un emoji',
                      icon: const Icon(Icons.emoji_emotions_outlined),
                      onPressed: () => update(() => emojis = !emojis),
                    ),
                  ),
                ),
                if (emojis)
                  Wrap(children: [
                    for (final e in const ['😀', '😂', '😍', '😊', '😉', '😎', '🤔', '😮', '😢', '👍', '👏', '🙏', '💪', '❤️', '🔥', '🎉', '💡', '✨', '🚀', '✅'])
                      InkWell(
                        onTap: () => addEmoji(c, e),
                        child: Padding(padding: const EdgeInsets.all(6), child: Text(e, style: const TextStyle(fontSize: 24))),
                      ),
                  ]),
              ]),
            ),
          ),
          actions: [TextButton(onPressed: () => Navigator.pop(d, c.text), child: const Text('Publier'))],
        ),
      ),
    );
    if (text == null || text.trim().isEmpty || !context.mounted) return;
    await send(context, '/comments', body: {'text': text, 'parentId': parent?['parentId'] ?? parent?['id']});
  }

  @override
  Widget build(BuildContext context) {
    final member = token != null;
    final mine = member && '${idea['authorKey']}'.toLowerCase() == myEmail;
    final List likes = idea['likedBy'] ?? [], saves = idea['savedBy'] ?? [], all = idea['comments'] ?? [];
    final roots = all.where((c) => c['parentId'] == null || !all.any((p) => p['id'] == c['parentId']));
    final ordered = [for (final r in roots) ...[r, ...all.where((c) => c['parentId'] == r['id'])]];
    Widget action(IconData icon, String label, VoidCallback run) => Expanded(
          child: TextButton.icon(
            style: TextButton.styleFrom(foregroundColor: const Color(0xFF684329), padding: EdgeInsets.zero),
            onPressed: member ? run : null,
            icon: Icon(icon, size: 19),
            label: Text(label),
          ),
        );
    return Card(
      color: paper,
      elevation: 1,
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 14),
      shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Color(0xFFEFDDC8))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        ListTile(
          leading: GestureDetector(
            onTap: member ? () => openAuthor(context) : null,
            child: avatar(avatars['${idea['authorKey']}'.toLowerCase()], '${idea['authorName']}'),
          ),
          title: GestureDetector(
            onTap: member ? () => openAuthor(context) : null,
            child: Text('${idea['authorName']}', style: const TextStyle(fontWeight: FontWeight.bold)),
          ),
          subtitle: Text('${'${idea['createdAt'] ?? ''}'.split('T').first} · ${idea['category']}',
              style: const TextStyle(color: muted, fontSize: 12)),
          trailing: !mine
              ? null
              : PopupMenuButton<String>(
                  onSelected: (v) async {
                    if (v == 'edit') {
                      await Navigator.push(context, MaterialPageRoute(builder: (_) => IdeaForm(idea: idea)));
                      await reload();
                    } else if (await confirm(context, 'Supprimer cette idée ?') && context.mounted) {
                      await send(context, '', method: 'DELETE');
                    }
                  },
                  itemBuilder: (_) => const [
                    PopupMenuItem(value: 'edit', child: Text('✎ Modifier')),
                    PopupMenuItem(value: 'delete', child: Text('🗑️ Supprimer')),
                  ],
                ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${idea['title']}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text('${idea['description']}', style: const TextStyle(color: Color(0xFF6E5240))),
          ]),
        ),
        photo(idea['image']),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text('♥️ ${likes.length}', style: const TextStyle(color: muted)),
            Text('${all.length} commentaire${all.length > 1 ? 's' : ''}', style: const TextStyle(color: muted)),
          ]),
        ),
        const Divider(height: 1, color: Color(0xFFEFDDC8)),
        Row(children: [
          action(likes.contains(myEmail) ? Icons.favorite : Icons.favorite_border, 'J’aime', () => send(context, '/like')),
          action(Icons.chat_bubble_outline, 'Commenter', () => comment(context)),
          action(saves.contains(myEmail) ? Icons.bookmark : Icons.bookmark_border, 'Enregistrer', () => send(context, '/save')),
        ]),
        for (final c in ordered)
          Padding(
            padding: EdgeInsets.fromLTRB(c['parentId'] == null ? 16 : 52, 4, 16, 6),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: cream, borderRadius: BorderRadius.circular(14)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('${c['authorName']}', style: const TextStyle(fontWeight: FontWeight.bold)),
                  Text('${c['text']}'),
                ]),
              ),
              if (member)
                TextButton(onPressed: () => comment(context, c), child: const Text('Répondre')),
            ]),
          ),
      ]),
    );
  }
}

class IdeaForm extends StatefulWidget {
  final Map? idea;
  const IdeaForm({super.key, this.idea});
  @override
  State<IdeaForm> createState() => _IdeaFormState();
}

class _IdeaFormState extends State<IdeaForm> {
  late final title = TextEditingController(text: widget.idea?['title']);
  late final text = TextEditingController(text: widget.idea?['description']);
  late String image = widget.idea?['image'] ?? '';
  late String category = categories.contains(widget.idea?['category']) ? widget.idea!['category'] : categories.first;

  Future<void> save() => guard(context, () async {
        final id = widget.idea?['id'];
        await api(id == null ? '/social/ideas' : '/social/ideas/$id', method: id == null ? 'POST' : 'PUT', body: {
          'title': title.text,
          'category': category,
          'description': text.text,
          'image': image,
        });
        if (mounted) Navigator.pop(context);
      });

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(widget.idea == null ? 'Nouvelle idée' : 'Modifier l’idée')),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          field(title, 'Titre'),
          DropdownButton<String>(
            isExpanded: true,
            value: category,
            items: [for (final c in categories) DropdownMenuItem(value: c, child: Text(c))],
            onChanged: (v) => setState(() => category = v!),
          ),
          const SizedBox(height: 12),
          field(text, 'Description'),
          photo(image),
          OutlinedButton.icon(
            icon: const Icon(Icons.image),
            label: const Text('Ajouter une image'),
            onPressed: () => guard(context, () async {
              final picked = await pickImage();
              if (picked != null && mounted) setState(() => image = picked);
            }),
          ),
          FilledButton(onPressed: save, child: Text(widget.idea == null ? 'Publier' : 'Enregistrer')),
        ]),
      );
}