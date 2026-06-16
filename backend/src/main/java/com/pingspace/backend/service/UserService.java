package com.pingspace.backend.service;

import com.pingspace.backend.dto.UserDto;
import com.pingspace.backend.model.User;
import com.pingspace.backend.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<UserDto> searchUsers(String query, String currentUserId) {
        return userRepository.findAll().stream()
                .filter(u -> !u.getId().toString().equals(currentUserId))
                .filter(u -> u.getUsername().toLowerCase().contains(query.toLowerCase()) 
                          || u.getEmail().toLowerCase().contains(query.toLowerCase())
                          || (u.getPingId() != null && u.getPingId().toLowerCase().contains(query.toLowerCase())))
                .map(UserDto::new)
                .collect(Collectors.toList());
    }

    public UserDto getUserById(String id) {
        return userRepository.findById(java.util.UUID.fromString(id))
                .map(UserDto::new)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public UserDto updateProfile(String currentUserId, UserDto updateDto) {
        User user = userRepository.findById(java.util.UUID.fromString(currentUserId))
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        if (updateDto.getBio() != null) {
            user.setBio(updateDto.getBio());
        }
        if (updateDto.getProfilePic() != null) {
            user.setProfilePic(updateDto.getProfilePic());
        }
        if (updateDto.getUsername() != null && !updateDto.getUsername().equals(user.getUsername())) {
            // "username is NOT unique anymore", we can just set it
            user.setUsername(updateDto.getUsername());
        }
        
        return new UserDto(userRepository.save(user));
    }

    public void deleteAccount(String currentUserId) {
        User user = userRepository.findById(java.util.UUID.fromString(currentUserId))
                .orElseThrow(() -> new RuntimeException("User not found"));
        // Additional cleanup: friend requests and messages will need to be deleted
        // Need to cascade delete or do it manually
        userRepository.delete(user);
    }
}
