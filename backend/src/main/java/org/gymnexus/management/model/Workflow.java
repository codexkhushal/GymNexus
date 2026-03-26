package org.gymnexus.management.model;

import jakarta.persistence.*;

@Entity
@Table(name = "workflows")
public class Workflow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;           // e.g., "Overdue Payment Reminder"
    private String description;    // e.g., "Sends a WhatsApp when 2 days late"

    private String triggerEvent;   // e.g., "PAYMENT_OVERDUE", "MEMBERSHIP_EXPIRING"
    private Integer triggerDays;   // e.g., 2 (days before or after)

    private String channel;        // "WHATSAPP" or "EMAIL"

    @Column(columnDefinition = "TEXT")
    private String messageTemplate; // e.g., "Hi {Member_Name}, your bill is due..."

    private boolean isActive = true; // The green toggle switch

    // Constructors, Getters, and Setters
    public Workflow() {}
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getTriggerEvent() { return triggerEvent; }
    public void setTriggerEvent(String triggerEvent) { this.triggerEvent = triggerEvent; }
    public Integer getTriggerDays() { return triggerDays; }
    public void setTriggerDays(Integer triggerDays) { this.triggerDays = triggerDays; }
    public String getChannel() { return channel; }
    public void setChannel(String channel) { this.channel = channel; }
    public String getMessageTemplate() { return messageTemplate; }
    public void setMessageTemplate(String messageTemplate) { this.messageTemplate = messageTemplate; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
}