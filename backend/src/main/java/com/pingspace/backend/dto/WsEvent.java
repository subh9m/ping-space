package com.pingspace.backend.dto;

import lombok.Data;

@Data
public class WsEvent {
    private EventType type;
    private Object payload;

    public WsEvent(EventType type, Object payload) {
        this.type = type;
        this.payload = payload;
    }

    public enum EventType {
        CHAT_MESSAGE,
        TYPING,
        MESSAGE_SEEN,
        FRIEND_REQUEST,
        FRIEND_ACCEPTED,
        PRESENCE_UPDATE
    }
}
