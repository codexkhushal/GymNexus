package org.gymnexus.management.model;

import jakarta.persistence.*;

@Entity
@Table(name = "gym_plans")
public class MembershipType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "plan_name")
    private String planName;

    @Column(name = "validity_months")
    private Integer validityMonths;

    @Column(name = "duration_days")
    private Integer durationDays;

    @Column(name = "amount")
    private Double amount;

    // --- CONSTRUCTORS ---
    public MembershipType() {
    }

    public MembershipType(String planName, Integer validityMonths, Integer durationDays, Double amount) {
        this.planName = planName;
        this.validityMonths = validityMonths;
        this.durationDays = durationDays;
        this.amount = amount;
    }

    // --- GETTERS & SETTERS ---
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPlanName() {
        return planName;
    }

    public void setPlanName(String planName) {
        this.planName = planName;
    }

    public Integer getValidityMonths() {
        return validityMonths;
    }

    public void setValidityMonths(Integer validityMonths) {
        this.validityMonths = validityMonths;
    }

    public Integer getDurationDays() {
        return durationDays;
    }

    public void setDurationDays(Integer durationDays) {
        this.durationDays = durationDays;
    }

    public Double getAmount() {
        return amount;
    }

    public void setAmount(Double amount) {
        this.amount = amount;
    }
}