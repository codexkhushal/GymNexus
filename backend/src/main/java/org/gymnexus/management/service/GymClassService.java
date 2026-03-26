package org.gymnexus.management.service;

import org.gymnexus.management.model.GymClass;
import org.gymnexus.management.model.Member;
import org.gymnexus.management.model.Trainer;
import org.gymnexus.management.repository.GymClassRepository;
import org.gymnexus.management.repository.MemberRepository;
import org.gymnexus.management.repository.TrainerRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class GymClassService {

    @Autowired
    private GymClassRepository gymClassRepository;

    @Autowired
    private TrainerRepository trainerRepository;

    @Autowired
    private MemberRepository memberRepository;

    // 1. Create a Class (with End Time calculation)
    public GymClass createClass(Long trainerId, GymClass gymClass) {
        Trainer trainer = trainerRepository.findById(trainerId)
                .orElseThrow(() -> new RuntimeException("Trainer not found"));

        gymClass.setTrainer(trainer);

        // THE FIX: Automatically calculate End Time logic
        if (gymClass.getEndTime() == null && gymClass.getStartTime() != null) {
            gymClass.setEndTime(gymClass.getStartTime().plusMinutes(gymClass.getDurationMinutes()));
        }

        return gymClassRepository.save(gymClass);
    }

    // 2. Get All Classes
    public List<GymClass> getAllClasses() {
        return gymClassRepository.findAll();
    }

    // 3. Get Classes by Trainer
    public List<GymClass> getClassesByTrainer(Long trainerId) {
        return gymClassRepository.findByTrainerId(trainerId);
    }

    // 4. Delete a Class
    public void deleteClass(Long id) {
        gymClassRepository.deleteById(id);
    }

    // 5. Book a Class
    public GymClass bookClass(Long classId, Long memberId) {
        GymClass gymClass = gymClassRepository.findById(classId)
                .orElseThrow(() -> new RuntimeException("Class not found"));

        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("Member not found"));

        if (gymClass.getBookedMembers().size() >= gymClass.getCapacity()) {
            throw new RuntimeException("Class is full!");
        }

        gymClass.getBookedMembers().add(member);
        return gymClassRepository.save(gymClass);
    }
}