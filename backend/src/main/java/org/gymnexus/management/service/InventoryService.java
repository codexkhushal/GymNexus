package org.gymnexus.management.service;

import org.gymnexus.management.model.Inventory;
import org.gymnexus.management.repository.InventoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class InventoryService {

    @Autowired
    private InventoryRepository repository;

    // 1. Get All Items
    public List<Inventory> getAllItems() {
        return repository.findAll();
    }

    // 2. Add New Item
    public Inventory saveItem(Inventory item) {
        return repository.save(item);
    }

    // 3. Update Item
    public Inventory updateItem(Long id, Inventory itemDetails) {
        Inventory item = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Item not found with id: " + id));

        item.setItemName(itemDetails.getItemName());
        item.setQuantity(itemDetails.getQuantity());
        item.setStatus(itemDetails.getStatus());

        // THE FIX: Tell Spring Boot to actually update the category!
        item.setCategory(itemDetails.getCategory());

        return repository.save(item);
    }

    // 4. Delete Item
    public void deleteItem(Long id) {
        repository.deleteById(id);
    }
}