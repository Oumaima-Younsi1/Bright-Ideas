package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.service.FriendService;
import com.brightideas.bright_ideas.service.UserAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.NoSuchElementException;
import java.util.function.Function;

/** Liste d'amis de l'utilisateur connecté (en-tête X-User-Token obligatoire). */
@RestController
@RequestMapping("/api/social/friends")
@CrossOrigin(origins = "http://localhost:5173")
public class FriendController {

    private static final String HEADER = "X-User-Token";

    private final FriendService friends;
    private final UserAuthService auth;

    public FriendController(FriendService friends, UserAuthService auth) {
        this.friends = friends;
        this.auth = auth;
    }

    @GetMapping
    public ResponseEntity<?> list(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, friends::friends);
    }

    @GetMapping("/suggestions")
    public ResponseEntity<?> suggestions(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, friends::suggestions);
    }

    @PostMapping
    public ResponseEntity<?> add(@RequestHeader(value = HEADER, required = false) String token,
                                 @RequestParam String email) {
        return run(token, u -> friends.add(u, email));
    }

    @GetMapping("/requests")
    public ResponseEntity<?> requests(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, friends::requests);
    }

    @GetMapping("/sent")
    public ResponseEntity<?> sent(@RequestHeader(value = HEADER, required = false) String token) {
        return run(token, friends::sent);
    }

    @PostMapping("/accept")
    public ResponseEntity<?> accept(@RequestHeader(value = HEADER, required = false) String token,
                                    @RequestParam String email) {
        return run(token, u -> friends.accept(u, email));
    }

    @PostMapping("/refuse")
    public ResponseEntity<?> refuse(@RequestHeader(value = HEADER, required = false) String token,
                                    @RequestParam String email) {
        return run(token, u -> friends.refuse(u, email));
    }

    @DeleteMapping
    public ResponseEntity<?> remove(@RequestHeader(value = HEADER, required = false) String token,
                                    @RequestParam String email) {
        return run(token, u -> friends.remove(u, email));
    }

    private ResponseEntity<?> run(String token, Function<User, Object> action) {
        try {
            return ResponseEntity.ok(action.apply(auth.requireUser(token)));
        } catch (UserAuthService.UnauthorizedException e) {
            return ResponseEntity.status(401).body(e.getMessage());
        } catch (NoSuchElementException e) {
            return ResponseEntity.status(404).body(e.getMessage());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
