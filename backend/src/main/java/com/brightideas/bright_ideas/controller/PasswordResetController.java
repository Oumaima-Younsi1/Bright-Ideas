package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.dto.LoginRequest;
import com.brightideas.bright_ideas.dto.ResetPasswordRequest;
import com.brightideas.bright_ideas.service.PasswordResetService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;

/** Routes appelées par la page « Mot de passe oublié ». */
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class PasswordResetController {

    private final PasswordResetService service;

    public PasswordResetController(PasswordResetService service) {
        this.service = service;
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgot(@RequestBody LoginRequest body) {
        return run(() -> service.sendCode(body.getEmail()), "Code envoyé.");
    }

    @PostMapping("/verify-code")
    public ResponseEntity<?> verify(@RequestBody ResetPasswordRequest body) {
        return run(() -> service.verify(body.email(), body.code()), "Code valide.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> reset(@RequestBody ResetPasswordRequest body) {
        return run(() -> service.reset(body.email(), body.code(), body.newPassword()),
                "Mot de passe modifié.");
    }

    private ResponseEntity<?> run(Runnable action, String okMessage) {
        try {
            action.run();
            return ResponseEntity.ok(okMessage);
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
