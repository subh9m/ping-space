package com.pingspace.backend.dto;

import com.pingspace.backend.model.enums.MessageStatus;
import lombok.Data;

@Data
public class ChatMessagePayload {
    private String senderId;
    private String receiverId;
    private String content;
    private MessageStatus status;
}
