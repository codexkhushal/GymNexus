package org.gymnexus.management.controller;

import org.gymnexus.management.model.Attendance;
import org.gymnexus.management.model.Member;
import org.gymnexus.management.repository.AttendanceRepository;
import org.gymnexus.management.repository.MemberRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/attendance")
@CrossOrigin(origins = "http://localhost:3000")
public class AttendanceController {

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Transactional
    @GetMapping
    public ResponseEntity<List<Attendance>> getAllAttendanceLogs() {
        return ResponseEntity.ok(attendanceRepository.findAllByOrderByDateDescCheckInTimeDesc());
    }

    @Transactional
    @PostMapping("/check-in")
    public ResponseEntity<?> checkIn(@RequestBody Map<String, String> request) {
        String code = request.get("memberCode");
        Optional<Member> memberOpt = memberRepository.findByMemberCode(code);

        if (memberOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Invalid QR Code. Member not found."));
        }

        Member member = memberOpt.get();

        if (!member.getActive() && member.getArchiveReason() != null) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Access Denied. Account Archived: " + member.getArchiveReason()));
        }

        if (member.getValidUntil() != null && member.getValidUntil().isBefore(LocalDate.now())) {
            return ResponseEntity.status(HttpStatus.PAYMENT_REQUIRED).body(Map.of("message", "Membership Expired on " + member.getValidUntil()));
        }

        if (attendanceRepository.existsByMemberAndDate(member, LocalDate.now())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", member.getFullName() + " has already checked in today."));
        }

        boolean wasFrozen = !member.getActive();
        long daysAccommodated = 0;

        if (wasFrozen) {
            member.setActive(true);

            if (member.getFrozenDate() != null && member.getValidUntil() != null) {
                long actualDaysGone = ChronoUnit.DAYS.between(member.getFrozenDate(), LocalDate.now());
                long maxDaysAllowed = member.getRequestedFreezeDays() != null ? member.getRequestedFreezeDays() : 15;

                daysAccommodated = Math.min(actualDaysGone, maxDaysAllowed);

                if (daysAccommodated > 0) {
                    member.setValidUntil(member.getValidUntil().plusDays(daysAccommodated));
                }

                // Reset trackers
                member.setFrozenDate(null);
                member.setRequestedFreezeDays(null);
            }
            memberRepository.save(member);
        }

        Attendance log = new Attendance(member);
        attendanceRepository.save(log);

        String successMessage = "Success! " + member.getFullName() + " checked in.";
        if (daysAccommodated > 0) {
            successMessage += " (Extended by " + daysAccommodated + " days!)";
        }

        return ResponseEntity.ok(Map.of(
                "member", member,
                "autoUnfrozen", wasFrozen,
                "message", successMessage
        ));
    }
}