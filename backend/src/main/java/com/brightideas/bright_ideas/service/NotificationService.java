package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.dto.NotificationView;
import com.brightideas.bright_ideas.model.Idea;
import com.brightideas.bright_ideas.model.Notification;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.NotificationRepository;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.NoSuchElementException;

/**
 * Notifications : créées automatiquement quand quelqu'un aime, met en favori
 * ou commente l'idée d'un autre utilisateur. Tout est stocké dans MongoDB.
 */
@Service
public class NotificationService {

    public static final String LIKE = "like";
    public static final String SAVE = "save";
    public static final String COMMENT = "comment";

    private static final int MAX_LISTED = 300;
    private static final int MAX_TEXT = 120;

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notifications;
    private final UserRepository users;

    public NotificationService(NotificationRepository notifications, UserRepository users) {
        this.notifications = notifications;
        this.users = users;
    }

    /* ===================== création / suppression automatiques ===================== */

    /**
     * Prévient l'auteur de l'idée. Ne fait rien si c'est lui-même qui agit, et
     * n'envoie qu'une notification par personne pour un like ou un favori.
     * Une erreur ici ne doit jamais empêcher le like / le commentaire.
     */
    public void notify(User from, Idea idea, String type, String text) {
        try {
            String toKey = recipientKey(idea);
            String fromKey = key(from);
            if (toKey == null || toKey.equals(fromKey)) {
                return;
            }
            if (!COMMENT.equals(type)
                    && notifications.existsByToKeyAndFromKeyAndTypeAndIdeaId(toKey, fromKey, type, idea.getId())) {
                return;
            }
            Notification n = new Notification();
            n.setToKey(toKey);
            n.setFromKey(fromKey);
            n.setFromName(displayName(from));
            n.setType(type);
            n.setIdeaId(idea.getId());
            n.setIdeaTitle(idea.getTitle());
            n.setText(shorten(text));
            n.setCreatedAt(Instant.now());
            n.setRead(false);
            notifications.save(n);
        } catch (RuntimeException e) {
            log.warn("Notification non enregistrée : {}", e.getMessage());
        }
    }

    /** Notification adressée à une personne précise (invitation, réponse à un commentaire). */
    public void notifyUser(User from, String toKey, String type, String ideaId, String ideaTitle, String text) {
        if (toKey == null || toKey.equals(key(from))) return;
        Notification n = new Notification();
        n.setToKey(toKey);
        n.setFromKey(key(from));
        n.setFromName(displayName(from));
        n.setType(type);
        n.setIdeaId(ideaId);
        n.setIdeaTitle(ideaTitle);
        n.setText(shorten(text));
        notifications.save(n);
    }

    public void removeBetween(String toKey, String fromKey, String type) {
        notifications.deleteAll(notifications.findByToKey(toKey).stream()
                .filter(n -> type.equals(n.getType()) && fromKey.equals(n.getFromKey()))
                .toList());
    }

    /** Retire la notification créée par un like / favori quand la personne annule (unlike / unsave). */
    public void remove(User from, Idea idea, String type) {
        try {
            String toKey = recipientKey(idea);
            if (toKey == null) {
                return;
            }
            notifications.deleteAll(notifications.findByToKeyAndFromKeyAndTypeAndIdeaId(
                    toKey, key(from), type, idea.getId()));
        } catch (RuntimeException e) {
            log.warn("Notification non retirée : {}", e.getMessage());
        }
    }

    /** Supprime toutes les notifications liées à une idée (idée supprimée). */
    public void removeForIdea(String ideaId) {
        notifications.deleteAll(notifications.findByIdeaId(ideaId));
    }

    /** Supprime les notifications reçues et envoyées par un utilisateur (compte supprimé). */
    public void removeForUser(String email) {
        if (email == null) {
            return;
        }
        String key = email.trim().toLowerCase();
        notifications.deleteAll(notifications.findByToKey(key));
        notifications.deleteAll(notifications.findByFromKey(key));
    }

    /* ===================== lecture et actions de l'utilisateur connecté ===================== */

    public List<NotificationView> list(User me) {
        return notifications.findByToKeyOrderByCreatedAtDesc(key(me)).stream()
                .limit(MAX_LISTED)
                .map(this::toView)
                .toList();
    }

    public long unreadCount(User me) {
        return notifications.countByToKeyAndReadFalse(key(me));
    }

    public NotificationView markRead(User me, String id) {
        Notification n = mine(me, id);
        if (!n.isRead()) {
            n.setRead(true);
            n = notifications.save(n);
        }
        return toView(n);
    }

    public void markAllRead(User me) {
        List<Notification> unread = notifications.findByToKeyAndReadFalse(key(me));
        unread.forEach(n -> n.setRead(true));
        notifications.saveAll(unread);
    }

    public void delete(User me, String id) {
        notifications.delete(mine(me, id));
    }

    public void clear(User me) {
        notifications.deleteAll(notifications.findByToKey(key(me)));
    }

    /* ===================== utilitaires ===================== */

    /** Une notification n'est visible / modifiable que par son destinataire. */
    private Notification mine(User me, String id) {
        Notification n = notifications.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Notification introuvable."));
        if (!key(me).equals(n.getToKey())) {
            throw new NoSuchElementException("Notification introuvable.");
        }
        return n;
    }

    /** Email (minuscules) de l'auteur de l'idée ; retrouvé via authorId pour les anciennes idées. */
    private String recipientKey(Idea idea) {
        if (idea.getAuthorKey() != null && !idea.getAuthorKey().isBlank()) {
            return idea.getAuthorKey().trim().toLowerCase();
        }
        if (idea.getAuthorId() != null) {
            return users.findById(idea.getAuthorId()).map(this::key).orElse(null);
        }
        return null;
    }

    private String shorten(String text) {
        if (text == null) {
            return "";
        }
        String t = text.trim().replaceAll("\\s+", " ");
        return t.length() <= MAX_TEXT ? t : t.substring(0, MAX_TEXT - 1) + "…";
    }

    private String key(User u) {
        return u.getEmail().trim().toLowerCase();
    }

    private String displayName(User u) {
        return u.getName() != null && !u.getName().isBlank() ? u.getName() : u.getAlias();
    }

    private NotificationView toView(Notification n) {
        return new NotificationView(n.getId(), n.getFromKey(), n.getFromName(), n.getType(),
                n.getIdeaId(), n.getIdeaTitle(), n.getText(), n.getCreatedAt(), n.isRead());
    }
}
