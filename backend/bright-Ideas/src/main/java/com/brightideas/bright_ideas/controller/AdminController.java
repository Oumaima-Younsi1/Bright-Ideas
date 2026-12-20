package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.config.AdminAuthInterceptor;
import com.brightideas.bright_ideas.dto.TreatReportRequest;
import com.brightideas.bright_ideas.service.AdminAuthService;
import com.brightideas.bright_ideas.service.AdminService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;

/**
 * API de l'espace administrateur. Toutes les routes /api/admin/** exigent
 * l'en-tête X-Admin-Token obtenu lors de la connexion de l'admin (voir AdminAuthInterceptor).
 */
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminController {

    private final AdminService admin;
    private final AdminAuthService adminAuth;

    public AdminController(AdminService admin, AdminAuthService adminAuth) {
        this.admin = admin;
        this.adminAuth = adminAuth;
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(AdminAuthInterceptor.HEADER) String token) {
        adminAuth.revoke(token);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<?> stats() {
        return ResponseEntity.ok(admin.stats());
    }

    /* ---------- Gérer les utilisateurs ---------- */

    @GetMapping("/users")
    public ResponseEntity<?> users() {
        return ResponseEntity.ok(admin.listUsers());
    }

    @PutMapping("/users/{id}/block")
    public ResponseEntity<?> block(@PathVariable String id) {
        return run(() -> admin.setBlocked(id, true));
    }

    @PutMapping("/users/{id}/unblock")
    public ResponseEntity<?> unblock(@PathVariable String id) {
        return run(() -> admin.setBlocked(id, false));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable String id) {
        return run(() -> {
            admin.deleteUser(id);
            return null;
        });
    }

    /* ---------- Modérer les idées ---------- */

    @GetMapping("/ideas")
    public ResponseEntity<?> ideas() {
        return ResponseEntity.ok(admin.listIdeas());
    }

    @DeleteMapping("/ideas/{id}")
    public ResponseEntity<?> deleteIdea(@PathVariable String id) {
        return run(() -> {
            admin.deleteIdea(id);
            return null;
        });
    }

    /* ---------- Modérer les commentaires ---------- */

    @GetMapping("/comments")
    public ResponseEntity<?> comments() {
        return ResponseEntity.ok(admin.listComments());
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<?> deleteComment(@PathVariable String id) {
        return run(() -> {
            admin.deleteComment(id);
            return null;
        });
    }

    /* ---------- Traiter un signalement ---------- */

    @GetMapping("/reports")
    public ResponseEntity<?> reports() {
        return ResponseEntity.ok(admin.listReports());
    }

    @PutMapping("/reports/{id}/treat")
    public ResponseEntity<?> treat(@PathVariable String id, @RequestBody TreatReportRequest request) {
        return run(() -> admin.treatReport(id, request));
    }

    /* ---------- utilitaire ---------- */

    private ResponseEntity<?> run(java.util.function.Supplier<Object> action) {
        try {
            Object result = action.get();
            return result == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(result);
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
