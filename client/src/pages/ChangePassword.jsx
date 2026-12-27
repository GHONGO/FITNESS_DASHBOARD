import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

export default function ChangePassword() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.currentPassword || !form.newPassword) {
      setError('All fields are required.');
      return;
    }
    if (form.newPassword !== form.confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }
    if (form.newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      await refreshUser();
      setSuccess('Password updated. Redirecting to dashboard...');
      setTimeout(() => navigate('/'), 1200);
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>Update your password</h1>
      <p className="muted">Enter the temporary password from the admin, then choose a new one.</p>
      <form onSubmit={handleSubmit} className="form">
        <div className="form-field">
          <label htmlFor="currentPassword">Current (temporary) password</label>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            value={form.currentPassword}
            onChange={handleChange}
            required
            className="input"
          />
        </div>
        <div className="form-field">
          <label htmlFor="newPassword">New password</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            value={form.newPassword}
            onChange={handleChange}
            required
            className="input"
            minLength={6}
          />
        </div>
        <div className="form-field">
          <label htmlFor="confirmNewPassword">Confirm new password</label>
          <input
            id="confirmNewPassword"
            name="confirmNewPassword"
            type="password"
            value={form.confirmNewPassword}
            onChange={handleChange}
            required
            className="input"
            minLength={6}
          />
        </div>
        {error && <div className="alert-error">{error}</div>}
        {success && <div className="success-banner">{success}</div>}
        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? 'Saving...' : 'Change password'}
        </button>
      </form>
    </div>
  );
}

