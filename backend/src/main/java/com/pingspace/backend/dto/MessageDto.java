package com.pingspace.backend.dto;

import com.pingspace.backend.model.Message;
import com.pingspace.backend.model.enums.MessageStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
public class MessageDto {
    private Long id;
    private String senderId;
    private String receiverId;
    private String content;
    private LocalDateTime timestamp;
    private MessageStatus status;

    public MessageDto(Message message) {
        this.id = message.getId();
        this.senderId = message.getSender().getId().toString();
        this.receiverId = message.getReceiver().getId().toString();
        this.content = message.getContent();
        this.timestamp = message.getTimestamp();
        this.status = message.getStatus();
    }
}
