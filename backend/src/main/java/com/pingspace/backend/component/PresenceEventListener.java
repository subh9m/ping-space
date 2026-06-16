package com.pingspace.backend.component;

import com.pingspace.backend.dto.UserDto;
import com.pingspace.backend.dto.WsEvent;
import com.pingspace.backend.model.User;
import com.pingspace.backend.repository.UserRepository;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.time.LocalDateTime;

@Component
public class PresenceEventListener {

    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public PresenceEventListener(UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        if (event.getUser() instanceof UsernamePasswordAuthenticationToken) {
            String username = event.getUser().getName();
            userRepository.findByUsername(username).ifPresent(user -> {
                user.setLastSeen(null); // Null implies Online
                userRepository.save(user);

                UserDto dto = new UserDto(user);
                messagingTemplate.convertAndSend("/topic/presence", new WsEvent(WsEvent.EventType.PRESENCE_UPDATE, dto));
            });
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        if (event.getUser() instanceof UsernamePasswordAuthenticationToken) {
            String username = event.getUser().getName();
            userRepository.findByUsername(username).ifPresent(user -> {
                user.setLastSeen(LocalDateTime.now());
                userRepository.save(user);

                UserDto dto = new UserDto(user);
                messagingTemplate.convertAndSend("/topic/presence", new WsEvent(WsEvent.EventType.PRESENCE_UPDATE, dto));
            });
        }
    }
}
