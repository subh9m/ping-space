import { createContext, useState, useEffect, useContext, useRef, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client/dist/sockjs';
import { useAuth } from './AuthContext';
import { useSnackbar } from './SnackbarContext';

const WebSocketContext = createContext();

export const WebSocketProvider = ({ children }) => {
    const { user } = useAuth();
    const { showSnackbar } = useSnackbar();
    const clientRef = useRef(null);
    
    const [isConnected, setIsConnected] = useState(false);
    const [messages, setMessages] = useState({}); // { friendUsername: [msg1, msg2] }
    const [typingUsers, setTypingUsers] = useState({}); // { username: timestamp }
    const [presenceMap, setPresenceMap] = useState({}); // { username: UserDto }
    const [friendEvents, setFriendEvents] = useState([]); // List of requests, etc.

    const [activeChat, setActiveChat] = useState(null);

    const onMessageReceived = useCallback((messagePayload) => {
        const event = JSON.parse(messagePayload.body);
        console.log("DEBUG: WebSocket Event Received:", event.type, event);
        if (event.type === 'CHAT_MESSAGE') {
            const msg = event.payload;
            const friendId = msg.senderId === user.id ? msg.receiverId : msg.senderId;
            setMessages(prev => {
                const chatHistory = prev[friendId] || [];
                if (chatHistory.find(m => m.id === msg.id)) return prev;
                
                // Filter out any locally injected matching predictive temp message
                const filteredHistory = chatHistory.filter(m => !(m.temp && m.content === msg.content));
                
                return { ...prev, [friendId]: [...filteredHistory, msg] };
            });
            if (msg.senderId !== user.id) {
                // If not in active chat, notify
                if (!activeChat || activeChat.id !== msg.senderId) {
                    showSnackbar(`New message received`, 'success');
                }
            }
        } else if (event.type === 'TYPING') {
            const { senderId } = event.payload;
            if (senderId !== user.id) {
                setTypingUsers(prev => ({ ...prev, [senderId]: Date.now() }));
            }
        } else if (event.type === 'MESSAGE_SEEN') {
            const msg = event.payload;
            const friendId = msg.senderId === user.id ? msg.receiverId : msg.senderId;
            setMessages(prev => {
                const chatHistory = prev[friendId] || [];
                const updated = chatHistory.map(m => m.id === msg.id ? { ...m, status: msg.status } : m);
                return { ...prev, [friendId]: updated };
            });
        } else if (event.type === 'FRIEND_REQUEST' || event.type === 'FRIEND_ACCEPTED') {
            setFriendEvents(prev => [...prev, event]);
            if (event.type === 'FRIEND_REQUEST') showSnackbar(`New friend request from ${event.payload.sender.username}`);
            else showSnackbar(`${event.payload.username} accepted your friend request`);
        }
    }, [user, activeChat, showSnackbar]);

    const onPresenceReceived = useCallback((payload) => {
        const event = JSON.parse(payload.body);
        if (event.type === 'PRESENCE_UPDATE') {
            const updatedUser = event.payload;
            setPresenceMap(prev => ({ ...prev, [updatedUser.id]: updatedUser }));
        }
    }, []);

    useEffect(() => {
        if (!user) {
            if (clientRef.current) {
                clientRef.current.deactivate();
                clientRef.current = null;
            }
            setIsConnected(false);
            return;
        }

        const token = localStorage.getItem('token');
        let isMounted = true;

        const stompClient = new Client({
            brokerURL: 'ws://localhost:8080/ws',
            reconnectDelay: 5000,
            connectHeaders: {
                Authorization: `Bearer ${token}`
            },
            onConnect: () => {
                if (!isMounted) {
                    stompClient.deactivate();
                    return;
                }
                console.log("DEBUG: STOMP WebSocket connected!");
                setIsConnected(true);
                
                stompClient.subscribe('/user/queue/messages', onMessageReceived);
                stompClient.subscribe('/user/queue/friend-requests', onMessageReceived);
                stompClient.subscribe('/user/queue/friends', onMessageReceived);
                stompClient.subscribe('/topic/presence', onPresenceReceived);
            },
            onDisconnect: () => {
                console.log("DEBUG: STOMP WebSocket disconnected!");
                setIsConnected(false);
            },
            debug: (str) => {
                // console.log(str);
            }
        });

        stompClient.activate();
        clientRef.current = stompClient;

        return () => {
            isMounted = false;
            if (clientRef.current) {
                clientRef.current.deactivate();
                clientRef.current = null;
            }
        };
    }, [user, onMessageReceived, onPresenceReceived]);

    const sendMessage = (receiverId, content) => {
        if (clientRef.current && isConnected) {
            // Optimistic Client Predictor Render
            const fakeMsg = {
                id: 'temp-' + Date.now(),
                senderId: user.id,
                receiverId: receiverId,
                content: content,
                timestamp: new Date().toISOString(),
                status: 'SENT',
                temp: true
            };
            
            setMessages(prev => {
                const currentMsgs = prev[receiverId] || [];
                return { ...prev, [receiverId]: [...currentMsgs, fakeMsg] };
            });

            clientRef.current.publish({
                destination: '/app/chat.sendMessage',
                body: JSON.stringify({ receiverId, content })
            });
        }
    };

    const sendTyping = (receiverId) => {
        if (clientRef.current && isConnected) {
            clientRef.current.publish({
                destination: '/app/chat.typing',
                body: JSON.stringify({ receiverId })
            });
        }
    };
    
    // Clear old typing states
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            setTypingUsers(prev => {
                let changed = false;
                const next = { ...prev };
                Object.entries(next).forEach(([uname, time]) => {
                    if (now - time > 3000) {
                        delete next[uname];
                        changed = true;
                    }
                });
                return changed ? next : prev;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <WebSocketContext.Provider value={{ 
            isConnected, messages, setMessages, sendMessage, 
            typingUsers, sendTyping, presenceMap, friendEvents,
            activeChat, setActiveChat
        }}>
            {children}
        </WebSocketContext.Provider>
    );
};

export const useWebSocket = () => useContext(WebSocketContext);
