package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.model.UserSession;
import com.brightideas.bright_ideas.repository.UserRepository;
import com.brightideas.bright_ideas.repository.UserSessionRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** Sessions des utilisateurs, stockées dans MongoDB (elles survivent au redémarrage du serveur). */
@Service
public class UserAuthService {

    private static final Duration LIFETIME = Duration.ofDays(30);

    public static class UnauthorizedException extends RuntimeException {
        public UnauthorizedException(String message) {
            super(message);
        }
    }

    private final UserSessionRepository sessions;
    private final UserRepository users;

    public UserAuthService(UserSessionRepository sessions, UserRepository users) {
        this.sessions = sessions;
        this.users = users;
    }

    public String createSession(String email) {
        String token = UUID.randomUUID().toString();
        sessions.save(new UserSession(token, email.trim().toLowerCase()));
        return token;
    }

    /** Retourne l'utilisateur lié au token, ou lève UnauthorizedException. */
    public User requireUser(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Veuillez vous connecter.");
        }
        UserSession session = sessions.findById(token)
                .orElseThrow(() -> new UnauthorizedException("Session expirée. Veuillez vous reconnecter."));

        if (session.getCreatedAt().plus(LIFETIME).isBefore(Instant.now())) {
            sessions.deleteById(token);
            throw new UnauthorizedException("Session expirée. Veuillez vous reconnecter.");
        }

        User user = users.findByEmail(session.getEmail())
                .orElseThrow(() -> new UnauthorizedException("Compte introuvable."));

        if (user.isBlocked()) {
            throw new UnauthorizedException("Votre compte a été bloqué par l'administrateur.");
        }
        return user;
    }

    public void deleteSession(String token) {
        if (token != null && !token.isBlank()) {
            // enregistre l'heure de déconnexion dans MongoDB avant de supprimer la session
            sessions.findById(token).flatMap(s -> users.findByEmail(s.getEmail())).ifPresent(u -> {
                u.setLastLogoutAt(Instant.now());
                users.save(u);
            });
            sessions.deleteById(token);
        }
    }

    public void deleteSessions(String email) {
        if (email != null) {
            sessions.deleteAll(sessions.findByEmail(email.trim().toLowerCase()));
        }
    }
}
