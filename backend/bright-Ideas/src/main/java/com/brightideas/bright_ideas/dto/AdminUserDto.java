package com.brightideas.bright_ideas.dto;

import java.time.Instant;

/** Utilisateur vu par l'admin (sans le mot de passe). */
public record AdminUserDto(
        String id,
        String name,
        String alias,
        String email,
        boolean blocked,
        Instant createdAt,
        long ideasCount,
        long commentsCount
) {
}
