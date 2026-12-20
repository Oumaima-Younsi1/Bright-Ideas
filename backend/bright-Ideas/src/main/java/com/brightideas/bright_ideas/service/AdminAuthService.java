package com.brightideas.bright_ideas.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AdminAuthService {

    private final String adminEmail;
    private final String adminPassword;
    private final Set<String> tokens = ConcurrentHashMap.newKeySet();

    public AdminAuthService(@Value("${admin.email}") String adminEmail,
                            @Value("${admin.password}") String adminPassword) {
        this.adminEmail = adminEmail.trim().toLowerCase();
        this.adminPassword = adminPassword;
    }

    public String getAdminEmail() {
        return adminEmail;
    }

    public boolean isAdminEmail(String email) {
        return email != null && adminEmail.equals(email.trim().toLowerCase());
    }

    public boolean passwordMatches(String password) {
        if (password == null) {
            return false;
        }
        return MessageDigest.isEqual(
                password.getBytes(StandardCharsets.UTF_8),
                adminPassword.getBytes(StandardCharsets.UTF_8));
    }

    public String createToken() {
        String token = UUID.randomUUID().toString();
        tokens.add(token);
        return token;
    }

    public boolean isValid(String token) {
        return token != null && tokens.contains(token);
    }

    public void revoke(String token) {
        if (token != null) {
            tokens.remove(token);
        }
    }
}
