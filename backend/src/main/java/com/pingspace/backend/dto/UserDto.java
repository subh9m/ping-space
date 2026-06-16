package com.pingspace.backend.dto;

import com.pingspace.backend.model.User;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class UserDto {
    private String id;
    private String pingId;
    private String username;
    private String email;
    private String profilePic;
    private String bio;
    private LocalDateTime lastSeen;

    public UserDto(User user) {
        this.id = user.getId().toString();
        this.pingId = user.getPingId();
        this.username = user.getUsername();
        this.email = user.getEmail();
        this.profilePic = user.getProfilePic();
        this.bio = user.getBio();
        this.lastSeen = user.getLastSeen();
    }
}
