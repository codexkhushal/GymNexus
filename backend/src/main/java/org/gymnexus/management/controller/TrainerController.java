package org.gymnexus.management.controller;

import org.gymnexus.management.model.Trainer;
import org.gymnexus.management.repository.TrainerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/trainers")
@CrossOrigin(origins = "http://localhost:3000")
public class TrainerController {

    @Autowired
    private TrainerRepository trainerRepository;

    // 1. Get All Trainers
    @GetMapping
    public List<Trainer> getAllTrainers() {
        return trainerRepository.findAll();
    }

    // 2. Add New Trainer
    @PostMapping
    public Trainer addTrainer(@RequestBody Trainer trainer) {
        return trainerRepository.save(trainer);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Trainer> updateTrainer(@PathVariable Long id, @RequestBody Trainer trainerDetails) {
        Optional<Trainer> optionalTrainer = trainerRepository.findById(id);

        if (optionalTrainer.isPresent()) {
            Trainer existingTrainer = optionalTrainer.get();

            // Update fields
            existingTrainer.setName(trainerDetails.getName());
            existingTrainer.setEmail(trainerDetails.getEmail());
            existingTrainer.setPhone(trainerDetails.getPhone());
            existingTrainer.setSpecialty(trainerDetails.getSpecialty());
            existingTrainer.setStatus(trainerDetails.getStatus());

            // Only update photo if a new one was uploaded
            if (trainerDetails.getPhoto() != null && !trainerDetails.getPhoto().isEmpty()) {
                existingTrainer.setPhoto(trainerDetails.getPhoto());
            }

            Trainer updatedTrainer = trainerRepository.save(existingTrainer);
            return ResponseEntity.ok(updatedTrainer);
        } else {
            return ResponseEntity.notFound().build();
        }
    }

    // 4. Delete Trainer
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTrainer(@PathVariable Long id) {
        trainerRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }
}