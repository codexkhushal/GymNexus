package org.gymnexus.management.controller;

import org.gymnexus.management.model.GymClass;
import org.gymnexus.management.service.GymClassService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/classes")
public class GymClassController {

    @Autowired
    private GymClassService gymClassService;

    @PostMapping("/trainer/{trainerId}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public ResponseEntity<GymClass> createClass(@PathVariable Long trainerId, @RequestBody GymClass gymClass) {
        return ResponseEntity.ok(gymClassService.createClass(trainerId, gymClass));
    }

    @GetMapping
    public ResponseEntity<List<GymClass>> getAllClasses() {
        return ResponseEntity.ok(gymClassService.getAllClasses());
    }

    @PostMapping("/{classId}/book/{memberId}")
    public ResponseEntity<GymClass> bookClass(@PathVariable Long classId, @PathVariable Long memberId) {
        return ResponseEntity.ok(gymClassService.bookClass(classId, memberId));
    }
}
