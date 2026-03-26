package org.gymnexus.management.service;

import org.gymnexus.management.model.MembershipType;
import org.gymnexus.management.repository.MembershipTypeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class MembershipTypeService {

    @Autowired
    private MembershipTypeRepository repository;

    // 1. Get All
    public List<MembershipType> getAllPlans() {
        return repository.findAll();
    }

    // 2. Add New
    public MembershipType savePlan(MembershipType plan) {
        return repository.save(plan);
    }

    // 3. Update Existing
    public MembershipType updatePlan(Long id, MembershipType planDetails) {
        MembershipType plan = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Plan not found with id: " + id));

        plan.setPlanName(planDetails.getPlanName());
        plan.setValidityMonths(planDetails.getValidityMonths());

        plan.setDurationDays(planDetails.getDurationDays());

        plan.setAmount(planDetails.getAmount());

        return repository.save(plan);
    }

    // 4. Delete
    public void deletePlan(Long id) {
        repository.deleteById(id);
    }
}
