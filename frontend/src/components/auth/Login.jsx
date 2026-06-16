import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { MessageSquare } from 'lucide-react';
import { useSnackbar } from '../../context/SnackbarContext';

export default function Login({ setView }) {
    const { login } = useAuth();
    const { showSnackbar } = useSnackbar();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await login(email, password);
            showSnackbar('Login successful', 'success');
        } catch (err) {
            showSnackbar(err.response?.data?.message || 'Login failed', 'error');
        }
        setIsLoading(false);
    };

    return (
        <div className="auth-container">
            <div className="auth-panel">
                <MessageSquare size={48} color="var(--primary)" style={{ marginBottom: 16 }} />
                <h1>PingSpace</h1>
                <form className="auth-form" onSubmit={handleSubmit}>
                    <input 
                        type="text" 
                        placeholder="Username or Email" 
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
                        {isLoading ? <div className="spinner"></div> : 'Log In'}
                    </button>
                    <div style={{textAlign: 'center', color: 'var(--text-muted)', margin: '8px 0'}}>OR</div>
                    <button type="button" className="btn-primary" style={{backgroundColor: '#4285F4'}} onClick={() => window.location.href = 'http://localhost:8080/oauth2/authorization/google'}>
                        Log In with Google
                    </button>
                </form>
                <div className="auth-links">
                    Don't have an account? <span onClick={() => setView('register')}>Sign up</span>
                </div>
            </div>
        </div>
    );
}
