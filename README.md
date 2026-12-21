# Bright Ideas

Application web de partage d'idées : React (Vite) + Spring Boot + MongoDB.

## Structure

```
frontend/src
├── pages/        Login, Register, ForgotPassword, Home (accueil), Profile, Dashboard, Notifications, Admin
├── components/   Header, IdeePost, IdeeForm, PasswordInput, AppData (chargement des données),
│                 ProtectedRoute (pages réservées aux membres), MemberOnly (contenu réservé aux membres)
├── services/     api.js, authService, adminService, ProfileStorage, IdeeStorage, FriendStorage, NotificationStorage
└── assets/       logos et images

backend/bright-Ideas/src/main/java/com/brightideas/bright_ideas
├── controller/   points d'entrée REST (Login, Register, Social, Friend, Notification, Admin, ...)
├── service/      logique métier (SocialService, FriendService, NotificationService, UserAuthService, ...)
├── repository/   accès MongoDB (Spring Data)
├── model/        documents MongoDB (User, Idea, Comment, Report, ...)
├── dto/          objets échangés avec le frontend
└── config/       sécurité, CORS, intercepteur admin
```

## Lancer le projet

1. Backend : définir `MONGODB_URI` (MongoDB Atlas) puis `./mvnw spring-boot:run` dans `backend/bright-Ideas`.
2. Frontend : `npm install` puis `npm run dev` dans `frontend` (http://localhost:5173).

## Mode visiteur

- Le lien « Continuer en tant que visiteur » (page de connexion) ouvre `/acceuil` en lecture seule.
- Un visiteur voit les idées, mais ne peut ni aimer, ni commenter, ni sauvegarder, ni publier.
- `/profile`, `/notifications` et `/dashboard` sont réservés aux membres (`ProtectedRoute`).
- L'accueil est adapté aux téléphones (affichage mobile).

## Données enregistrées dans MongoDB

- `users` : profil, liste d'amis (`friends`), dernière connexion (`lastLoginAt`) et déconnexion (`lastLogoutAt`)
- `ideas`, `comments`, `reports`, `sessions`, `password_resets`, `notifications`

## Liste d'amis (API)

- `GET /api/social/friends` : mes amis
- `GET /api/social/friends/suggestions` : personnes à ajouter
- `POST /api/social/friends?email=...` : ajouter un ami (réciproque)
- `DELETE /api/social/friends?email=...` : retirer un ami

## Notifications (API)

Une notification est créée automatiquement pour l'auteur d'une idée quand une autre personne
**aime** l'idée (`like`), l'ajoute à ses **favoris** (`save`) ou la **commente** (`comment`).
Pas de notification pour ses propres actions ; un seul like / favori par personne et par idée ;
annuler un like / favori retire la notification ; supprimer une idée (ou un utilisateur) supprime
les notifications associées. Le frontend les rafraîchit toutes les 20 secondes.

- `GET /api/social/notifications` : mes notifications (les plus récentes d'abord)
- `GET /api/social/notifications/unread-count` : nombre de non-lues
- `POST /api/social/notifications/{id}/read` : marquer comme lue
- `POST /api/social/notifications/read-all` : tout marquer comme lu
- `DELETE /api/social/notifications/{id}` : supprimer une notification
- `DELETE /api/social/notifications` : tout effacer

Toutes ces requêtes exigent l'en-tête `X-User-Token`.