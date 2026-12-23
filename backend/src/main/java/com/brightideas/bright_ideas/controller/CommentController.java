package com.brightideas.bright_ideas.controller;

import com.brightideas.bright_ideas.model.Comment;
import com.brightideas.bright_ideas.repository.CommentRepository;
import com.brightideas.bright_ideas.repository.IdeaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

/** Commentaires côté utilisateurs : ce sont ces données que l'admin modère. */
@RestController
@RequestMapping("/api/comments")
@CrossOrigin(origins = "http://localhost:5173")
public class CommentController {

    private final CommentRepository comments;
    private final IdeaRepository ideas;

    public CommentController(CommentRepository comments, IdeaRepository ideas) {
        this.comments = comments;
        this.ideas = ideas;
    }

    @GetMapping
    public List<Comment> byIdea(@RequestParam String ideaId) {
        return comments.findByIdeaIdOrderByCreatedAtAsc(ideaId);
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Comment comment) {
        if (comment.getText() == null || comment.getText().isBlank()
                || comment.getIdeaId() == null || comment.getIdeaId().isBlank()) {
            return ResponseEntity.badRequest().body("Le commentaire et l'idée sont obligatoires.");
        }
        if (!ideas.existsById(comment.getIdeaId())) {
            return ResponseEntity.status(404).body("Idée introuvable.");
        }
        comment.setId(null);
        comment.setText(comment.getText().trim());
        comment.setCreatedAt(Instant.now());
        return ResponseEntity.ok(comments.save(comment));
    }
}
