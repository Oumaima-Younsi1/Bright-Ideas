package com.brightideas.bright_ideas.repository;

import com.brightideas.bright_ideas.model.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface NotificationRepository extends MongoRepository<Notification, String> {

    List<Notification> findByToKeyOrderByCreatedAtDesc(String toKey);

    long countByToKeyAndReadFalse(String toKey);

    List<Notification> findByToKeyAndReadFalse(String toKey);

    boolean existsByToKeyAndFromKeyAndTypeAndIdeaId(String toKey, String fromKey, String type, String ideaId);

    List<Notification> findByToKeyAndFromKeyAndTypeAndIdeaId(String toKey, String fromKey, String type, String ideaId);

    List<Notification> findByIdeaId(String ideaId);

    List<Notification> findByToKey(String toKey);

    List<Notification> findByFromKey(String fromKey);
}
