package com.brightideas.bright_ideas.dto;

/** Profil public d'un utilisateur (jamais de mot de passe). role = métier / titre affiché. */
public record ProfileDto(
        String email,
        String name,
        String alias,
        String role,
        String bio,
        String about,
        String avatar,
        String banner
) {
}
