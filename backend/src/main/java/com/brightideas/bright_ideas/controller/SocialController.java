package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.dto.*;
import com.brightideas.bright_ideas.service.SocialService;
import com.brightideas.bright_ideas.service.UserAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;
import java.util.function.Function;
import com.brightideas.bright_ideas.model.User;

/**
 * API de l'application pour l'utilisateur connecté : profil, idées, likes, sauvegardes, commentaires.
 * Chaque requête doit contenir l'en-tête X-User-Token reçu à la connexion.
 */
@RestController
@RequestMapping("/api/social")
@CrossOrigin(origins = "http://localhost:5173")
public class SocialController {

    private static final String HEADER = "X-User-Token";

    private final SocialService social;
    private final UserAuthService auth;

    public SocialController(SocialService social, UserAuthService auth) {
        this.social = social;
        this.auth = auth;
    }

    /* ---------- profil ---------- */

    @GetMapping("/profiles")
    public ResponseEntity<?> profiles(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, u -> social.profiles());
    }

    @GetMapping("/profile")
    public ResponseEntity<?> profile(@RequestHeader(value = HEADER, required = false) String token,
                                     @RequestParam String email) {
        return run(token, u -> social.profile(email));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, social::me);
    }

    @PutMapping("/me")
    public ResponseEntity<?> updateMe(@RequestHeader(value = HEADER, required = false) String token,
                                      @RequestBody ProfileDto body) {
        return run(token, u -> social.updateMe(u, body));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = HEADER, required = false) String token) {
        auth.deleteSession(token);
        return ResponseEntity.noContent().build();
    }

    /* ---------- idées ---------- */

    @GetMapping("/feed")
    public ResponseEntity<?> feed(@RequestHeader(value = HEADER, required = false) String token) {
        // lecture publique : visible sans compte
        return ResponseEntity.ok(social.feed());
    }

    @PostMapping("/ideas")
    public ResponseEntity<?> create(@RequestHeader(value = HEADER, required = false) String token,
                                    @RequestBody IdeaRequest body) {
        return run(token, u -> social.createIdea(u, body));
    }

    @PutMapping("/ideas/{id}")
    public ResponseEntity<?> update(@RequestHeader(value = HEADER, required = false) String token,
                                    @PathVariable String id, @RequestBody IdeaRequest body) {
        return run(token, u -> social.updateIdea(u, id, body));
    }

    @DeleteMapping("/ideas/{id}")
    public ResponseEntity<?> delete(@RequestHeader(value = HEADER, required = false) String token,
                                    @PathVariable String id) {
        return run(token, u -> {
            social.deleteIdea(u, id);
            return null;
        });
    }

    @PostMapping("/ideas/{id}/like")
    public ResponseEntity<?> like(@RequestHeader(value = HEADER, required = false) String token,
                                  @PathVariable String id) {
        return run(token, u -> social.toggleLike(u, id));
    }

    @PostMapping("/ideas/{id}/save")
    public ResponseEntity<?> save(@RequestHeader(value = HEADER, required = false) String token,
                                  @PathVariable String id) {
        return run(token, u -> social.toggleSave(u, id));
    }

    @PostMapping("/ideas/{id}/comments")
    public ResponseEntity<?> comment(@RequestHeader(value = HEADER, required = false) String token,
                                     @PathVariable String id, @RequestBody CommentRequest body) {
        return run(token, u -> social.addComment(u, id, body));
    }

    /* ---------- utilitaire : authentifie puis exécute ---------- */

    private ResponseEntity<?> run(String token, Function<User, Object> action) {
        try {
            User user = auth.requireUser(token);
            Object result = action.apply(user);
            return result == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(result);
        } catch (UserAuthService.UnauthorizedException e) {
            return ResponseEntity.status(401).body(e.getMessage());
        } catch (SocialService.ForbiddenException e) {
            return ResponseEntity.status(403).body(e.getMessage());
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
