package com.brightideas.bright_ideas.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/**
 * Signalement d'une idée ou d'un commentaire par un utilisateur.
 * targetType : "IDEA" ou "COMMENT"
 * status     : "EN_ATTENTE" ou "TRAITE"
 */
@Document(collection = "reports")
public class Report {

    @Id
    private String id;

    private String targetType;
    private String targetId;
    private String targetPreview;
    private String reason;
    private String reporterId;
    private String reporterName;
    private String status = "EN_ATTENTE";
    private String decision;
    private Instant createdAt = Instant.now();
    private Instant treatedAt;

    public Report() {
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTargetType() { return targetType; }
    public void setTargetType(String targetType) { this.targetType = targetType; }

    public String getTargetId() { return targetId; }
    public void setTargetId(String targetId) { this.targetId = targetId; }

    public String getTargetPreview() { return targetPreview; }
    public void setTargetPreview(String targetPreview) { this.targetPreview = targetPreview; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getReporterId() { return reporterId; }
    public void setReporterId(String reporterId) { this.reporterId = reporterId; }

    public String getReporterName() { return reporterName; }
    public void setReporterName(String reporterName) { this.reporterName = reporterName; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }

    public Instant getTreatedAt() { return treatedAt; }
    public void setTreatedAt(Instant treatedAt) { this.treatedAt = treatedAt; }
}
