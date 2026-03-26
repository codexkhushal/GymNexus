package org.gymnexus.management.service;

import org.gymnexus.management.model.Member;
import org.gymnexus.management.repository.MemberRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class AutomationTask {
    private static final Logger logger = LoggerFactory.getLogger(AutomationTask.class);

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private EmailService emailService;

    @Scheduled(cron = "0 0 8 * * *")
    public void processAutomations() {
        logger.info("Starting daily automation scan");
        LocalDate today = LocalDate.now();

        List<Member> allMembers = memberRepository.findAll();

        for (Member member : allMembers) {
            if (!member.getActive() && member.getFrozenDate() != null) {
                long daysFrozen = ChronoUnit.DAYS.between(member.getFrozenDate(), today);
                int maxFreezeDays = member.getRequestedFreezeDays() != null ? member.getRequestedFreezeDays() : 15;

                if (daysFrozen >= maxFreezeDays) {
                    logger.info("Auto-unfreezing member {}", member.getFullName());
                    member.setActive(true);
                    member.setArchiveReason(null);

                    if (member.getValidUntil() != null) {
                        member.setValidUntil(member.getValidUntil().plusDays(maxFreezeDays));
                    }

                    member.setFrozenDate(null);
                    member.setRequestedFreezeDays(null);
                    memberRepository.save(member);
                }
            }

            if (member.getActive() && member.getValidUntil() != null) {
                long daysUntilExpiry = ChronoUnit.DAYS.between(today, member.getValidUntil());

                if (daysUntilExpiry == 3) {
                    logger.info("Sending 3-day expiry reminder to {}", member.getFullName());
                    emailService.sendReminderEmail(member.getEmail(), member.getFullName(), 3, member.getValidUntil().toString());
                }

                if (daysUntilExpiry == 1) {
                    logger.info("Sending 1-day expiry reminder to {}", member.getFullName());
                    emailService.sendReminderEmail(member.getEmail(), member.getFullName(), 1, member.getValidUntil().toString());
                }

                if (daysUntilExpiry <= 0) {
                    logger.info("Marking membership as expired for {}", member.getFullName());
                    member.setActive(false);
                    member.setArchiveReason("Membership Expired");
                    memberRepository.save(member);

                    emailService.sendExpiredEmail(member.getEmail(), member.getFullName());
                }
            }
        }
        logger.info("Completed daily automation scan");
    }
}
