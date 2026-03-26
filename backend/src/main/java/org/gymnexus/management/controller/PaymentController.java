package org.gymnexus.management.controller;

import org.gymnexus.management.model.Payment;
import org.gymnexus.management.repository.PaymentRepository;
import org.gymnexus.management.repository.MemberRepository;
import org.gymnexus.management.repository.MembershipTypeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/payments")
@CrossOrigin(origins = "http://localhost:3000")
public class PaymentController {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private MembershipTypeRepository membershipTypeRepository;

    @Transactional(readOnly = true)
    @GetMapping
    public ResponseEntity<List<Payment>> getAllPayments() {
        // Fetch payments, sorted by ID descending (newest on top)
        List<Payment> payments = paymentRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
        return ResponseEntity.ok(payments);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updatePaymentStatus(@PathVariable Long id, @RequestBody Map<String, String> updates) {
        Optional<Payment> paymentOpt = paymentRepository.findById(id);

        if (paymentOpt.isPresent()) {
            Payment payment = paymentOpt.get();

            if (updates.containsKey("status")) {
                payment.setStatus(updates.get("status"));
            }
            if (updates.containsKey("paymentMethod")) {
                payment.setPaymentMethod(updates.get("paymentMethod"));
            }

            paymentRepository.save(payment);
            syncMemberPaidAmount(payment);
            return ResponseEntity.ok(payment);
        }

        return ResponseEntity.notFound().build();
    }

    // Get payments by a specific member (For the side drawer history)
    @GetMapping("/member/{memberId}")
    public ResponseEntity<List<Payment>> getPaymentsByMember(@PathVariable Long memberId) {
        List<Payment> payments = paymentRepository.findByMemberIdOrderByPaymentDateDesc(memberId);
        return ResponseEntity.ok(payments);
    }

    // Create a new manual payment/bill
    @PostMapping
    public ResponseEntity<?> createPayment(@RequestBody Map<String, Object> payload) {
        try {
            Payment payment = new Payment();

            // Actually fetch and set the member so the name shows up in the UI
            if (payload.containsKey("memberId") && payload.get("memberId") != null) {
                Long mId = Long.valueOf(payload.get("memberId").toString());
                memberRepository.findById(mId).ifPresent(payment::setMember);
            }

            if (payload.containsKey("planId") && payload.get("planId") != null && !payload.get("planId").toString().isBlank()) {
                Long planId = Long.valueOf(payload.get("planId").toString());
                membershipTypeRepository.findById(planId).ifPresent(payment::setPlan);
            } else if (payment.getMember() != null) {
                payment.setPlan(payment.getMember().getMembershipType());
            }

            payment.setAmount(Double.valueOf(payload.get("amount").toString()));
            payment.setPaymentMethod(payload.get("paymentMethod").toString());
            payment.setStatus(payload.get("status").toString());

            String dateStr = payload.get("paymentDate").toString();
            payment.setPaymentDate(parseDateTime(dateStr));

            paymentRepository.save(payment);
            syncMemberPaidAmount(payment);
            return ResponseEntity.ok(payment);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Error creating bill: " + e.getMessage());
        }
    }

    private java.time.LocalDateTime parseDateTime(String dateStr) {
        if (dateStr.contains("T")) {
            return java.time.LocalDateTime.parse(dateStr.replace("Z", ""));
        }
        return LocalDate.parse(dateStr).atStartOfDay();
    }

    private void syncMemberPaidAmount(Payment payment) {
        if (payment.getMember() == null) {
            return;
        }
        Double completedAmount = paymentRepository.findByMember(payment.getMember()).stream()
                .filter(memberPayment -> "Completed".equalsIgnoreCase(memberPayment.getStatus()))
                .mapToDouble(memberPayment -> memberPayment.getAmount() != null ? memberPayment.getAmount() : 0.0)
                .sum();
        payment.getMember().setPaidAmount(completedAmount);
        memberRepository.save(payment.getMember());
    }
}
