package com.brightideas.bright_ideas.dto;

import java.time.Instant;

public record CommentView(
        String id,
        String authorKey,
        String authorName,
        String text,
        Instant createdAt,
        String parentId
) {
}
