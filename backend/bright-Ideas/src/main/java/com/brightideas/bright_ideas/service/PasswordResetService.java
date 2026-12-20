package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.model.PasswordReset;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.PasswordResetRepository;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.NoSuchElementException;

/**
 * Mot de passe oublié : code à 6 chiffres (haché) enregistré dans MongoDB, valable 10 minutes.
 * Aucun serveur d'e-mail n'est configuré : le code est affiché dans la console du backend.
 */
@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final int MAX_ATTEMPTS = 5;

    private final UserRepository users;
    private final PasswordResetRepository resets;
    private final PasswordEncoder encoder;
    private final UserAuthService userAuth;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(UserRepository users, PasswordResetRepository resets,
                                PasswordEncoder encoder, UserAuthService userAuth) {
        this.users = users;
        this.resets = resets;
        this.encoder = encoder;
        this.userAuth = userAuth;
    }

    public void sendCode(String email) {
        String mail = normalize(email);
        if (users.findByEmail(mail).isEmpty()) {
            throw new NoSuchElementException("Aucun compte n'est associé à cette adresse e-mail.");
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        resets.save(new PasswordReset(mail, encoder.encode(code), Instant.now().plus(Duration.ofMinutes(10))));
        log.warn("[CODE DE VÉRIFICATION] {} -> {} (valable 10 minutes)", mail, code);
    }

    public void verify(String email, String code) {
        check(normalize(email), code);
    }

    public void reset(String email, String code, String newPassword) {
        String mail = normalize(email);
        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins 8 caractères.");
        }
        check(mail, code);
        User user = users.findByEmail(mail)
                .orElseThrow(() -> new NoSuchElementException("Compte introuvable."));
        user.setPassword(encoder.encode(newPassword));
        users.save(user);
        resets.deleteById(mail);
        userAuth.deleteSessions(mail); // déconnecte les anciennes sessions
    }

    private void check(String mail, String code) {
        PasswordReset reset = resets.findById(mail)
                .orElseThrow(() -> new IllegalArgumentException("Code de vérification incorrect ou expiré."));

        if (reset.getExpiresAt().isBefore(Instant.now()) || reset.getAttempts() >= MAX_ATTEMPTS) {
            resets.deleteById(mail);
            throw new IllegalArgumentException("Code de vérification incorrect ou expiré.");
        }
        if (code == null || !encoder.matches(code, reset.getCodeHash())) {
            reset.setAttempts(reset.getAttempts() + 1);
            resets.save(reset);
            throw new IllegalArgumentException("Code de vérification incorrect ou expiré.");
        }
    }

    private String normalize(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
