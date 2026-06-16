import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import { MessageSquare, MoreVertical, Search, UserPlus, LogOut, Settings } from 'lucide-react';
import api from '../../services/api';

export default function Sidebar({ setProfileOpen, friendsView, setFriendsView }) {
    const { user, logout } = useAuth();
    const { activeChat, setActiveChat, messages, presenceMap, friendEvents } = useWebSocket();
    const [friends, setFriends] = useState(null); // null means loading
    const [menuOpen, setMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const loadFriends = async () => {
        try {
            const res = await api.get('/friends');
            setFriends(res.data);
        } catch (e) {
            console.error(e);
            setFriends([]); // default back
        }
    };

    useEffect(() => {
        loadFriends();
    }, [friendEvents, user]);

    const displayList = (friends || []).filter(f => f.username.toLowerCase().includes(searchQuery.toLowerCase()));

    const getLastMessage = (id) => {
        const msgs = messages[id];
        if (!msgs || msgs.length === 0) return null;
        return msgs[msgs.length - 1];
    };

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <div className="my-profile" onClick={() => setProfileOpen(true)}>
                    <div className="avatar">
                        {user.profilePic ? <img src={user.profilePic} alt="avatar" /> : null}
                    </div>
                    <div style={{display: 'flex', flexDirection: 'column'}}>
                        <span style={{fontWeight: 600}}>{user.username}</span>
                        <span style={{fontSize: 12, color: 'var(--text-muted)'}}>{user.pingId}</span>
                    </div>
                </div>
                <div className="action-icons">
                    <UserPlus size={20} onClick={() => setFriendsView(true)} />
                    <MessageSquare size={20} />
                    <div style={{position: 'relative'}}>
                        <MoreVertical size={20} onClick={() => setMenuOpen(!menuOpen)}/>
                        {menuOpen && (
                            <div style={{
                                position: 'absolute', top: 30, right: 0, 
                                background: 'var(--bg-panel)', padding: 8, 
                                borderRadius: 8, boxShadow: 'var(--shadow)', zIndex: 100
                            }}>
                                <div style={{padding: '8px 16px', cursor: 'pointer', display: 'flex', gap: 8}} onClick={() => { setProfileOpen(true); setMenuOpen(false); }}>
                                    <Settings size={16}/> Settings
                                </div>
                                <div style={{padding: '8px 16px', cursor: 'pointer', display: 'flex', gap: 8}} onClick={logout}>
                                    <LogOut size={16}/> Logout
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            
            <div className="search-bar">
                <div className="search-input-wrapper">
                    <Search size={18} color="var(--text-muted)" />
                    <input 
                        placeholder="Search or start new chat" 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <div className="chat-list">
                {friends === null ? (
                    Array.from({length: 6}).map((_, i) => (
                        <div key={i} className="chat-list-item" style={{display: 'flex', gap: 12, alignItems: 'center'}}>
                            <div className="skeleton skeleton-avatar"></div>
                            <div style={{flex: 1}}>
                                <div className="skeleton skeleton-text"></div>
                                <div className="skeleton skeleton-text short"></div>
                            </div>
                        </div>
                    ))
                ) : (
                    displayList.map(friend => {
                        const lastMsg = getLastMessage(friend.id);
                        const presence = presenceMap[friend.id];
                        const isOnline = presence ? !presence.lastSeen : !friend.lastSeen;

                        return (
                            <div 
                                key={friend.id} 
                                className={`chat-list-item ${activeChat?.id === friend.id ? 'active' : ''}`}
                                onClick={() => setActiveChat(friend)}
                            >
                                <div className="avatar">
                                    {friend.profilePic && <img src={friend.profilePic} alt="avatar" />}
                                    {isOnline && <div className="online-dot"></div>}
                                </div>
                                <div className="chat-item-details">
                                    <div className="chat-item-top">
                                        <div style={{display: 'flex', alignItems: 'baseline', gap: 6}}>
                                            <span className="chat-item-name">{friend.username}</span>
                                            <span style={{fontSize: 11, color: 'var(--text-muted)'}}>{friend.pingId}</span>
                                        </div>
                                        {lastMsg && <span className="chat-item-time">{new Date(lastMsg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>}
                                    </div>
                                    <div className="chat-item-msg">
                                        {lastMsg ? lastMsg.content : (friend.bio || 'Available')}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
