package com.brightideas.bright_ideas.repository;

import com.brightideas.bright_ideas.model.Comment;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CommentRepository extends MongoRepository<Comment, String> {

    List<Comment> findAllByOrderByCreatedAtDesc();

    List<Comment> findByIdeaIdOrderByCreatedAtAsc(String ideaId);

    List<Comment> findByIdeaId(String ideaId);

    List<Comment> findByAuthorId(String authorId);
}
