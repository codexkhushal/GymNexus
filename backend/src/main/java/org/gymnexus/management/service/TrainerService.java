package org.gymnexus.management.service;

import org.gymnexus.management.model.Trainer;
import org.gymnexus.management.model.User;
import org.gymnexus.management.repository.TrainerRepository;
import org.gymnexus.management.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@Service
public class TrainerService {

    @Autowired
    private TrainerRepository trainerRepository;

    @Autowired
    private UserRepository userRepository;

    // --- CREATE OR UPDATE TRAINER ---
    public Trainer createTrainer(Long userId, Trainer trainerData) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Optional<Trainer> existingTrainerOpt = trainerRepository.findById(userId);

        if (existingTrainerOpt.isPresent()) {
            // Update existing
            Trainer existingTrainer = existingTrainerOpt.get();

            existingTrainer.setSpecialty(trainerData.getSpecialty());
            existingTrainer.setExperienceYears(trainerData.getExperienceYears());

            existingTrainer.setName(trainerData.getName());
            existingTrainer.setEmail(trainerData.getEmail());
            existingTrainer.setPhone(trainerData.getPhone());
            existingTrainer.setStatus(trainerData.getStatus());

            if (trainerData.getPhoto() != null && !trainerData.getPhoto().isEmpty()) {
                existingTrainer.setPhoto(trainerData.getPhoto());
            }

            return trainerRepository.save(existingTrainer);
        } else {
            // Create new
            trainerData.setUser(user);
            return trainerRepository.save(trainerData);
        }
    }

    // --- GET TRAINER BY USER ID ---
    public Trainer getTrainerByUserId(Long userId) {
        return trainerRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trainer profile not found"));
    }

    // --- GET ALL TRAINERS ---
    public List<Trainer> getAllTrainers() {
        return trainerRepository.findAll();
    }

    // --- DELETE TRAINER ---
    public void deleteTrainer(Long userId) {
        Trainer trainer = trainerRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trainer not found"));

        // Break the link from the User side to prevent "Zombie" objects
        User user = trainer.getUser();
        if (user != null) {
            user.setTrainer(null);
            userRepository.save(user);
        }

        trainerRepository.delete(trainer);
    }
}
