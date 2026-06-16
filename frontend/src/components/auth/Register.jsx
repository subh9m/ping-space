import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare } from 'lucide-react';
import { useSnackbar } from '../../context/SnackbarContext';

export default function Register({ setView }) {
    const { register } = useAuth();
    const { showSnackbar } = useSnackbar();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await register(username, email, password);
            showSnackbar('Registration successful', 'success');
        } catch (err) {
            showSnackbar(err.response?.data?.message || 'Registration failed', 'error');
        }
        setIsLoading(false);
    };

    return (
        <div className="auth-container">
            <div className="auth-panel">
                <MessageSquare size={48} color="var(--primary)" style={{ marginBottom: 16 }} />
                <h1>Create Account</h1>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <input 
                        type="text" 
                        placeholder="Username" 
                        className="auth-input"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                    <input 
                        type="email" 
                        placeholder="Email" 
                        className="auth-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    <input 
                        type="password" 
                        placeholder="Password" 
                        className="auth-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <button type="submit" className="btn-primary" disabled={isLoading} style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12}}>
                        {isLoading ? <div className="spinner"></div> : 'Sign Up'}
                    </button>
                    <div style={{textAlign: 'center', color: 'var(--text-muted)', margin: '8px 0'}}>OR</div>
                    <button type="button" className="btn-primary" style={{backgroundColor: '#4285F4'}} onClick={() => window.location.href = 'http://localhost:8080/oauth2/authorization/google'}>
                        Sign Up with Google
                    </button>
                </form>
                <div className="auth-links">
                    Already have an account? <span onClick={() => setView('login')}>Log in</span>
                </div>
            </div>
        </div>
    );
}
