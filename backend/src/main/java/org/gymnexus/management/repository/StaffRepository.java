package org.gymnexus.management.repository;

import org.gymnexus.management.model.Staff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StaffRepository extends JpaRepository<Staff, Long> {
    // Spring Boot automatically handles the database queries!
}