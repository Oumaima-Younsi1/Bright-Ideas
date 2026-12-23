package com.brightideas.bright_ideas.repository;

import com.brightideas.bright_ideas.model.Report;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ReportRepository extends MongoRepository<Report, String> {

    List<Report> findAllByOrderByCreatedAtDesc();

    List<Report> findByTargetTypeAndTargetIdAndStatus(String targetType, String targetId, String status);
}
