import { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import ChatWindow from './ChatWindow';
import FriendsView from './FriendsView';
import { useAuth } from '../../context/AuthContext';
import { Moon, Sun } from 'lucide-react';
import api from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';

export default function ChatLayout() {
    const { user, setUser } = useAuth();
    const { showSnackbar } = useSnackbar();
    const [profileOpen, setProfileOpen] = useState(false);
    const [friendsView, setFriendsView] = useState(false);
    
    const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
    const [bio, setBio] = useState(user?.bio || '');
    const [usernameInput, setUsernameInput] = useState(user?.username || '');
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => prev === 'light' ? 'dark' : 'light');
    };

    const updateProfile = async () => {
        if (!usernameInput.trim()) {
            showSnackbar('Username cannot be empty', 'error');
            return;
        }
        setIsUpdating(true);
        try {
            const res = await api.put('/users/profile', { bio, username: usernameInput });
            showSnackbar('Profile updated successfully', 'success');
            setUser(prev => ({ ...prev, username: res.data.username, bio: res.data.bio }));
        } catch (e) {
            showSnackbar(e.response?.data?.message || 'Error updating profile', 'error');
            setUsernameInput(user?.username || ''); // Reset on failure
        }
        setIsUpdating(false);
    };

    return (
        <div className="app-container">
            <div style={{position: 'relative', width: 380, minWidth: 300, display: 'flex', flexDirection: 'column'}}>
                <Sidebar setProfileOpen={setProfileOpen} friendsView={friendsView} setFriendsView={setFriendsView} />
                
                {friendsView && <FriendsView setFriendsView={setFriendsView} />}

                {profileOpen && (
                    <div className="friends-panel open">
                        <div className="friends-header">
                            <span style={{cursor: 'pointer'}} onClick={() => setProfileOpen(false)}>←</span>
                            <span>Profile & Settings</span>
                        </div>
                        <div style={{padding: 24, display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center'}}>
                            <div className="avatar" style={{width: 150, height: 150}}>
                                {user.profilePic ? <img src={user.profilePic} alt=""/> : null}
                            </div>
                            <div style={{width: '100%'}}>
                                <label style={{color: 'var(--text-muted)', fontSize: 13}}>Username</label>
                                <div style={{display: 'flex', gap: 8, marginTop: 8}}>
                                    <input 
                                        className="auth-input" 
                                        style={{margin: 0, flex: 1}} 
                                        value={usernameInput}
                                        onChange={(e) => setUsernameInput(e.target.value)}
                                        placeholder="Display Name"
                                    />
                                </div>
                                <div style={{color: 'var(--text-muted)', fontSize: 12, marginTop: 4, display: 'flex', justifyContent: 'flex-end'}}>
                                    ID: {user.pingId}
                                </div>
                            </div>
                            <div style={{width: '100%'}}>
                                <label style={{color: 'var(--text-muted)', fontSize: 13}}>About</label>
                                <input 
                                    className="auth-input" 
                                    style={{marginTop: 8}} 
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    placeholder="Available"
                                />
                            </div>
                            <div style={{width: '100%'}}>
                                <button className="btn-primary" style={{width: '100%', display: 'flex', justifyContent: 'center', height: 44, alignItems: 'center'}} onClick={updateProfile} disabled={isUpdating}>
                                    {isUpdating ? <div className="spinner"></div> : "Save Changes"}
                                </button>
                            </div>
                            
                            <div style={{width: '100%', marginTop: 12}}>
                                <span style={{color: 'var(--text-muted)', fontSize: 13, marginBottom: 8, display: 'block'}}>Themes</span>
                                <div style={{display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center'}}>
                                    {['light','light-ocean','light-rose','dark','dark-ocean','dark-rose'].map(t => (
                                        <div 
                                            key={t}
                                            onClick={() => setTheme(t)}
                                            style={{
                                                width: 32, height: 32, borderRadius: '50%', cursor: 'pointer',
                                                border: theme === t ? '2px solid var(--primary)' : '2px solid transparent',
                                                boxShadow: theme === t ? '0 0 10px var(--glow-color)' : 'none',
                                                background: t.includes('ocean') ? 'linear-gradient(135deg, #3b82f6, #8b5cf6)' : 
                                                            t.includes('rose') ? 'linear-gradient(135deg, #e11d48, #f43f5e)' : 
                                                            'linear-gradient(135deg, #00a884, #008f6f)',
                                                opacity: t.includes('dark') ? 0.7 : 1
                                            }}
                                            title={t}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
            <ChatWindow />
        </div>
    );
}
