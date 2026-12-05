package com.brightideas.bright_ideas.Repository;
import com.brightideas.bright_ideas.Model.Idea;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
public interface IdeaRepository extends MongoRepository<Idea,String> {
 List<Idea> findAllByOrderByCreatedAtDesc();
 List<Idea> findByAuthorIdOrderByCreatedAtDesc(String authorId);
}
