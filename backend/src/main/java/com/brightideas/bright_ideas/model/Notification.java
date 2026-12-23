package com.brightideas.bright_ideas.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Notification envoyée à l'auteur d'une idée quand quelqu'un l'aime (like),
 * la met en favori (save) ou la commente (comment).
 */
@Document(collection = "notifications")
public class Notification {

    @Id
    private String id;

    /** Destinataire (email en minuscules = auteur de l'idée). */
    private String toKey;
    /** Personne qui a fait l'action (email en minuscules). */
    private String fromKey;
    private String fromName;

    /** like | comment | save */
    private String type;

    private String ideaId;
    private String ideaTitle;
    /** Extrait du commentaire (type "comment" uniquement). */
    private String text;

    private Instant createdAt = Instant.now();
    private boolean read = false;

    public Notification() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getToKey() { return toKey; }
    public void setToKey(String toKey) { this.toKey = toKey; }

    public String getFromKey() { return fromKey; }
    public void setFromKey(String fromKey) { this.fromKey = fromKey; }

    public String getFromName() { return fromName; }
    public void setFromName(String fromName) { this.fromName = fromName; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getIdeaId() { return ideaId; }
    public void setIdeaId(String ideaId) { this.ideaId = ideaId; }

    public String getIdeaTitle() { return ideaTitle; }
    public void setIdeaTitle(String ideaTitle) { this.ideaTitle = ideaTitle; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public boolean isRead() { return read; }
    public void setRead(boolean read) { this.read = read; }
}
