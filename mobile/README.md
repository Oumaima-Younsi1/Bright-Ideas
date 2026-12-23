# Bright Ideas – application mobile (Flutter)

Fonctions : mode visiteur, inscription, connexion, mot de passe oublié, fil d’idées (recherche,
catégories, tri), publier / modifier / supprimer, j’aime, favoris, commentaires et réponses, amis, profil.
Sans tableau de bord, notifications ni administrateur.

## Lancer
1. Démarrer MongoDB puis le backend Spring Boot existant (port 8080).
2. Dans ce dossier : `flutter pub get` puis `flutter run`.

L’adresse `10.0.2.2` (dans `lib/api.dart`) vise l’ordinateur depuis l’émulateur Android.
Sur un vrai téléphone, la remplacer par l’adresse IP du PC (même réseau Wi-Fi).
