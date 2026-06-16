import { useState, useEffect } from 'react';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ChatLayout from './components/chat/ChatLayout';
import { useAuth } from './context/AuthContext';

function MainApp() {
    const { user, loading, setUser } = useAuth();
    const [view, setView] = useState('login');

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        if (token) {
            localStorage.setItem('token', token);
            // strip query params
            window.history.replaceState({}, document.title, "/");
            // Trigger a reload or we can fetch user profile
            window.location.reload();
        }
    }, []);

    if (loading) return (
        <div className="layout">
            <div className="sidebar" style={{ backgroundColor: 'var(--bg-panel)' }}>
                <div className="sidebar-header" style={{height: 70}}>
                    <div className="skeleton skeleton-avatar"></div>
                    <div className="skeleton skeleton-text" style={{width: 100}}></div>
                </div>
                <div style={{padding: 16}}>
                    <div className="skeleton skeleton-text" style={{height: 40, borderRadius: 20}}></div>
                </div>
                <div style={{padding: 16, display: 'flex', flexDirection: 'column', gap: 16}}>
                    {[1,2,3,4,5].map(i => (
                        <div key={i} style={{display: 'flex', gap: 12, alignItems: 'center'}}>
                            <div className="skeleton skeleton-avatar"></div>
                            <div style={{flex: 1}}>
                                <div className="skeleton skeleton-text"></div>
                                <div className="skeleton skeleton-text short"></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="chat-window">
                <div style={{display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center'}}>
                    <div className="spinner"></div>
                </div>
            </div>
        </div>
    );

    if (user) {
        return <ChatLayout />;
    }

    return view === 'login' ? <Login setView={setView} /> : <Register setView={setView} />;
}

export default MainApp;
