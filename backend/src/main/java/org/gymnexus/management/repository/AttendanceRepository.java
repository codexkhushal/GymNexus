package org.gymnexus.management.repository;

import org.gymnexus.management.model.Attendance;
import org.gymnexus.management.model.Member;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    // Checks if the member already scanned in today
    boolean existsByMemberAndDate(Member member, LocalDate date);

    List<Attendance> findAllByOrderByDateDescCheckInTimeDesc();
}