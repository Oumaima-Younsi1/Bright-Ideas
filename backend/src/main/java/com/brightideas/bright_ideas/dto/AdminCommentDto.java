package com.brightideas.bright_ideas.dto;

import java.time.Instant;

public record AdminCommentDto(
        String id,
        String ideaId,
        String ideaTitle,
        String authorId,
        String authorName,
        String text,
        Instant createdAt
) {
}
