import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

export default function DashboardInstructor() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [forumPosts, setForumPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingPlans, setLoadingPlans] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [usersRes, forumRes] = await Promise.all([api.get('/users'), api.get('/forum/posts')]);
        const fetchedUsers = usersRes.data.users || [];
        setUsers(fetchedUsers);
        setForumPosts(forumRes.data.items || []);
        const firstClient = fetchedUsers.find((item) => item.role === 'user');
        setSelectedUserId(firstClient?._id || null);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedUserId) {
      setWorkouts([]);
      setDiets([]);
      return;
    }
    const loadPlans = async () => {
      setLoadingPlans(true);
      try {
        const query = `?userId=${selectedUserId}`;
        const [workoutsRes, dietsRes] = await Promise.all([api.get(`/workouts${query}`), api.get(`/diets${query}`)]);
        setWorkouts(workoutsRes.data.items || []);
        setDiets(dietsRes.data.items || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingPlans(false);
      }
    };
    loadPlans();
  }, [selectedUserId]);

  const clients = useMemo(() => users.filter((item) => item.role === 'user'), [users]);
  const instructors = useMemo(() => users.filter((item) => item.role === 'instructor'), [users]);

  if (loading) {
    return <div className="loader-panel">Loading instructor workspace...</div>;
  }

  return (
    <div className="page-content">
      <section className="section-card section-card--highlight">
        <div className="section-header">
          <h1 className="section-title">Coach {user?.name}</h1>
          <p className="muted">Review client progress, assign new programming, and keep the community engaged.</p>
        </div>
        <div className="cards-grid">
          <MetricCard label="Active clients" value={clients.length} />
          <MetricCard label="Coaching staff" value={instructors.length + 1} />
          <MetricCard label="Forum threads" value={forumPosts.length} />
        </div>
      </section>

      <section className="section-card">
        <div className="split-layout">
          <aside className="card roster-card">
            <h2 className="card-heading">Client roster</h2>
            {clients.length === 0 ? (
              <p className="muted">No clients assigned yet.</p>
            ) : (
              <div className="roster-list">
                {clients.map((client) => (
                  <button
                    key={client._id}
                    type="button"
                    onClick={() => setSelectedUserId(client._id)}
                    className={`roster-item ${selectedUserId === client._id ? 'roster-item--active' : ''}`}
                  >
                    <span className="roster-item__name">{client.name}</span>
                    <span className="roster-item__email">{client.email}</span>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div className="grid-two">
            {!selectedUserId ? (
              <article className="card">
                <h2 className="card-heading">Select a client</h2>
                <p className="muted">Choose a client from the roster to review their plans.</p>
              </article>
            ) : (
              <>
                <article className="card">
                  <h2 className="card-heading">Training overview</h2>
                  {loadingPlans ? (
                    <p className="muted">Loading plans...</p>
                  ) : workouts.length === 0 ? (
                    <p className="muted">No workouts on record for this client.</p>
                  ) : (
                    <ul className="muted">
                      {workouts.map((workout) => (
                        <li key={workout._id}>
                          <strong>{workout.title}</strong>
                          {workout.scheduledFor && (
                            <span> · {new Date(workout.scheduledFor).toLocaleDateString()}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
                <article className="card">
                  <h2 className="card-heading">Nutrition overview</h2>
                  {loadingPlans ? (
                    <p className="muted">Loading plans...</p>
                  ) : diets.length === 0 ? (
                    <p className="muted">No diet plans on record.</p>
                  ) : (
                    <ul className="muted">
                      {diets.map((diet) => (
                        <li key={diet._id}>
                          <strong>{diet.title}</strong>
                          {diet.dailyCalories && <span> – {diet.dailyCalories} kcal/day</span>}
                          {diet.budgetPerWeek && <span> · ${diet.budgetPerWeek} weekly</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </>
            )}

            <article className="card">
              <h2 className="card-heading">Community pulse</h2>
              {forumPosts.length === 0 ? (
                <p className="muted">No forum activity yet.</p>
              ) : (
                forumPosts.slice(0, 5).map((post) => (
                  <div key={post._id} className="forum-snippet">
                    <strong>{post.title}</strong>
                    <p className="muted">{post.content}</p>
                    {post.tags?.length ? (
                      <div className="tag-group">
                        {post.tags.map((tag, index) => (
                          <span key={`${post._id}-tag-${index}`} className="tag">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </article>
          </div>
        </div>
      </section>
    </div>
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
