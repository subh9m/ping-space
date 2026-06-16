import { useState, useEffect } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import api from '../../services/api';
import { useSnackbar } from '../../context/SnackbarContext';
import { useWebSocket } from '../../context/WebSocketContext';

export default function FriendsView({ setFriendsView }) {
    const { showSnackbar } = useSnackbar();
    const { friendEvents } = useWebSocket();
    const [requests, setRequests] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const [isSearching, setIsSearching] = useState(false);

    useEffect(() => {
        loadRequests();
    }, [friendEvents]);

    useEffect(() => {
        const handler = setTimeout(async () => {
            if (searchQuery.length > 2) {
                setIsSearching(true);
                try {
                    const res = await api.get(`/users/search?query=${searchQuery}`);
                    setSearchResults(res.data);
                } catch (e) {}
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        }, 300);
        return () => clearTimeout(handler);
    }, [searchQuery]);

    const loadRequests = async () => {
        try {
            const res = await api.get('/friends/requests');
            setRequests(res.data);
        } catch (e) {}
    };

    const handleSearch = (e) => {
        setSearchQuery(e.target.value);
    };

    const sendRequest = async (targetUser) => {
        try {
            await api.post(`/friends/request/${targetUser.id}`);
            showSnackbar(`Friend request sent to ${targetUser.username}`, 'success');
        } catch (e) {
            showSnackbar(e.response?.data?.message || 'Failed to send request', 'error');
        }
    };

    const acceptRequest = async (id) => {
        try {
            await api.post(`/friends/request/${id}/accept`);
            showSnackbar('Friend request accepted', 'success');
            loadRequests();
        } catch (e) {}
    };

    const rejectRequest = async (id) => {
        try {
            await api.post(`/friends/request/${id}/reject`);
            loadRequests();
        } catch (e) {}
    };

    return (
        <div className="friends-panel open">
            <div className="friends-header">
                <ArrowLeft size={24} style={{cursor: 'pointer'}} onClick={() => setFriendsView(false)} />
                <span>Add Friends</span>
            </div>
            
            <div style={{padding: 16, borderBottom: '1px solid var(--border-color)'}}>
                <h4 style={{marginBottom: 12}}>Pending Requests</h4>
                {requests.length === 0 ? <div style={{color: 'var(--text-muted)'}}>No pending requests</div> : null}
                {requests.map(req => (
                    <div key={req.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0'}}>
                        <div>
                            <strong>{req.sender.username} <span style={{fontSize: 12, color: 'var(--text-muted)'}}>({req.sender.pingId})</span></strong>
                        </div>
                        <div style={{display: 'flex', gap: 8}}>
                            <Check size={20} color="green" style={{cursor: 'pointer'}} onClick={() => acceptRequest(req.id)} />
                            <X size={20} color="red" style={{cursor: 'pointer'}} onClick={() => rejectRequest(req.id)} />
                        </div>
                    </div>
                ))}
            </div>

            <div style={{padding: 16}}>
                <h4 style={{marginBottom: 12}}>Search Users</h4>
                <div className="search-input-wrapper" style={{marginBottom: 16}}>
                    <input 
                        placeholder="Search by Ping ID or username..." 
                        value={searchQuery}
                        onChange={handleSearch}
                    />
                </div>

                <div className="chat-list" style={{flex: 'unset', maxHeight: 400, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px'}}>
                    {isSearching ? <div style={{padding: 16, textAlign: 'center', color: 'var(--text-muted)'}}>Searching...</div> : null}
                    {searchResults.map(user => (
                        <div key={user.id} className="chat-list-item" style={{justifyContent: 'space-between'}}>
                            <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                                <div className="avatar">
                                    {user.profilePic && <img src={user.profilePic} alt=""/>}
                                </div>
                                <div style={{display: 'flex', flexDirection: 'column'}}>
                                    <span>{user.username}</span>
                                    <span style={{fontSize: 12, color: 'var(--text-muted)'}}>{user.pingId}</span>
                                </div>
                            </div>
                            <button className="btn-primary" style={{padding: '6px 12px', fontSize: 13}} onClick={() => sendRequest(user)}>
                                Add
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
