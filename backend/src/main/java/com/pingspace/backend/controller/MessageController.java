package com.pingspace.backend.controller;

import com.pingspace.backend.dto.ChatMessagePayload;
import com.pingspace.backend.dto.MessageDto;
import com.pingspace.backend.dto.WsEvent;
import com.pingspace.backend.model.enums.MessageStatus;
import com.pingspace.backend.security.UserPrincipal;
import com.pingspace.backend.service.MessageService;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

import java.security.Principal;

@RestController
public class MessageController {

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageController(MessageService messageService, SimpMessagingTemplate messagingTemplate) {
        this.messageService = messageService;
        this.messagingTemplate = messagingTemplate;
    }

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload ChatMessagePayload chatMessagePayload, Principal principal) {
        if (principal == null) {
            throw new RuntimeException("Unauthenticated WebSocket user");
        }
        messageService.saveAndSendMessage(principal.getName(), chatMessagePayload);
    }

    @MessageMapping("/chat.typing")
    public void typing(@Payload Map<String, String> payload, Principal principal) {
        String receiverId = payload.get("receiverId");
        String senderId = principal.getName();

        WsEvent event = new WsEvent(WsEvent.EventType.TYPING, Map.of("senderId", senderId));
        messagingTemplate.convertAndSendToUser(receiverId, "/queue/messages", event);
    }

    @GetMapping("/api/messages/{targetId}")
    public ResponseEntity<List<MessageDto>> getChatHistory(
            @PathVariable String targetId,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(messageService.getChatHistory(((UserPrincipal)userDetails).getId().toString(), targetId));
    }

    @PutMapping("/api/messages/{messageId}/status")
    public ResponseEntity<Void> updateStatus(
            @PathVariable Long messageId,
            @RequestParam MessageStatus status,
            @AuthenticationPrincipal UserDetails userDetails) {
        messageService.updateMessageStatus(messageId, status, ((UserPrincipal)userDetails).getId().toString());
        return ResponseEntity.ok().build();
    }
}
