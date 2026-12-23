package com.brightideas.bright_ideas.dto;

import java.time.Instant;

/** Notification telle qu'elle est envoyée au frontend. */
public record NotificationView(
        String id,
        String fromKey,
        String fromName,
        String type,
        String ideaId,
        String ideaTitle,
        String text,
        Instant createdAt,
        boolean read
) {
}
