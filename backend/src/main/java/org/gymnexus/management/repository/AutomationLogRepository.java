package org.gymnexus.management.repository;

import org.gymnexus.management.model.AutomationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public interface AutomationLogRepository extends JpaRepository<AutomationLog, Long> {
    long countByExecutedAtGreaterThanEqual(LocalDateTime date); // Used for today's KPI
}