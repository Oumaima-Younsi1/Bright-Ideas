import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';


const apiRoot = 'http://10.0.2.2:8080/api';
String? token;
String myEmail = '';

Future<dynamic> api(String path, {String method = 'GET', Map<String, dynamic>? body}) async {
  final req = http.Request(method, Uri.parse('$apiRoot$path'));
  req.headers['Content-Type'] = 'application/json';
  if (token != null) req.headers['X-User-Token'] = token!;
  if (body != null) req.body = jsonEncode(body);
  final res = await http.Response.fromStream(await req.send().timeout(const Duration(seconds: 15)));
  final text = utf8.decode(res.bodyBytes);
  if (res.statusCode >= 300) throw text.isEmpty ? 'Erreur ${res.statusCode}' : text;
  try {
    return text.isEmpty ? null : jsonDecode(text);
  } catch (_) {
    return text;
  }
}

Future<void> guard(BuildContext context, Future<void> Function() action) async {
  try {
    await action();
  } catch (e) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }
}

Widget field(TextEditingController c, String label, {bool hidden = false}) => Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextField(
        controller: c,
        obscureText: hidden,
        decoration: InputDecoration(labelText: label, border: const OutlineInputBorder()),
      ),
    );

// Choisit une photo dans la galerie et la renvoie au format "data:image/..." comme le web.
Future<String?> pickImage() async {
  final file = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 900, imageQuality: 70);
  if (file == null) return null;
  final type = file.name.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
  return 'data:image/$type;base64,${base64Encode(await file.readAsBytes())}';
}

ImageProvider? imageOf(String? s) {
  if (s == null || s.isEmpty) return null;
  if (s.startsWith('data:')) return MemoryImage(base64Decode(s.split(',').last));
  if (s.startsWith('http')) return NetworkImage(s);
  return null;
}

Widget photo(String? s) {
  final image = imageOf(s);
  if (image == null) return const SizedBox.shrink();
  return Padding(
    padding: const EdgeInsets.all(8),
    child: Image(image: image, height: 200, width: double.infinity, fit: BoxFit.cover, gaplessPlayback: true),
  );
}

const categories = ['Environnement', 'Technologie', 'Innovation', 'Éducation', 'Santé', 'Société', 'Autre'];

Future<bool> confirm(BuildContext context, String question) async =>
    await showDialog<bool>(
      context: context,
      builder: (d) => AlertDialog(title: Text(question), actions: [
        TextButton(onPressed: () => Navigator.pop(d, false), child: const Text('Annuler')),
        FilledButton(onPressed: () => Navigator.pop(d, true), child: const Text('Confirmer')),
      ]),
    ) ??
    false;
