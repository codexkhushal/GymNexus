package org.gymnexus.management.controller;

import org.gymnexus.management.model.Member;
import org.gymnexus.management.model.MembershipType;
import org.gymnexus.management.model.Payment;
import org.gymnexus.management.repository.MemberRepository;
import org.gymnexus.management.repository.MembershipTypeRepository;
import org.gymnexus.management.repository.PaymentRepository;
import org.gymnexus.management.service.EmailService;
import org.gymnexus.management.service.MemberService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/members")
@CrossOrigin(origins = "http://localhost:3000")
public class MemberController {

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private MembershipTypeRepository membershipTypeRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private EmailService emailService;

    @Autowired
    private MemberService memberService;

    @GetMapping
    public ResponseEntity<List<Member>> getAllMembers() {
        return ResponseEntity.ok(memberRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<Member> createMember(@RequestBody Member member) {
        return ResponseEntity.ok(memberService.saveMember(member));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> archiveMember(@PathVariable Long id) {
        try {
            memberService.deleteMember(id);
            return ResponseEntity.ok("Member archived.");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to archive member: " + e.getMessage());
        }
    }

    @DeleteMapping("/{id}/permanent")
    public ResponseEntity<?> permanentlyDeleteMember(@PathVariable Long id) {
        try {
            Optional<Member> memberOpt = memberRepository.findById(id);
            if (memberOpt.isPresent()) {
                Member member = memberOpt.get();
                List<Payment> payments = paymentRepository.findByMember(member);
                paymentRepository.deleteAll(payments);
                memberRepository.delete(member);
                return ResponseEntity.ok("Member permanently deleted.");
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to permanently delete member: " + e.getMessage());
        }
    }

    @PostMapping("/{id}/remind")
    public ResponseEntity<?> sendManualReminder(@PathVariable Long id) {
        Optional<Member> memberOpt = memberRepository.findById(id);
        if (memberOpt.isPresent()) {
            Member member = memberOpt.get();
            if (member.getEmail() == null || member.getEmail().isEmpty()) {
                return ResponseEntity.badRequest().body("Member does not have an email address.");
            }
            if (member.getValidUntil() == null) {
                return ResponseEntity.badRequest().body("Member has no active plan to remind about.");
            }

            long daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), member.getValidUntil());

            if (daysLeft <= 0) {
                emailService.sendExpiredEmail(member.getEmail(), member.getFullName());
                return ResponseEntity.ok("Expiration email sent.");
            } else {
                emailService.sendReminderEmail(member.getEmail(), member.getFullName(), (int) daysLeft, member.getValidUntil().toString());
                return ResponseEntity.ok("Reminder email sent.");
            }
        }
        return ResponseEntity.notFound().build();
    }

    public static class StatusUpdateRequest {
        private Boolean active;
        private String archiveReason;
        private Integer freezeDays;

        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
        public String getArchiveReason() { return archiveReason; }
        public void setArchiveReason(String archiveReason) { this.archiveReason = archiveReason; }
        public Integer getFreezeDays() { return freezeDays; }
        public void setFreezeDays(Integer freezeDays) { this.freezeDays = freezeDays; }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable Long id, @RequestBody StatusUpdateRequest request) {
        Optional<Member> memberOptional = memberRepository.findById(id);

        if (memberOptional.isPresent()) {
            Member member = memberOptional.get();
            boolean wasFrozen = !member.getActive();

            if (Boolean.FALSE.equals(request.getActive())) {
                MembershipType plan = member.getMembershipType();
                int durationDays = plan != null && plan.getDurationDays() != null ? plan.getDurationDays() : 0;
                if (request.getArchiveReason() == null && durationDays < 90) {
                    return ResponseEntity.badRequest().body("Freeze is available only for memberships longer than 3 months.");
                }
            }

            member.setActive(request.getActive());

            if (!request.getActive()) {
                if (request.getArchiveReason() != null) {
                    member.setArchiveReason(request.getArchiveReason());
                } else {
                    member.setFrozenDate(LocalDate.now());
                    member.setRequestedFreezeDays(request.getFreezeDays());
                }
            } else {
                member.setArchiveReason(null);

                if (wasFrozen && member.getFrozenDate() != null && member.getValidUntil() != null) {
                    long actualDaysGone = ChronoUnit.DAYS.between(member.getFrozenDate(), LocalDate.now());
                    long maxDaysAllowed = member.getRequestedFreezeDays() != null ? member.getRequestedFreezeDays() : 15;
                    long daysToAccommodate = Math.min(actualDaysGone, maxDaysAllowed);

                    if (daysToAccommodate > 0) {
                        member.setValidUntil(member.getValidUntil().plusDays(daysToAccommodate));
                    }

                    member.setFrozenDate(null);
                    member.setRequestedFreezeDays(null);
                }
            }

            memberRepository.save(member);
            return ResponseEntity.ok("Member status updated.");
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping("/{id}/assign-plan/{planId}")
    public ResponseEntity<?> assignPlan(
            @PathVariable Long id,
            @PathVariable Long planId,
            @RequestBody(required = false) Map<String, String> requestData) {

        Optional<Member> memberOpt = memberRepository.findById(id);
        Optional<MembershipType> planOpt = membershipTypeRepository.findById(planId);

        if (memberOpt.isPresent() && planOpt.isPresent()) {
            Member member = memberOpt.get();
            MembershipType plan = planOpt.get();
            member.setMembershipType(plan);

            int daysToAdd = (plan.getDurationDays() != null) ? plan.getDurationDays() : 30;
            member.setValidUntil(LocalDate.now().plusDays(daysToAdd));

            Member savedMember = memberRepository.save(member);

            String payMethod = (requestData != null && requestData.containsKey("paymentMethod"))
                    ? requestData.get("paymentMethod")
                    : "Cash";

            Payment payment = new Payment();
            payment.setMember(savedMember);
            payment.setPlan(plan);
            payment.setAmount(plan.getAmount());
            payment.setPaymentDate(LocalDateTime.now());
            payment.setPaymentMethod(payMethod);
            payment.setStatus("Completed");

            paymentRepository.save(payment);

            if (member.getEmail() != null && !member.getEmail().isEmpty()) {
                String regDateStr = member.getRegistrationDate() != null ? member.getRegistrationDate().toString() : LocalDate.now().toString();
                emailService.sendWelcomeEmailWithQR(member.getEmail(), member.getFullName(), member.getMemberCode(), plan.getPlanName(), String.valueOf(plan.getAmount()), regDateStr);
            }
            return ResponseEntity.ok("Plan assigned and payment recorded via " + payMethod + ".");
        }
        return ResponseEntity.badRequest().body("Member or Plan not found.");
    }
}
