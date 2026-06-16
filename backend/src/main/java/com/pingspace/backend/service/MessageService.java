package com.pingspace.backend.service;

import com.pingspace.backend.dto.ChatMessagePayload;
import com.pingspace.backend.dto.MessageDto;
import com.pingspace.backend.dto.WsEvent;
import com.pingspace.backend.model.Message;
import com.pingspace.backend.model.User;
import com.pingspace.backend.model.enums.MessageStatus;
import com.pingspace.backend.repository.MessageRepository;
import com.pingspace.backend.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class MessageService {

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageService(MessageRepository messageRepository, UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public MessageDto saveAndSendMessage(String senderId, ChatMessagePayload payload) {
        System.out.println("DEBUG: Resolving sender identity: " + senderId);
        User sender = userRepository.findById(java.util.UUID.fromString(senderId))
                .orElseThrow(() -> new RuntimeException("Sender not found"));
        User receiver = userRepository.findById(java.util.UUID.fromString(payload.getReceiverId()))
                .orElseThrow(() -> new RuntimeException("Receiver not found"));

        Message message = new Message();
        message.setSender(sender);
        message.setReceiver(receiver);
        message.setContent(payload.getContent());
        message.setStatus(MessageStatus.SENT);
        message.setTimestamp(LocalDateTime.now());
        
        message = messageRepository.save(message);
        
        MessageDto messageDto = new MessageDto(message);
        WsEvent event = new WsEvent(WsEvent.EventType.CHAT_MESSAGE, messageDto);
        
        System.out.println("DEBUG: Sending CHAT_MESSAGE from " + senderId + " to " + payload.getReceiverId());

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                // Output to receiver
                messagingTemplate.convertAndSendToUser(
                        payload.getReceiverId(),
                        "/queue/messages",
                        event
                );

                // Also output to sender to confirm SENT status
                messagingTemplate.convertAndSendToUser(
                        senderId,
                        "/queue/messages",
                        event
                );
            }
        });
        
        return messageDto;
    }

    public List<MessageDto> getChatHistory(String currentUserId, String targetId) {
        User user1 = userRepository.findById(java.util.UUID.fromString(currentUserId)).orElseThrow();
        User user2 = userRepository.findById(java.util.UUID.fromString(targetId)).orElseThrow();
        
        return messageRepository.findChatHistory(user1, user2)
                .stream()
                .map(MessageDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public void updateMessageStatus(Long messageId, MessageStatus status, String currentUserId) {
        Message message = messageRepository.findById(messageId).orElseThrow();
        if (message.getReceiver().getId().toString().equals(currentUserId)) {
            message.setStatus(status);
            messageRepository.save(message);

            WsEvent event = new WsEvent(WsEvent.EventType.MESSAGE_SEEN, new MessageDto(message));
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    messagingTemplate.convertAndSendToUser(
                            message.getSender().getId().toString(),
                            "/queue/messages",
                            event
                    );
                }
            });
        }
    }
}
