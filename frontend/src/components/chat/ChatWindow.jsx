import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import { Search, MoreVertical, Smile, Paperclip, Send, Check, CheckCheck } from 'lucide-react';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import api from '../../services/api';

export default function ChatWindow() {
    const { user } = useAuth();
    const { activeChat, messages, setMessages, sendMessage, sendTyping, typingUsers, presenceMap } = useWebSocket();
    const [inputText, setInputText] = useState('');
    const [showEmoji, setShowEmoji] = useState(false);
    const [isChatLoading, setIsChatLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const activeMessages = activeChat ? (messages[activeChat.id] || []) : [];
    
    useEffect(() => {
        if (activeChat) {
            // Load history idempotently
            setIsChatLoading(true);
            api.get(`/messages/${activeChat.id}`).then(res => {
                setMessages(prev => {
                    const currentLocal = prev[activeChat.id] || [];
                    // We only want to preserve temporary predictive messages or newly injected ones
                    const dbMessages = res.data;
                    const dbMessageIds = new Set(dbMessages.map(m => m.id));
                    
                    const optimisticOrNew = currentLocal.filter(m => m.temp || !dbMessageIds.has(m.id));
                    
                    return {
                        ...prev,
                        [activeChat.id]: [...dbMessages, ...optimisticOrNew].sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp))
                    };
                });
            }).finally(() => {
                setIsChatLoading(false);
            });
        }
    }, [activeChat]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeMessages]);

    useEffect(() => {
        // mark as seen logic could go here
        if (activeChat && activeMessages.length > 0) {
            const unseen = activeMessages.filter(m => m.receiverId === user.id && m.status !== 'SEEN');
            unseen.forEach(m => {
                api.put(`/messages/${m.id}/status?status=SEEN`).catch(()=>{});
            });
        }
    }, [activeChat, activeMessages, user]);

    if (!activeChat) {
        return (
            <div className="chat-window" style={{justifyContent: 'center', alignItems: 'center'}}>
                <div style={{textAlign: 'center', color: 'var(--text-muted)'}}>
                    <MessageSquare size={64} style={{opacity: 0.2, marginBottom: 16}} />
                    <h2>PingSpace Web</h2>
                    <p>Send and receive messages in real-time.</p>
                </div>
            </div>
        );
    }

    const { username, profilePic, id } = activeChat;
    const presence = presenceMap[id];
    const isOnline = presence ? !presence.lastSeen : !activeChat.lastSeen;
    const lastSeenStr = presence?.lastSeen ? new Date(presence.lastSeen).toLocaleString() : activeChat.lastSeen ? new Date(activeChat.lastSeen).toLocaleString() : null;

    const handleSend = (e) => {
        e.preventDefault();
        if (!inputText.trim()) return;
        sendMessage(id, inputText);
        setInputText('');
    };

    const handleTyping = (e) => {
        setInputText(e.target.value);
        sendTyping(id);
    };

    return (
        <div className="chat-window">
            <div className="chat-header">
                <div className="avatar">
                    {profilePic && <img src={profilePic} alt="avatar" />}
                </div>
                <div style={{flex: 1}}>
                    <h3 style={{fontWeight: 500}}>
                        {username} <span style={{fontSize: 14, color: 'var(--text-muted)', marginLeft: 8}}>({activeChat.pingId})</span>
                    </h3>
                    <div style={{fontSize: 13, color: 'var(--text-muted)'}}>
                        {typingUsers[id] ? 'typing...' : (isOnline ? 'Online' : (lastSeenStr ? `Last seen ${lastSeenStr}` : 'Offline'))}
                    </div>
                </div>
                <div className="action-icons">
                    <Search size={20} />
                    <MoreVertical size={20} />
                </div>
            </div>

            <div className="chat-messages">
                <div style={{textAlign: 'center', marginBottom: 20, color: 'var(--text-muted)', fontSize: 13, backgroundColor: 'var(--bg-input)', padding: '5px 12px', borderRadius: 8, alignSelf: 'center'}}>
                    Messages are end-to-end secured.
                </div>
                
                {isChatLoading ? (
                    <>
                        <div className="skeleton skeleton-bubble received"></div>
                        <div className="skeleton skeleton-bubble received" style={{width: '40%'}}></div>
                        <div className="skeleton skeleton-bubble sent" style={{width: '30%'}}></div>
                        <div className="skeleton skeleton-bubble received" style={{width: '50%'}}></div>
                        <div className="skeleton skeleton-bubble sent" style={{width: '45%'}}></div>
                        <div className="skeleton skeleton-bubble sent" style={{width: '60%'}}></div>
                    </>
                ) : (
                    activeMessages.map(msg => {
                        const isMine = msg.senderId === user.id;
                        return (
                            <div key={msg.id} className={`message-bubble ${isMine ? 'sent' : 'received'}`}>
                                {msg.content}
                                <div className="message-footer">
                                    <span>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    {isMine && (
                                        <span className={`status-icon ${msg.status === 'SEEN' ? 'seen' : ''}`}>
                                            {msg.status === 'SENT' ? <Check size={14}/> : <CheckCheck size={14}/>}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
                
                <div ref={messagesEndRef} />
            </div>

            {showEmoji && (
                <div style={{position: 'absolute', bottom: 70, left: 20, zIndex: 100}}>
                    <Picker data={data} onEmojiSelect={(e) => setInputText(prev => prev + e.native)} theme="auto" />
                </div>
            )}

            <form className="chat-input-container" onSubmit={handleSend}>
                <Smile size={24} color="var(--text-muted)" style={{cursor: 'pointer'}} onClick={() => setShowEmoji(!showEmoji)} />
                <Paperclip size={24} color="var(--text-muted)" style={{cursor: 'pointer'}} />
                <div className="chat-input-wrapper">
                    <input 
                        type="text" 
                        placeholder="Type a message" 
                        value={inputText}
                        onChange={handleTyping}
                    />
                </div>
                {inputText.trim() ? (
                    <button type="submit" className="send-button">
                        <Send size={20} />
                    </button>
                ) : (
                    <div style={{width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                        <Send size={24} color="var(--text-muted)" />
                    </div>
                )}
            </form>
        </div>
    );
}

// Ensure MessageSquare is available if needed in fallback
import { MessageSquare } from 'lucide-react';
