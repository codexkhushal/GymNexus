package org.gymnexus.management.service;

import org.gymnexus.management.model.Staff;
import org.gymnexus.management.model.User;
import org.gymnexus.management.repository.StaffRepository;
import org.gymnexus.management.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class StaffService {

    @Autowired
    private StaffRepository staffRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public List<Staff> getAllStaff() {
        return staffRepository.findAll();
    }

    @Transactional
    public Staff saveStaff(Staff staff) {
        // 1. Hash the generated password securely
        String hashedPassword = passwordEncoder.encode(staff.getPassword());

        // 2. Create the Login Account in the 'users' table so they can actually log in
        User loginUser = userRepository.findByEmail(staff.getEmail()).orElse(new User());
        loginUser.setEmail(staff.getEmail());
        loginUser.setPassword(hashedPassword);
        loginUser.setRole(staff.getRole().toUpperCase()); // Ensure role matches Spring Security format
        userRepository.save(loginUser);

        // 3. Save the profile to the 'staff' directory table
        staff.setPassword(hashedPassword);
        return staffRepository.save(staff);
    }

    @Transactional
    public Staff updateStaff(Long id, Staff details) {
        Staff staff = staffRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Staff not found"));

        // 1. Sync updates with the User login table
        Optional<User> loginUserOpt = userRepository.findByEmail(staff.getEmail());
        if (loginUserOpt.isPresent()) {
            User loginUser = loginUserOpt.get();
            loginUser.setEmail(details.getEmail());
            loginUser.setRole(details.getRole().toUpperCase());

            // Only update the hash if a new password was provided
            if (details.getPassword() != null && !details.getPassword().isEmpty()) {
                String hashed = passwordEncoder.encode(details.getPassword());
                loginUser.setPassword(hashed);
                staff.setPassword(hashed);
            }
            userRepository.save(loginUser);
        }

        // 2. Update the Staff directory
        staff.setName(details.getName());
        staff.setPhone(details.getPhone());
        staff.setSpecialty(details.getSpecialty());
        staff.setRole(details.getRole());
        staff.setEmail(details.getEmail());
        staff.setStatus(details.getStatus());
        staff.setPhoto(details.getPhoto());

        return staffRepository.save(staff);
    }

    @Transactional
    public void deleteStaff(Long id) {
        Staff staff = staffRepository.findById(id).orElse(null);
        if (staff != null) {
            // Delete their login capabilities from the users table!
            userRepository.findByEmail(staff.getEmail()).ifPresent(user -> userRepository.delete(user));

            // Remove from the staff directory
            staffRepository.deleteById(id);
        }
    }
}
