package com.brightideas.bright_ideas.dto;

import java.time.Instant;

public record AdminIdeaDto(
        String id,
        String title,
        String category,
        String description,
        String authorId,
        String authorName,
        Instant createdAt,
        int likes,
        long commentsCount
) {
}
