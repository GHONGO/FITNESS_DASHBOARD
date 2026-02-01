import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

export default function Login() {
  const { login, authError, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [localError, setLocalError] = useState(null);
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLocalError(null);

    if (!form.email || !form.password) {
      setLocalError('Email and password are required');
      return;
    }

    try {
      await login(form);
      navigate('/');
    } catch (error) {
      console.error(error);
    }
  };

  const handleResetRequest = async (event) => {
    event.preventDefault();
    setResetStatus(null);
    if (!resetEmail) {
      setResetStatus('Enter the email associated with the account.');
      return;
    }
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/request-reset', { email: resetEmail });
      setResetStatus(data.message || 'If the account exists, a reset request has been logged.');
    } catch (error) {
      setResetStatus(error?.response?.data?.error || 'Failed to submit reset request.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>Welcome back</h1>
      <p className="muted">Sign in to access your personalized training hub.</p>
      <form onSubmit={handleSubmit} className="form">
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
            className="input"
            placeholder="you@example.com"
          />
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            required
            className="input"
            placeholder="••••••••"
          />
        </div>
        {(authError || localError) && <div className="alert-error">{localError || authError}</div>}
        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? 'Signing in...' : 'Login'}
        </button>
      </form>

      <div style={{ marginTop: 24 }}>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() => {
            setResetMode((prev) => !prev);
            setResetStatus(null);
          }}
        >
          {resetMode ? 'Hide password reset' : 'Forgot password?'}
        </button>
      </div>

      {resetMode && (
        <form onSubmit={handleResetRequest} className="form" style={{ marginTop: 16 }}>
          <div className="form-field">
            <label htmlFor="resetEmail">Account email</label>
            <input
              id="resetEmail"
              type="email"
              value={resetEmail}
              onChange={(event) => setResetEmail(event.target.value)}
              className="input"
              placeholder="you@example.com"
            />
          </div>
          {resetStatus && (
            <div className={resetStatus.includes('failed') ? 'alert-error' : 'success-banner'}>
              {resetStatus}
            </div>
          )}
          <button type="submit" className="btn btn--primary" disabled={resetLoading}>
            {resetLoading ? 'Sending...' : 'Request admin reset'}
          </button>
        </form>
      )}
    </div>
  );
}

