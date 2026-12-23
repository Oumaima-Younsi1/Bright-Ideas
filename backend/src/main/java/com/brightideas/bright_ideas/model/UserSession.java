package com.brightideas.bright_ideas.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** Session de connexion d'un utilisateur (le token est l'id du document). */
@Document(collection = "sessions")
public class UserSession {

    @Id
    private String token;

    private String email;
    private Instant createdAt = Instant.now();

    public UserSession() {
    }

    public UserSession(String token, String email) {
        this.token = token;
        this.email = email;
    }

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
