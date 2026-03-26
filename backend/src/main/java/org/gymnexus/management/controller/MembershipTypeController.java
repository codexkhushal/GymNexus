package org.gymnexus.management.controller;

import org.gymnexus.management.model.MembershipType;
import org.gymnexus.management.service.MembershipTypeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/plans")
@CrossOrigin(origins = "http://localhost:3000") // Connects React to Java
public class MembershipTypeController {

    @Autowired
    private MembershipTypeService membershipTypeService;

    // 1. Get All Plans
    @GetMapping
    public ResponseEntity<List<MembershipType>> getAllPlans() {
        return ResponseEntity.ok(membershipTypeService.getAllPlans());
    }

    // 2. Create Plan
    @PostMapping
    public ResponseEntity<MembershipType> createPlan(@RequestBody MembershipType membershipType) {
        return ResponseEntity.ok(membershipTypeService.savePlan(membershipType));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MembershipType> updatePlan(@PathVariable Long id, @RequestBody MembershipType planDetails) {
        MembershipType updatedPlan = membershipTypeService.updatePlan(id, planDetails);
        return ResponseEntity.ok(updatedPlan);
    }

    // 4. Delete Plan
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePlan(@PathVariable Long id) {
        membershipTypeService.deletePlan(id);
        return ResponseEntity.noContent().build();
    }
}