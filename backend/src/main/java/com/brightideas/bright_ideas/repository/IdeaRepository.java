package com.brightideas.bright_ideas.repository;
import com.brightideas.bright_ideas.model.Idea;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
public interface IdeaRepository extends MongoRepository<Idea,String> {
 List<Idea> findAllByOrderByCreatedAtDesc();
 List<Idea> findByAuthorIdOrderByCreatedAtDesc(String authorId);
}
