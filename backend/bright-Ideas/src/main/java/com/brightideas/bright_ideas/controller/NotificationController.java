package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.service.NotificationService;
import com.brightideas.bright_ideas.service.UserAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.NoSuchElementException;
import java.util.function.Function;

/** Notifications de l'utilisateur connecté (en-tête X-User-Token obligatoire). */
@RestController
@RequestMapping("/api/social/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {

    private static final String HEADER = "X-User-Token";

    private final NotificationService notifications;
    private final UserAuthService auth;

    public NotificationController(NotificationService notifications, UserAuthService auth) {
        this.notifications = notifications;
        this.auth = auth;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, notifications::list);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<?> unreadCount(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, u -> Map.of("count", notifications.unreadCount(u)));
    }

    @PostMapping("/read-all")
    public ResponseEntity<?> readAll(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, u -> {
            notifications.markAllRead(u);
            return null;
        });
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<?> read(@RequestHeader(value = HEADER, required = false) String token,
                                  @PathVariable String id) {
        return run(token, u -> notifications.markRead(u, id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@RequestHeader(value = HEADER, required = false) String token,
                                    @PathVariable String id) {
        return run(token, u -> {
            notifications.delete(u, id);
            return null;
        });
    }

    @DeleteMapping
    public ResponseEntity<?> clear(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, u -> {
            notifications.clear(u);
            return null;
        });
    }

    private ResponseEntity<?> run(String token, Function<User, Object> action) {
        try {
            User user = auth.requireUser(token);
            Object result = action.apply(user);
            return result == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(result);
        } catch (UserAuthService.UnauthorizedException e) {
            return ResponseEntity.status(401).body(e.getMessage());
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
