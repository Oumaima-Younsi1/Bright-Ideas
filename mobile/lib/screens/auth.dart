import 'package:flutter/material.dart';
import '../api.dart';
import '../theme.dart';

class Auth extends StatefulWidget {
  const Auth({super.key});
  @override
  State<Auth> createState() => _AuthState();
}

class _AuthState extends State<Auth> {
  final name = TextEditingController(), alias = TextEditingController();
  final email = TextEditingController(), password = TextEditingController();
  bool register = false;

  Future<void> submit() => guard(context, () async {
        final data = {'email': email.text.trim(), 'password': password.text};
        if (register) {
          await api('/auth/register', method: 'POST', body: {...data, 'name': name.text, 'alias': alias.text});
          if (!mounted) return;
          setState(() => register = false);
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Compte créé. Connectez-vous.')));
          return;
        }
        final user = await api('/auth/login', method: 'POST', body: data);
        if (user['token'] == null) throw 'Ce compte ne peut pas se connecter sur mobile.';
        token = user['token'];
        myEmail = '${user['email']}'.toLowerCase();
        if (mounted) Navigator.pop(context);
      });

  @override
  Widget build(BuildContext context) {
    final title = register ? 'Créer un compte' : 'Se connecter';
    return AuthCard(
      title: register ? 'Inscription' : 'Connexion',
      subtitle: register ? 'Rejoignez la communauté Bright Ideas' : 'Connectez-vous à votre compte Bright Ideas',
      children: [
        if (register) field(name, 'Nom'),
        if (register) field(alias, 'Pseudo'),
        field(email, 'Email'),
        field(password, 'Mot de passe', hidden: true),
        if (!register)
          Align(
            alignment: Alignment.centerRight,
            child: TextButton(
              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const Forgot())),
              child: const Text('Mot de passe oublié ?'),
            ),
          ),
        FilledButton(onPressed: submit, child: Text(title)),
        TextButton(
          onPressed: () => setState(() => register = !register),
          child: Text(register ? 'J’ai déjà un compte' : 'Créer un compte'),
        ),
      ],
    );
  }
}

class Forgot extends StatefulWidget {
  const Forgot({super.key});
  @override
  State<Forgot> createState() => _ForgotState();
}

class _ForgotState extends State<Forgot> {
  final email = TextEditingController(), code = TextEditingController(), password = TextEditingController();
  int step = 0;

  Future<void> next() => guard(context, () async {
        const paths = ['forgot-password', 'verify-code', 'reset-password'];
        await api('/auth/${paths[step]}', method: 'POST', body: {
          'email': email.text.trim(),
          if (step > 0) 'code': code.text.trim(),
          if (step == 2) 'newPassword': password.text,
        });
        if (!mounted) return;
        if (step < 2) {
          setState(() => step++);
        } else {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Mot de passe modifié.')));
          Navigator.pop(context);
        }
      });

  @override
  Widget build(BuildContext context) => AuthCard(
        title: 'Mot de passe oublié',
        subtitle: 'Récupérez l’accès à votre compte',
        children: [
          if (step == 0) field(email, 'Email'),
          if (step == 1) field(code, 'Code à 6 chiffres reçu par email'),
          if (step == 2) field(password, 'Nouveau mot de passe (8 caractères minimum)', hidden: true),
          FilledButton(onPressed: next, child: Text(['Envoyer le code', 'Vérifier le code', 'Changer le mot de passe'][step])),
        ],
      );
}
