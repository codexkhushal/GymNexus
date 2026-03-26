package org.gymnexus.management.repository;

import org.gymnexus.management.model.Member;
import org.gymnexus.management.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByMember(Member member);
    List<Payment> findByMemberIdOrderByPaymentDateDesc(Long memberId);

    // Custom SQL query to sum up all the 'amount' column
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p")
    Double calculateTotalRevenue();
}
