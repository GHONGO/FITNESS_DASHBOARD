import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

const ROLE_OPTIONS = ['user', 'instructor', 'admin'];

export default function DashboardAdmin() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [resetRequests, setResetRequests] = useState([]);
  const [healthStatus, setHealthStatus] = useState('unknown');
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState(null);
  const [processingResetId, setProcessingResetId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [usersRes, workoutsRes, dietsRes, healthRes, resetRes] = await Promise.all([
          api.get('/users'),
          api.get('/workouts'),
          api.get('/diets'),
          api.get('/health'),
          api.get('/auth/reset-requests'),
        ]);
        setUsers(usersRes.data.users || []);
        setWorkouts(workoutsRes.data.items || []);
        setDiets(dietsRes.data.items || []);
        setHealthStatus(healthRes.data.status || 'unknown');
        setResetRequests(resetRes.data.requests || []);
      } catch (err) {
        console.error(err);
        setError('Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = useMemo(() => {
    const rolesCount = users.reduce(
      (acc, current) => {
        acc[current.role] = (acc[current.role] || 0) + 1;
        return acc;
      },
      { user: 0, instructor: 0, admin: 0 }
    );
    return {
      totalUsers: users.length,
      usersCount: rolesCount.user || 0,
      instructorsCount: rolesCount.instructor || 0,
      adminsCount: rolesCount.admin || 0,
      workoutsCount: workouts.length,
      dietsCount: diets.length,
    };
  }, [users, workouts, diets]);

  const handleRoleChange = async (userId, role) => {
    setSavingUserId(userId);
    setError(null);
    try {
      const { data } = await api.patch(`/users/${userId}/role`, { role });
      setUsers((prev) => prev.map((item) => (item._id === userId ? data.user : item)));
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.error || 'Failed to update role');
    } finally {
      setSavingUserId(null);
    }
  };

  const handleResolveReset = async ({ requestId, password, action, notes }) => {
    setProcessingResetId(requestId);
    setError(null);
    try {
      if (action === 'complete') {
        await api.post(`/auth/reset-requests/${requestId}/complete`, { password, notes });
      } else {
        await api.post(`/auth/reset-requests/${requestId}/deny`, { notes });
      }
      const { data } = await api.get('/auth/reset-requests');
      setResetRequests(data.requests || []);
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.error || 'Failed to update reset request');
    } finally {
      setProcessingResetId(null);
    }
  };

  if (loading) {
    return <div className="loader-panel">Loading admin console...</div>;
  }

  return (
    <div className="page-content">
      <section className="section-card section-card--highlight">
        <div className="section-header">
          <h1 className="section-title">Admin Console — {user?.name}</h1>
          <p className="muted">Monitor platform health, manage user access, and oversee data at a glance.</p>
        </div>
        <div className="status-row">
          <StatusPill label="API health" status={healthStatus} tone="status" />
          <StatusPill label="Total users" status={stats.totalUsers} tone="neutral" />
          <StatusPill label="Workouts" status={stats.workoutsCount} tone="neutral" />
          <StatusPill label="Diet plans" status={stats.dietsCount} tone="neutral" />
        </div>
        {error && <div className="alert-error">{error}</div>}
      </section>

      <section className="section-card">
        <h2 className="card-heading">User Directory</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{item.email}</td>
                <td>
                  {item._id === user?._id ? (
                    <span>{item.role}</span>
                  ) : (
                    <select
                      value={item.role}
                      onChange={(event) => handleRoleChange(item._id, event.target.value)}
                      disabled={savingUserId === item._id}
                      className="select"
                    >
                      {ROLE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="section-card">
        <h2 className="card-heading">Role Distribution</h2>
        <div className="cards-grid">
          <MetricCard label="Users" value={stats.usersCount} />
          <MetricCard label="Instructors" value={stats.instructorsCount} />
          <MetricCard label="Admins" value={stats.adminsCount} />
        </div>
      </section>

      <section className="section-card">
        <h2 className="card-heading">Password Reset Requests</h2>
        {resetRequests.length === 0 ? (
          <p className="muted">No pending reset requests.</p>
        ) : (
          <div className="card-list">
            {resetRequests.map((request) => (
              <ResetRequestCard
                key={request._id}
                request={request}
                onResolve={handleResolveReset}
                busy={processingResetId === request._id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function StatusPill({ label, status, tone }) {
  let toneClass = 'status-pill--neutral';
  if (tone === 'status') {
    toneClass = status === 'ok' ? 'status-pill--ok' : 'status-pill--alert';
  }
  return (
    <span className={`status-pill ${toneClass}`}>
      {label}: {status}
    </span>
  );
}

function MetricCard({ label, value }) {
  return (
    <article className="metric-card">
      <div className="metric-card__label">{label}</div>
      <div className="metric-card__value">{value}</div>
    </article>
  );
}

function ResetRequestCard({ request, busy, onResolve }) {
  const [tempPassword, setTempPassword] = useState('');
  const [notes, setNotes] = useState('');
  const isPending = request.status === 'pending';

  return (
    <article className="card-list__item">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <div>
          <div className="card-list__item-title">{request.userId?.name || request.email}</div>
          <div className="card-list__item-subtitle">
            Requested {new Date(request.createdAt).toLocaleString()} · Status: {request.status}
          </div>
        </div>
        {request.status !== 'pending' && (
          <span className="muted">
            Resolved {request.resolvedAt ? new Date(request.resolvedAt).toLocaleString() : '—'}
          </span>
        )}
      </div>
      {request.status === 'completed' && request.adminId && (
        <p className="muted">Reset by {request.adminId.name}</p>
      )}
      {request.notes && <p className="muted">Notes: {request.notes}</p>}
      {isPending && (
        <div style={{ marginTop: 12, display: 'grid', gap: 12 }}>
          <div className="form-field">
            <label htmlFor={`tempPassword-${request._id}`}>Temporary password</label>
            <input
              id={`tempPassword-${request._id}`}
              type="text"
              className="input"
              value={tempPassword}
              onChange={(event) => setTempPassword(event.target.value)}
              placeholder="Provide the password you will share with the user"
            />
          </div>
          <div className="form-field">
            <label htmlFor={`notes-${request._id}`}>Notes for audit trail</label>
            <input
              id={`notes-${request._id}`}
              type="text"
              className="input"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional admin notes"
            />
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn--primary"
              disabled={busy || !tempPassword}
              onClick={() => onResolve({ requestId: request._id, password: tempPassword, notes, action: 'complete' })}
            >
              {busy ? 'Saving…' : 'Reset & notify user'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={busy}
              onClick={() => onResolve({ requestId: request._id, notes, action: 'deny' })}
            >
              {busy ? 'Updating…' : 'Deny request'}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
