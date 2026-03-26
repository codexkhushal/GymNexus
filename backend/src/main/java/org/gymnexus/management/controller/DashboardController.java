package org.gymnexus.management.controller;

import org.gymnexus.management.dto.DashboardStats;
import org.gymnexus.management.repository.MemberRepository;
import org.gymnexus.management.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "http://localhost:3000")
public class DashboardController {

    @Autowired
    private MemberRepository memberRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @GetMapping("/stats")
    public DashboardStats getStats() {
        long totalMembers = memberRepository.count();
        long activeMembers = memberRepository.countByActiveTrue();
        Double revenue = paymentRepository.calculateTotalRevenue();

        return new DashboardStats(totalMembers, activeMembers, revenue);
    }
}