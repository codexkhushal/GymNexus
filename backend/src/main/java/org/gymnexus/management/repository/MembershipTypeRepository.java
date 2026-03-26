package org.gymnexus.management.repository;

import org.gymnexus.management.model.MembershipType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MembershipTypeRepository extends JpaRepository<MembershipType, Long> {
    // We might want to find a plan by name later (e.g., findByName("Gold"))
    // You can leave this empty for now, JpaRepository gives us generic methods.
}