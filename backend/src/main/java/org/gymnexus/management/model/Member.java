package org.gymnexus.management.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "gym_members_v2")
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String fullName;
    private String email;
    private String phone;
    private String archiveReason;
    private String gender;

    private LocalDate registrationDate;
    private LocalDate joinDate;

    private LocalDate frozenDate;

    @Column(name = "requested_freeze_days")
    private Integer requestedFreezeDays;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String photoBase64;

    @Column(unique = true)
    private String memberCode;

    private java.time.LocalDate validUntil;

    @Column(name = "is_active")
    private Boolean active = true;

    private Double totalFee;
    private Double paidAmount;
    private String paymentMethod;

    private String assignedCoachName;

    @ManyToOne
    @JoinColumn(name = "plan_id")
    private MembershipType membershipType;

    @ManyToOne
    @JoinColumn(name = "class_id")
    private GymClass assignedClass;

    @OneToOne
    @JoinColumn(name = "user_id")
    private User user;

    public Member() {}

    public Member(String fullName, String email, String phone) {
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.joinDate = LocalDate.now();
        this.registrationDate = LocalDate.now();
        this.active = true;
    }

    // --- GETTERS & SETTERS ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getArchiveReason() { return archiveReason; }
    public void setArchiveReason(String archiveReason) { this.archiveReason = archiveReason; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public LocalDate getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(LocalDate registrationDate) { this.registrationDate = registrationDate; }

    public LocalDate getFrozenDate() { return frozenDate; }
    public void setFrozenDate(LocalDate frozenDate) { this.frozenDate = frozenDate; }

    public Integer getRequestedFreezeDays() { return requestedFreezeDays; }
    public void setRequestedFreezeDays(Integer requestedFreezeDays) { this.requestedFreezeDays = requestedFreezeDays; }

    public String getPhotoBase64() { return photoBase64; }
    public void setPhotoBase64(String photoBase64) { this.photoBase64 = photoBase64; }

    public LocalDate getJoinDate() { return joinDate; }
    public void setJoinDate(LocalDate joinDate) { this.joinDate = joinDate; }

    public Boolean isActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }

    // FINANCIALS
    public Double getTotalFee() { return totalFee; }
    public void setTotalFee(Double totalFee) { this.totalFee = totalFee; }

    public Double getPaidAmount() { return paidAmount; }
    public void setPaidAmount(Double paidAmount) { this.paidAmount = paidAmount; }

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }

    public String getAssignedCoachName() { return assignedCoachName; }
    public void setAssignedCoachName(String assignedCoachName) { this.assignedCoachName = assignedCoachName; }

    public MembershipType getMembershipType() { return membershipType; }
    public void setMembershipType(MembershipType membershipType) { this.membershipType = membershipType; }

    public GymClass getAssignedClass() { return assignedClass; }
    public void setAssignedClass(GymClass assignedClass) { this.assignedClass = assignedClass; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getMemberCode() { return memberCode; }
    public void setMemberCode(String memberCode) { this.memberCode = memberCode; }

    public java.time.LocalDate getValidUntil() { return validUntil; }
    public void setValidUntil(java.time.LocalDate validUntil) { this.validUntil = validUntil; }

    public boolean getActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
