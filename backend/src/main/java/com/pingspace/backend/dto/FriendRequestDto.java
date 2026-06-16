package com.pingspace.backend.dto;

import com.pingspace.backend.model.FriendRequest;
import com.pingspace.backend.model.enums.RequestStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class FriendRequestDto {
    private Long id;
    private UserDto sender;
    private UserDto receiver;
    private RequestStatus status;
    private LocalDateTime createdAt;

    public FriendRequestDto(FriendRequest request) {
        this.id = request.getId();
        this.sender = new UserDto(request.getSender());
        this.receiver = new UserDto(request.getReceiver());
        this.status = request.getStatus();
        this.createdAt = request.getCreatedAt();
    }
}
