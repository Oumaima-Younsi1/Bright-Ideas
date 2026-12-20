package com.brightideas.bright_ideas.dto;

import java.time.Instant;
import java.util.List;

/** Une idée avec ses commentaires, telle qu'affichée dans le fil d'actualité. */
public record IdeaView(
        String id,
        String authorKey,
        String authorName,
        String title,
        String category,
        String description,
        String image,
        Instant createdAt,
        Instant updatedAt,
        List<String> likedBy,
        List<String> savedBy,
        List<CommentView> comments
) {
}
