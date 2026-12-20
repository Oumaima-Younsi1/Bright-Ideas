package com.brightideas.bright_ideas.repository;

import com.brightideas.bright_ideas.model.UserSession;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UserSessionRepository extends MongoRepository<UserSession, String> {

    List<UserSession> findByEmail(String email);
}
