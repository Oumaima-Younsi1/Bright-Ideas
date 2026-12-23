package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.dto.*;
import com.brightideas.bright_ideas.model.Comment;
import com.brightideas.bright_ideas.model.Idea;
import com.brightideas.bright_ideas.model.Report;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.CommentRepository;
import com.brightideas.bright_ideas.repository.IdeaRepository;
import com.brightideas.bright_ideas.repository.ReportRepository;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.bson.types.ObjectId;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;


@Service
public class AdminService {

    public static final String PENDING = "EN_ATTENTE";
    public static final String TREATED = "TRAITE";

    private final UserRepository users;
    private final IdeaRepository ideas;
    private final CommentRepository comments;
    private final ReportRepository reports;
    private final UserAuthService userAuth;
    private final NotificationService notifications;

    public AdminService(UserRepository users, IdeaRepository ideas,
                        CommentRepository comments, ReportRepository reports,
                        UserAuthService userAuth, NotificationService notifications) {
        this.users = users;
        this.ideas = ideas;
        this.comments = comments;
        this.reports = reports;
        this.userAuth = userAuth;
        this.notifications = notifications;
    }


    public List<AdminUserDto> listUsers() {
        Map<String, Long> ideasByAuthor = ideas.findAll().stream()
                .filter(i -> i.getAuthorId() != null)
                .collect(Collectors.groupingBy(Idea::getAuthorId, Collectors.counting()));
        Map<String, Long> commentsByAuthor = comments.findAll().stream()
                .filter(c -> c.getAuthorId() != null)
                .collect(Collectors.groupingBy(Comment::getAuthorId, Collectors.counting()));

        return users.findAll().stream()
                .map(u -> new AdminUserDto(
                        u.getId(), u.getName(), u.getAlias(), u.getEmail(), u.isBlocked(),
                        creationDate(u.getId()),
                        ideasByAuthor.getOrDefault(u.getId(), 0L),
                        commentsByAuthor.getOrDefault(u.getId(), 0L)))
                .sorted(Comparator.comparing(AdminUserDto::createdAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    // Bloquer / Débloquer un utilisateur
    public AdminUserDto setBlocked(String id, boolean blocked) {
        User user = users.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Utilisateur introuvable."));
        user.setBlocked(blocked);
        users.save(user);
        return new AdminUserDto(user.getId(), user.getName(), user.getAlias(), user.getEmail(),
                user.isBlocked(), creationDate(user.getId()),
                ideas.findByAuthorIdOrderByCreatedAtDesc(id).size(),
                comments.findByAuthorId(id).size());
    }

    // Supprimer un utilisateur (et ses idées / commentaires)
    public void deleteUser(String id) {
        if (!users.existsById(id)) {
            throw new NoSuchElementException("Utilisateur introuvable.");
        }
        for (Idea idea : ideas.findByAuthorIdOrderByCreatedAtDesc(id)) {
            deleteIdea(idea.getId());
        }
        for (Comment c : comments.findByAuthorId(id)) {
            deleteComment(c.getId());
        }
        users.findById(id).ifPresent(u -> {
            userAuth.deleteSessions(u.getEmail());
            notifications.removeForUser(u.getEmail());
        });
        users.deleteById(id);
    }



    // Consulter les idées
    public List<AdminIdeaDto> listIdeas() {
        Map<String, Long> commentsByIdea = comments.findAll().stream()
                .filter(c -> c.getIdeaId() != null)
                .collect(Collectors.groupingBy(Comment::getIdeaId, Collectors.counting()));

        return ideas.findAllByOrderByCreatedAtDesc().stream()
                .map(i -> new AdminIdeaDto(
                        i.getId(), i.getTitle(), i.getCategory(), i.getDescription(),
                        i.getAuthorId(), i.getAuthorName(), i.getCreatedAt(),
                        i.getLikedBy() == null ? 0 : i.getLikedBy().size(),
                        commentsByIdea.getOrDefault(i.getId(), 0L)))
                .toList();
    }

    // Supprimer une idée (et ses commentaires)
    public void deleteIdea(String id) {
        if (!ideas.existsById(id)) {
            throw new NoSuchElementException("Idée introuvable.");
        }
        for (Comment c : comments.findByIdeaId(id)) {
            closeReports("COMMENT", c.getId(), "Commentaire supprimé avec l'idée");
            comments.deleteById(c.getId());
        }
        closeReports("IDEA", id, "Idée supprimée par l'administrateur");
        notifications.removeForIdea(id);
        ideas.deleteById(id);
    }


    // Consulter les commentaires
    public List<AdminCommentDto> listComments() {
        Map<String, String> titles = ideas.findAll().stream()
                .collect(Collectors.toMap(Idea::getId,
                        i -> i.getTitle() == null ? "" : i.getTitle(), (a, b) -> a));

        return comments.findAllByOrderByCreatedAtDesc().stream()
                .map(c -> new AdminCommentDto(
                        c.getId(), c.getIdeaId(), titles.getOrDefault(c.getIdeaId(), "(idée supprimée)"),
                        c.getAuthorId(), c.getAuthorName(), c.getText(), c.getCreatedAt()))
                .toList();
    }

    // Supprimer un commentaire
    public void deleteComment(String id) {
        if (!comments.existsById(id)) {
            throw new NoSuchElementException("Commentaire introuvable.");
        }
        closeReports("COMMENT", id, "Commentaire supprimé par l'administrateur");
        comments.deleteById(id);
    }



    public List<Report> listReports() {
        return reports.findAllByOrderByCreatedAtDesc();
    }

    public Report treatReport(String id, TreatReportRequest req) {
        Report report = reports.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Signalement introuvable."));

        String action = req == null || req.action() == null ? "" : req.action().trim().toUpperCase();
        String note = req == null || req.note() == null ? "" : req.note().trim();

        if (action.equals("SUPPRIMER")) {
            if ("IDEA".equals(report.getTargetType()) && ideas.existsById(report.getTargetId())) {
                deleteIdea(report.getTargetId());
            } else if ("COMMENT".equals(report.getTargetType()) && comments.existsById(report.getTargetId())) {
                deleteComment(report.getTargetId());
            }
            report = reports.findById(id).orElse(report);
            report.setDecision("Contenu supprimé" + (note.isEmpty() ? "" : " — " + note));
        } else if (action.equals("IGNORER")) {
            report.setDecision("Signalement rejeté" + (note.isEmpty() ? "" : " — " + note));
        } else {
            throw new IllegalArgumentException("Action invalide (SUPPRIMER ou IGNORER).");
        }

        report.setStatus(TREATED);
        report.setTreatedAt(Instant.now());
        return reports.save(report);
    }



    public Map<String, Object> stats() {
        Map<String, Object> s = new LinkedHashMap<>();
        List<User> all = users.findAll();
        s.put("users", all.size());
        s.put("blockedUsers", all.stream().filter(User::isBlocked).count());
        s.put("ideas", ideas.count());
        s.put("comments", comments.count());
        s.put("pendingReports", reports.findAll().stream()
                .filter(r -> PENDING.equals(r.getStatus())).count());
        return s;
    }



    private void closeReports(String type, String targetId, String decision) {
        for (Report r : reports.findByTargetTypeAndTargetIdAndStatus(type, targetId, PENDING)) {
            r.setStatus(TREATED);
            r.setDecision(decision);
            r.setTreatedAt(Instant.now());
            reports.save(r);
        }
    }

    // La date de création est contenue dans l'id MongoDB (ObjectId)
    private Instant creationDate(String id) {
        try {
            return new ObjectId(id).getDate().toInstant();
        } catch (Exception e) {
            return null;
        }
    }
}
