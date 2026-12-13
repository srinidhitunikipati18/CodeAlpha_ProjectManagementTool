import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckSquare, LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      addToast('Signed in successfully');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail('demo@taskflow.app');
    setPassword('password123');
    setError('');
    setSubmitting(true);
    try {
      await login({ email: 'demo@taskflow.app', password: 'password123' });
      addToast('Signed in as Demo Product Lead');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <Link to="/" className="brand-mark">
          <span className="brand-icon">
            <CheckSquare size={19} />
          </span>
          <span>TaskFlow</span>
        </Link>

        <div style={{ maxWidth: 440 }}>
          <h2 style={{ fontSize: '2.1rem', fontWeight: 800, marginBottom: 14, lineHeight: 1.2 }}>
            Welcome back to your command center
          </h2>
          <p style={{ color: '#cbd5e1', lineHeight: 1.6 }}>
            Pick up right where your team left off — inspect project velocity, unblock in-progress tasks, and reply to teammate comments.
          </p>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
          Demo credentials: demo@taskflow.app / password123
        </div>
      </div>

      <div className="auth-form-pane">
        <div className="auth-card animate-in">
          <div style={{ marginBottom: 22 }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 6 }}>Sign in</h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Enter your credentials to access TaskFlow
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="demo@taskflow.app"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              <LogIn size={18} />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleDemoLogin}
              disabled={submitting}
            >
              <Sparkles size={16} color="var(--primary)" />
              <span>Quick Demo Sign In</span>
            </button>
          </form>

          <p style={{ marginTop: 20, textAlign: 'center', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            New to TaskFlow?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
