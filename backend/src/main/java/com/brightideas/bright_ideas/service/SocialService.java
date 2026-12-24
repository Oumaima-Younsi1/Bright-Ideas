package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.dto.*;
import com.brightideas.bright_ideas.model.Comment;
import com.brightideas.bright_ideas.model.Idea;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.CommentRepository;
import com.brightideas.bright_ideas.repository.IdeaRepository;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Idées, likes, sauvegardes, commentaires et profils : tout est stocké dans MongoDB. */
@Service
public class SocialService {

    public static class ForbiddenException extends RuntimeException {
        public ForbiddenException(String message) {
            super(message);
        }
    }

    private final UserRepository users;
    private final IdeaRepository ideas;
    private final CommentRepository comments;
    private final AdminService adminService;
    private final NotificationService notifications;

    public SocialService(UserRepository users, IdeaRepository ideas,
                         CommentRepository comments, AdminService adminService,
                         NotificationService notifications) {
        this.users = users;
        this.ideas = ideas;
        this.comments = comments;
        this.adminService = adminService;
        this.notifications = notifications;
    }

    /* ===================== Profils ===================== */

    public List<ProfileDto> profiles() {
        return users.findAll().stream().map(u -> toProfile(u, false)).toList();
    }

    /** Profil complet (avec la couverture) d'un seul utilisateur. */
    public ProfileDto profile(String email) {
        return users.findAll().stream()
                .filter(u -> u.getEmail() != null && u.getEmail().equalsIgnoreCase(email.trim()))
                .findFirst()
                .map(u -> toProfile(u, true))
                .orElseThrow(() -> new NoSuchElementException("Profil introuvable"));
    }

    public ProfileDto me(User user) {
        return toProfile(user, true);
    }

    public ProfileDto updateMe(User user, ProfileDto data) {
        if (data.name() != null && !data.name().isBlank()) user.setName(data.name().trim());
        if (data.alias() != null) user.setAlias(data.alias().trim());
        if (data.role() != null) user.setJobRole(data.role());
        if (data.bio() != null) user.setBio(data.bio());
        if (data.about() != null) user.setAbout(data.about());
        if (data.avatar() != null) user.setAvatar(data.avatar());
        if (data.banner() != null) user.setBanner(data.banner());
        return toProfile(users.save(user), true);
    }

    private ProfileDto toProfile(User u, boolean withBanner) {
        return new ProfileDto(u.getEmail(), u.getName(), u.getAlias(), u.getJobRole(),
                u.getBio(), u.getAbout(), u.getAvatar(), withBanner ? u.getBanner() : null);
    }

    /* ===================== Fil d'idées ===================== */

    public List<IdeaView> feed() {
        Map<String, List<Comment>> byIdea = comments.findAll().stream()
                .filter(c -> c.getIdeaId() != null)
                .sorted(Comparator.comparing(Comment::getCreatedAt,
                        Comparator.nullsFirst(Comparator.naturalOrder())))
                .collect(Collectors.groupingBy(Comment::getIdeaId));

        return ideas.findAllByOrderByCreatedAtDesc().stream()
                .map(i -> toView(i, byIdea.getOrDefault(i.getId(), List.of())))
                .toList();
    }

    public IdeaView createIdea(User user, IdeaRequest req) {
        validate(req);
        Idea idea = new Idea();
        idea.setTitle(req.title().trim());
        idea.setCategory(req.category());
        idea.setDescription(req.description().trim());
        idea.setImage(req.image() == null ? "" : req.image());
        idea.setAuthorId(user.getId());
        idea.setAuthorKey(key(user));
        idea.setAuthorName(displayName(user));
        idea.setCreatedAt(Instant.now());
        return toView(ideas.save(idea), List.of());
    }

    public IdeaView updateIdea(User user, String id, IdeaRequest req) {
        validate(req);
        Idea idea = ownedIdea(user, id);
        idea.setTitle(req.title().trim());
        idea.setCategory(req.category());
        idea.setDescription(req.description().trim());
        idea.setImage(req.image() == null ? "" : req.image());
        idea.setUpdatedAt(Instant.now());
        return toView(ideas.save(idea), comments.findByIdeaIdOrderByCreatedAtAsc(id));
    }

    public void deleteIdea(User user, String id) {
        ownedIdea(user, id);
        adminService.deleteIdea(id); // supprime aussi ses commentaires
    }

    public IdeaView toggleLike(User user, String id) {
        return toggle(user, id, true);
    }

    public IdeaView toggleSave(User user, String id) {
        return toggle(user, id, false);
    }

    private IdeaView toggle(User user, String id, boolean like) {
        Idea idea = ideas.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Idée introuvable."));
        List<String> list = like ? idea.getLikedBy() : idea.getSavedBy();
        if (list == null) list = new ArrayList<>();
        String me = key(user);
        boolean added = !list.remove(me);
        if (added) list.add(me);
        if (like) idea.setLikedBy(list); else idea.setSavedBy(list);
        Idea saved = ideas.save(idea);

        // like / favori ajouté → prévient l'auteur ; annulé → retire la notification
        String type = like ? NotificationService.LIKE : NotificationService.SAVE;
        if (added) {
            notifications.notify(user, saved, type, null);
        } else {
            notifications.remove(user, saved, type);
        }
        return toView(saved, comments.findByIdeaIdOrderByCreatedAtAsc(id));
    }

    public CommentView addComment(User user, String ideaId, CommentRequest req) {
        Idea idea = ideas.findById(ideaId)
                .orElseThrow(() -> new NoSuchElementException("Idée introuvable."));
        if (req == null || req.text() == null || req.text().isBlank()) {
            throw new IllegalArgumentException("Le commentaire est vide.");
        }
        if (req.text().length() > 2000) {
            throw new IllegalArgumentException("Commentaire trop long (2000 caractères maximum).");
        }
        Comment c = new Comment();
        c.setIdeaId(ideaId);
        c.setAuthorId(user.getId());
        c.setAuthorKey(key(user));
        c.setAuthorName(displayName(user));
        c.setText(req.text().trim());
        c.setCreatedAt(Instant.now());
        Comment parent = req.parentId() == null ? null : comments.findById(req.parentId())
                .filter(x -> ideaId.equals(x.getIdeaId()))
                .orElseThrow(() -> new NoSuchElementException("Commentaire introuvable."));
        if (parent != null) c.setParentId(parent.getId());
        Comment saved = comments.save(c);
        if (parent != null) {
            notifications.notifyUser(user, parent.getAuthorKey(), "reply", ideaId, idea.getTitle(), saved.getText());
        }
        // évite deux notifications quand l'auteur de l'idée est aussi l'auteur du commentaire
        if (parent == null || !java.util.Objects.equals(parent.getAuthorKey(), idea.getAuthorKey())) {
            notifications.notify(user, idea, NotificationService.COMMENT, saved.getText());
        }
        return toView(saved);
    }

    /* ===================== utilitaires ===================== */

    private Idea ownedIdea(User user, String id) {
        Idea idea = ideas.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Idée introuvable."));
        boolean mine = key(user).equals(idea.getAuthorKey())
                || (idea.getAuthorKey() == null && user.getId().equals(idea.getAuthorId()));
        if (!mine) {
            throw new ForbiddenException("Vous ne pouvez modifier que vos propres idées.");
        }
        return idea;
    }

    private void validate(IdeaRequest req) {
        if (req == null || req.title() == null || req.title().isBlank()
                || req.description() == null || req.description().isBlank()) {
            throw new IllegalArgumentException("Le titre et la description sont obligatoires.");
        }
        if (req.title().length() > 80) {
            throw new IllegalArgumentException("Le titre est trop long (80 caractères maximum).");
        }
    }

    private String key(User u) {
        return u.getEmail().trim().toLowerCase();
    }

    private String displayName(User u) {
        return u.getName() != null && !u.getName().isBlank() ? u.getName() : u.getAlias();
    }

    private IdeaView toView(Idea i, List<Comment> list) {
        return new IdeaView(i.getId(), i.getAuthorKey(), i.getAuthorName(), i.getTitle(),
                i.getCategory(), i.getDescription(), i.getImage(), i.getCreatedAt(), i.getUpdatedAt(),
                i.getLikedBy() == null ? List.of() : i.getLikedBy(),
                i.getSavedBy() == null ? List.of() : i.getSavedBy(),
                list.stream().map(this::toView).toList());
    }

    private CommentView toView(Comment c) {
        return new CommentView(c.getId(), c.getAuthorKey(), c.getAuthorName(), c.getText(), c.getCreatedAt(), c.getParentId());
    }
}
