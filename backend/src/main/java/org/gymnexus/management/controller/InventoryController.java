package org.gymnexus.management.controller;

import org.gymnexus.management.model.Inventory;
import org.gymnexus.management.service.InventoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inventory")
@CrossOrigin(origins = "http://localhost:3000") // Allow React connection
public class InventoryController {

    @Autowired
    private InventoryService inventoryService;

    // Get All
    @GetMapping
    public ResponseEntity<List<Inventory>> getAllItems() {
        return ResponseEntity.ok(inventoryService.getAllItems());
    }

    // Add Item
    @PostMapping
    public ResponseEntity<Inventory> createItem(@RequestBody Inventory item) {
        return ResponseEntity.ok(inventoryService.saveItem(item));
    }

    // Update Item
    @PutMapping("/{id}")
    public ResponseEntity<Inventory> updateItem(@PathVariable Long id, @RequestBody Inventory item) {
        return ResponseEntity.ok(inventoryService.updateItem(id, item));
    }

    // Delete Item
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        inventoryService.deleteItem(id);
        return ResponseEntity.noContent().build();
    }
}