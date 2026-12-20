package com.brightideas.bright_ideas.repository;

import com.brightideas.bright_ideas.model.PasswordReset;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PasswordResetRepository extends MongoRepository<PasswordReset, String> {
}
