package com.brightideas.bright_ideas.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "comments")
public class Comment {

    @Id
    private String id;

    private String ideaId;
    private String authorId;
    private String authorKey;
    private String authorName;
    private String text;
    private Instant createdAt = Instant.now();

    /** Commentaire auquel on répond (null = commentaire principal). */
    private String parentId;

    public String getParentId() { return parentId; }
    public void setParentId(String parentId) { this.parentId = parentId; }

    public Comment() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getIdeaId() { return ideaId; }
    public void setIdeaId(String ideaId) { this.ideaId = ideaId; }

    public String getAuthorId() { return authorId; }
    public void setAuthorId(String authorId) { this.authorId = authorId; }

    public String getAuthorKey() { return authorKey; }
    public void setAuthorKey(String authorKey) { this.authorKey = authorKey; }

    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
