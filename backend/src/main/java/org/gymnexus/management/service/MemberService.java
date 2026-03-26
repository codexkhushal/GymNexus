package org.gymnexus.management.service;

import org.gymnexus.management.model.GymClass;
import org.gymnexus.management.model.Member;
import org.gymnexus.management.model.MembershipType;
import org.gymnexus.management.model.Payment;
import org.gymnexus.management.repository.GymClassRepository;
import org.gymnexus.management.repository.MemberRepository;
import org.gymnexus.management.repository.MembershipTypeRepository;
import org.gymnexus.management.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
public class MemberService {

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private MembershipTypeRepository planRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private GymClassRepository gymClassRepository;

    @Autowired
    private EmailService emailService;

    // 1. Get All Members
    public List<Member> getAllMembers() {
        return memberRepository.findAll();
    }

    // 2. Add New Member (Now includes Expiry Math, Payment Logging & Emails)
    public Member saveMember(Member member) {
        if (member.getRegistrationDate() == null) {
            member.setRegistrationDate(LocalDate.now());
        }
        if (member.getJoinDate() == null) {
            member.setJoinDate(LocalDate.now());
        }
        member.setActive(true);
        if (member.getMemberCode() == null || member.getMemberCode().isBlank()) {
            member.setMemberCode("MEM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        if (member.getPaidAmount() == null) {
            member.setPaidAmount(0.0);
        }

        if (member.getMembershipType() != null && member.getMembershipType().getId() != null) {
            MembershipType plan = planRepository.findById(member.getMembershipType().getId()).orElse(null);
            if (plan != null) {
                member.setMembershipType(plan);
                if (member.getTotalFee() == null || member.getTotalFee() <= 0) {
                    member.setTotalFee(plan.getAmount());
                }
                int duration = plan.getDurationDays() != null ? plan.getDurationDays() : 30;
                member.setValidUntil(LocalDate.now().plusDays(duration));
            }
        }

        Member savedMember = memberRepository.save(member);

        if (savedMember.getPaidAmount() != null && savedMember.getPaidAmount() > 0) {
            Payment payment = new Payment();
            payment.setMember(savedMember);
            payment.setPlan(savedMember.getMembershipType());
            payment.setAmount(savedMember.getPaidAmount());
            payment.setPaymentDate(LocalDateTime.now());
            payment.setPaymentMethod(savedMember.getPaymentMethod() != null ? savedMember.getPaymentMethod() : "Cash");
            payment.setStatus("Completed");
            paymentRepository.save(payment);
        }

        String toEmail = savedMember.getEmail();
        String memberName = savedMember.getFullName();
        String qrCodeData = savedMember.getMemberCode();

        String planName = (savedMember.getMembershipType() != null && savedMember.getMembershipType().getPlanName() != null)
                ? savedMember.getMembershipType().getPlanName()
                : "Standard Access";

        String amountPaid = savedMember.getPaidAmount() != null ? String.valueOf(savedMember.getPaidAmount()) : "0";
        String regDate = LocalDate.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy"));

        if (toEmail != null && !toEmail.isEmpty()) {
            emailService.sendWelcomeEmailWithQR(toEmail, memberName, qrCodeData, planName, amountPaid, regDate);
        }

        return savedMember;
    }

    // 3. Update Member Details
    public Member updateMember(Long id, Member memberDetails) {
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        member.setFullName(memberDetails.getFullName());
        member.setEmail(memberDetails.getEmail());
        member.setPhone(memberDetails.getPhone());
        member.setAssignedCoachName(memberDetails.getAssignedCoachName());
        if (memberDetails.getPhotoBase64() != null) {
            member.setPhotoBase64(memberDetails.getPhotoBase64());
        }

        return memberRepository.save(member);
    }

    // 4. ARCHIVE MEMBER (Soft Delete - Preserves all payment data!)
    @Transactional
    public void deleteMember(Long id) {
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        // Instead of wiping them from the database, we mark them inactive.
        member.setActive(false);
        member.setArchiveReason("Archived by Admin");

        memberRepository.save(member);
    }

    // 5. Freeze/Unfreeze Membership
    public Member toggleFreeze(Long id) {
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        boolean currentStatus = member.isActive() != null ? member.isActive() : false;
        member.setActive(!currentStatus);

        return memberRepository.save(member);
    }

    // 6. Assign Plan
    public Member assignPlan(Long memberId, Long planId) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        MembershipType plan = planRepository.findById(planId)
                .orElseThrow(() -> new RuntimeException("Plan not found"));

        member.setMembershipType(plan);
        member.setActive(true);
        member.setJoinDate(LocalDate.now());

        // Recalculate expiry
        int duration = plan.getDurationDays() != null ? plan.getDurationDays() : 30;
        member.setValidUntil(LocalDate.now().plusDays(duration));

        Member savedMember = memberRepository.save(member);

        Payment payment = new Payment();
        payment.setMember(savedMember);
        payment.setPlan(plan);
        payment.setAmount(plan.getAmount());
        payment.setPaymentDate(LocalDateTime.now());
        payment.setPaymentMethod("Online");
        payment.setStatus("Completed");

        paymentRepository.save(payment);

        return savedMember;
    }
}
