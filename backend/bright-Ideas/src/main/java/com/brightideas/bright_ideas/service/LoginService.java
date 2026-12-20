package com.brightideas.bright_ideas.service;


import com.brightideas.bright_ideas.dto.LoginRequest;
import com.brightideas.bright_ideas.dto.LoginResponse;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.time.Instant;
import org.springframework.security.crypto.password.PasswordEncoder;

@Service
public class LoginService {

    private final UserRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final AdminAuthService adminAuth;
    private final UserAuthService userAuth;

    public LoginService(UserRepository repository,
                        PasswordEncoder passwordEncoder,
                        AdminAuthService adminAuth,
                        UserAuthService userAuth) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.adminAuth = adminAuth;
        this.userAuth = userAuth;
    }

    public LoginResponse login(LoginRequest request) {

        // Connexion de l'administrateur (email + mot de passe spéciaux)
        if (adminAuth.isAdminEmail(request.getEmail())) {
            if (!adminAuth.passwordMatches(request.getPassword())) {
                throw new RuntimeException("Mot de passe incorrect");
            }
            return new LoginResponse(
                    "admin",
                    "Administrateur",
                    adminAuth.getAdminEmail(),
                    "Connexion réussie",
                    "ADMIN",
                    adminAuth.createToken()
            );
        }

        User user = repository
                .findByEmail(request.getEmail())
                .orElseThrow(() ->
                        new RuntimeException("Email incorrect")
                );

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            throw new RuntimeException("Mot de passe incorrect");
        }

        if (user.isBlocked()) {
            throw new RuntimeException("Votre compte a été bloqué par l'administrateur.");
        }

        user.setLastLoginAt(Instant.now());
        repository.save(user);

        return new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                "Connexion réussie",
                "USER",
                userAuth.createSession(user.getEmail())
        );
    }
}
