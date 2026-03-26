package org.gymnexus.management.controller;

import org.gymnexus.management.model.RolePermission;
import org.gymnexus.management.repository.RolePermissionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/permissions")
@CrossOrigin(origins = "http://localhost:3000")
public class RolePermissionController {

    @Autowired
    private RolePermissionRepository repository;

    @GetMapping
    public ResponseEntity<List<RolePermission>> getAllPermissions() {
        return ResponseEntity.ok(repository.findAll());
    }

    @PostMapping
    public ResponseEntity<List<RolePermission>> savePermissions(@RequestBody List<RolePermission> permissions) {
        // Saves the whole matrix at once!
        List<RolePermission> saved = repository.saveAll(permissions);
        return ResponseEntity.ok(saved);
    }
}