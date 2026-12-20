package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.model.Report;
import com.brightideas.bright_ideas.repository.ReportRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

/** Un utilisateur signale une idée ou un commentaire ; l'admin le traite ensuite. */
@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "http://localhost:5173")
public class ReportController {

    private final ReportRepository reports;

    public ReportController(ReportRepository reports) {
        this.reports = reports;
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Report report) {
        String type = report.getTargetType() == null ? "" : report.getTargetType().trim().toUpperCase();
        if (!(type.equals("IDEA") || type.equals("COMMENT"))
                || report.getTargetId() == null || report.getTargetId().isBlank()
                || report.getReason() == null || report.getReason().isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Type (IDEA ou COMMENT), contenu signalé et motif sont obligatoires.");
        }
        report.setId(null);
        report.setTargetType(type);
        report.setStatus("EN_ATTENTE");
        report.setDecision(null);
        report.setTreatedAt(null);
        report.setCreatedAt(Instant.now());
        return ResponseEntity.ok(reports.save(report));
    }
}
