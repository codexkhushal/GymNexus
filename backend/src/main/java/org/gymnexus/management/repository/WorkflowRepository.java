package org.gymnexus.management.repository;

import org.gymnexus.management.model.Workflow;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WorkflowRepository extends JpaRepository<Workflow, Long> {
    long countByIsActiveTrue(); // Used for the KPI stat
}