package org.gymnexus.management.controller;

import org.gymnexus.management.model.AutomationLog;
import org.gymnexus.management.model.Workflow;
import org.gymnexus.management.repository.AutomationLogRepository;
import org.gymnexus.management.repository.WorkflowRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/automations")
@CrossOrigin(origins = "http://localhost:3000")
public class AutomationController {

    @Autowired
    private WorkflowRepository workflowRepository;

    @Autowired
    private AutomationLogRepository logRepository;

    // --- 1. WORKFLOW RULES ---

    @GetMapping("/workflows")
    public List<Workflow> getAllWorkflows() {
        return workflowRepository.findAll();
    }

    @PostMapping("/workflows")
    public Workflow createWorkflow(@RequestBody Workflow workflow) {
        return workflowRepository.save(workflow);
    }

    @PutMapping("/workflows/{id}")
    public ResponseEntity<Workflow> updateWorkflow(@PathVariable Long id, @RequestBody Workflow workflowDetails) {
        return workflowRepository.findById(id)
                .map(existing -> {
                    existing.setName(workflowDetails.getName());
                    existing.setDescription(workflowDetails.getDescription());
                    existing.setTriggerEvent(workflowDetails.getTriggerEvent());
                    existing.setTriggerDays(workflowDetails.getTriggerDays());
                    existing.setChannel(workflowDetails.getChannel());
                    existing.setMessageTemplate(workflowDetails.getMessageTemplate());
                    existing.setActive(workflowDetails.isActive());
                    return ResponseEntity.ok(workflowRepository.save(existing));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PatchMapping("/workflows/{id}/toggle")
    public ResponseEntity<Workflow> toggleWorkflow(@PathVariable Long id) {
        Workflow workflow = workflowRepository.findById(id).orElseThrow();
        workflow.setActive(!workflow.isActive());
        return ResponseEntity.ok(workflowRepository.save(workflow));
    }

    // --- 2. EXECUTION LOGS ---

    @GetMapping("/logs")
    public List<AutomationLog> getRecentLogs() {
        // In a real app, you'd add pagination or sorting here: .findAll(Sort.by("executedAt").descending())
        return logRepository.findAll();
    }

    // --- 3. LIVE KPIs ---

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getAutomationStats() {
        Map<String, Object> stats = new HashMap<>();

        // Count active rules
        stats.put("activeWorkflows", workflowRepository.countByIsActiveTrue());

        // Count actions triggered since midnight today
        stats.put("actionsToday", logRepository.countByExecutedAtGreaterThanEqual(LocalDate.now().atStartOfDay()));

        List<AutomationLog> logs = logRepository.findAll();
        long delivered = logs.stream()
                .filter(log -> "DELIVERED".equalsIgnoreCase(log.getStatus()))
                .count();
        long attempted = logs.stream()
                .filter(log -> log.getStatus() != null && !"PENDING".equalsIgnoreCase(log.getStatus()))
                .count();
        double deliveryRate = attempted == 0 ? 0.0 : Math.round((delivered * 10000.0) / attempted) / 100.0;
        stats.put("deliveryRate", deliveryRate);

        return ResponseEntity.ok(stats);
    }
}
