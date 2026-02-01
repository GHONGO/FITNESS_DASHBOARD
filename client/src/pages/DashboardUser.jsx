import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api, getSocketBaseUrl } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';

const COMMUNITY_ROOM_ID = 'community-hub';

export default function DashboardUser() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [forumPosts, setForumPosts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const [workoutForm, setWorkoutForm] = useState({ title: '', scheduledFor: '' });
  const [dietForm, setDietForm] = useState({ title: '', dailyCalories: '', budgetPerWeek: '', mealsText: '' });
  const [recipeForm, setRecipeForm] = useState({ title: '', description: '', ingredientsText: '', stepsText: '' });
  const [forumForm, setForumForm] = useState({ title: '', content: '', tags: '' });
  const [chatInput, setChatInput] = useState('');

  const socketRef = useRef(null);
  const socketUrl = useMemo(() => getSocketBaseUrl(), []);

  useEffect(() => {
    const socket = io(socketUrl, { transports: ['websocket'] });
    socketRef.current = socket;
    socket.on('connect', () => {
      socket.emit('join', COMMUNITY_ROOM_ID);
    });
    socket.on('message', (message) => {
      setMessages((prev) => {
        if (message?._id && prev.some((item) => item._id === message._id)) return prev;
        return [...prev, message];
      });
    });
    return () => {
      socket.disconnect();
    };
  }, [socketUrl]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      try {
        const [profileRes, workoutsRes, dietsRes, recipesRes, forumRes, messagesRes] = await Promise.all([
          api.get('/users/profile'),
          api.get('/workouts'),
          api.get('/diets'),
          api.get('/recipes'),
          api.get('/forum/posts'),
          api.get(`/messages/${COMMUNITY_ROOM_ID}`),
        ]);
        setProfile(profileRes.data.user);
        setWorkouts(workoutsRes.data.items || []);
        setDiets(dietsRes.data.items || []);
        setRecipes(recipesRes.data.items || []);
        setForumPosts(forumRes.data.items || []);
        setMessages(messagesRes.data.items || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, []);

  const handleCreateWorkout = async (event) => {
    event.preventDefault();
    if (!workoutForm.title.trim()) return;
    try {
      const payload = { title: workoutForm.title.trim() };
      if (workoutForm.scheduledFor) payload.scheduledFor = workoutForm.scheduledFor;
      const { data } = await api.post('/workouts', payload);
      setWorkouts((prev) => [data.item, ...prev]);
      setWorkoutForm({ title: '', scheduledFor: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateDiet = async (event) => {
    event.preventDefault();
    if (!dietForm.title.trim()) return;
    try {
      const meals = dietForm.mealsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((name) => ({ name }));
      const payload = { title: dietForm.title.trim(), meals };
      if (dietForm.dailyCalories) payload.dailyCalories = Number(dietForm.dailyCalories);
      if (dietForm.budgetPerWeek) payload.budgetPerWeek = Number(dietForm.budgetPerWeek);
      const { data } = await api.post('/diets', payload);
      setDiets((prev) => [data.item, ...prev]);
      setDietForm({ title: '', dailyCalories: '', budgetPerWeek: '', mealsText: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreateRecipe = async (event) => {
    event.preventDefault();
    if (!recipeForm.title.trim()) return;
    try {
      const payload = {
        title: recipeForm.title.trim(),
        description: recipeForm.description.trim(),
        ingredients: recipeForm.ingredientsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        steps: recipeForm.stepsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      };
      const { data } = await api.post('/recipes', payload);
      setRecipes((prev) => [data.item, ...prev]);
      setRecipeForm({ title: '', description: '', ingredientsText: '', stepsText: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleCreatePost = async (event) => {
    event.preventDefault();
    if (!forumForm.title.trim() || !forumForm.content.trim()) return;
    try {
      const payload = {
        title: forumForm.title.trim(),
        content: forumForm.content.trim(),
        tags: forumForm.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      };
      const { data } = await api.post('/forum/posts', payload);
      setForumPosts((prev) => [data.item, ...prev]);
      setForumForm({ title: '', content: '', tags: '' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    try {
      const { data } = await api.post(`/messages/${COMMUNITY_ROOM_ID}`, { content: trimmed });
      setMessages((prev) => {
        if (data.item?._id && prev.some((item) => item._id === data.item._id)) return prev;
        return [...prev, data.item];
      });
      if (socketRef.current) {
        socketRef.current.emit('message', { roomId: COMMUNITY_ROOM_ID, message: data.item });
      }
      setChatInput('');
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return <div className="loader-panel">Loading your dashboard...</div>;
  }

  return (
    <div className="page-content">
      <section className="section-card section-card--highlight">
        <div className="section-header">
          <h1 className="section-title">Welcome back, {user?.name}</h1>
          <p className="muted">You are signed in as {user?.role}</p>
        </div>
        <div className="cards-grid">
          <SummaryCard title="Workouts" value={workouts.length} subtitle="Created plans" />
          <SummaryCard title="Diet Plans" value={diets.length} subtitle="Budget-aware fuel" />
          <SummaryCard title="Recipes" value={recipes.length} subtitle="Shared ideas" />
          <SummaryCard title="Forum Posts" value={forumPosts.length} subtitle="Community voice" />
        </div>
      </section>

      <section className="section-card">
        <div className="tabs">
          {['overview', 'workouts', 'diets', 'recipes', 'community', 'chat'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`tab ${activeTab === tab ? 'tab--active' : ''}`}
            >
              {tab.toUpperCase()}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <Overview profile={profile} workouts={workouts} diets={diets} recipes={recipes} />
        )}
        {activeTab === 'workouts' && (
          <WorkoutsSection
            workouts={workouts}
            workoutForm={workoutForm}
            setWorkoutForm={setWorkoutForm}
            handleCreateWorkout={handleCreateWorkout}
          />
        )}
        {activeTab === 'diets' && (
          <DietSection
            diets={diets}
            dietForm={dietForm}
            setDietForm={setDietForm}
            handleCreateDiet={handleCreateDiet}
          />
        )}
        {activeTab === 'recipes' && (
          <RecipesSection
            recipes={recipes}
            recipeForm={recipeForm}
            setRecipeForm={setRecipeForm}
            handleCreateRecipe={handleCreateRecipe}
          />
        )}
        {activeTab === 'community' && (
          <ForumSection
            forumPosts={forumPosts}
            forumForm={forumForm}
            setForumForm={setForumForm}
            handleCreatePost={handleCreatePost}
          />
        )}
        {activeTab === 'chat' && (
          <ChatSection
            messages={messages}
            chatInput={chatInput}
            setChatInput={setChatInput}
            handleSendMessage={handleSendMessage}
            currentUserId={user?._id}
          />
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value, subtitle }) {
  return (
    <article className="card card--metric">
      <span className="card__title">{title}</span>
      <span className="card__value">{value}</span>
      <span className="card__subtitle">{subtitle}</span>
    </article>
  );
}

function Overview({ profile, workouts, diets, recipes }) {
  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Profile</h2>
        <p>Email: {profile?.email}</p>
        {profile?.goal && <p>Primary goal: {profile.goal}</p>}
        {profile?.budgetPerWeek && <p>Budget / week: ${profile.budgetPerWeek}</p>}
      </article>
      <article className="card">
        <h2 className="card-heading">Latest Workout</h2>
        {workouts.length === 0 ? (
          <p className="muted">No workouts yet. Create one to start your program.</p>
        ) : (
          <CardListItem
            title={workouts[0].title}
            description={workouts[0].scheduledFor && `Scheduled for ${formatDate(workouts[0].scheduledFor)}`}
          />
        )}
      </article>
      <article className="card">
        <h2 className="card-heading">Latest Diet Plan</h2>
        {diets.length === 0 ? (
          <p className="muted">No diet plans yet.</p>
        ) : (
          <CardListItem
            title={diets[0].title}
            description={diets[0].dailyCalories ? `${diets[0].dailyCalories} kcal/day` : 'Custom plan'}
          />
        )}
      </article>
      <article className="card">
        <h2 className="card-heading">Latest Recipe</h2>
        {recipes.length === 0 ? (
          <p className="muted">No recipes shared yet.</p>
        ) : (
          <CardListItem title={recipes[0].title} description={recipes[0].description} />
        )}
      </article>
    </div>
  );
}

function WorkoutsSection({ workouts, workoutForm, setWorkoutForm, handleCreateWorkout }) {
  const handleChange = (event) => {
    const { name, value } = event.target;
    setWorkoutForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Create Workout</h2>
        <form onSubmit={handleCreateWorkout} className="form">
          <div className="form-field">
            <label htmlFor="workoutTitle">Title</label>
            <input
              id="workoutTitle"
              name="title"
              value={workoutForm.title}
              onChange={handleChange}
              required
              className="input"
              placeholder="Push day · Strength"
            />
          </div>
          <div className="form-field">
            <label htmlFor="scheduledFor">Scheduled for</label>
            <input
              id="scheduledFor"
              name="scheduledFor"
              type="date"
              value={workoutForm.scheduledFor}
              onChange={handleChange}
              className="input"
            />
          </div>
          <button type="submit" className="btn btn--primary">
            Add Workout
          </button>
        </form>
      </article>
      <article className="card">
        <h2 className="card-heading">Your Workouts</h2>
        {workouts.length === 0 ? (
          <p className="muted">No workouts yet.</p>
        ) : (
          <div className="card-list">
            {workouts.map((workout) => (
              <CardListItem
                key={workout._id}
                title={workout.title}
                description={workout.scheduledFor ? `Scheduled: ${formatDate(workout.scheduledFor)}` : 'On-demand'}
              />
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

function DietSection({ diets, dietForm, setDietForm, handleCreateDiet }) {
  const handleChange = (event) => {
    const { name, value } = event.target;
    setDietForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Create Diet Plan</h2>
        <form onSubmit={handleCreateDiet} className="form">
          <div className="form-field">
            <label htmlFor="dietTitle">Title</label>
            <input
              id="dietTitle"
              name="title"
              value={dietForm.title}
              onChange={handleChange}
              required
              className="input"
              placeholder="Lean bulk · 2800 kcal"
            />
          </div>
          <div className="form-field">
            <label htmlFor="dailyCalories">Daily Calories</label>
            <input
              id="dailyCalories"
              name="dailyCalories"
              type="number"
              value={dietForm.dailyCalories}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 2400"
            />
          </div>
          <div className="form-field">
            <label htmlFor="budgetPerWeek">Budget per week (USD)</label>
            <input
              id="budgetPerWeek"
              name="budgetPerWeek"
              type="number"
              value={dietForm.budgetPerWeek}
              onChange={handleChange}
              className="input"
              placeholder="e.g. 55"
            />
          </div>
          <div className="form-field">
            <label htmlFor="mealsText">Meals (one per line)</label>
            <textarea
              id="mealsText"
              name="mealsText"
              rows={4}
              value={dietForm.mealsText}
              onChange={handleChange}
              className="textarea"
              placeholder="Breakfast – oats and berries&#10;Lunch – grilled chicken salad"
            />
          </div>
          <button type="submit" className="btn btn--primary">
            Add Diet Plan
          </button>
        </form>
      </article>
      <article className="card">
        <h2 className="card-heading">Your Diet Plans</h2>
        {diets.length === 0 ? (
          <p className="muted">No diet plans yet.</p>
        ) : (
          <div className="card-list">
            {diets.map((diet) => (
              <article key={diet._id} className="card-list__item">
                <div className="card-list__item-title">{diet.title}</div>
                <div className="card-list__item-subtitle">
                  {diet.dailyCalories ? `${diet.dailyCalories} kcal/day` : 'Custom target'} ·{' '}
                  {diet.budgetPerWeek ? `$${diet.budgetPerWeek} weekly budget` : 'Flexible budget'}
                </div>
                {diet.meals?.length ? (
                  <ul className="muted">
                    {diet.meals.map((meal, index) => (
                      <li key={meal._id || `${diet._id}-meal-${index}`}>{meal.name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No meals documented yet.</p>
                )}
              </article>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

function RecipesSection({ recipes, recipeForm, setRecipeForm, handleCreateRecipe }) {
  const handleChange = (event) => {
    const { name, value } = event.target;
    setRecipeForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Share a Recipe</h2>
        <form onSubmit={handleCreateRecipe} className="form">
          <div className="form-field">
            <label htmlFor="recipeTitle">Title</label>
            <input
              id="recipeTitle"
              name="title"
              value={recipeForm.title}
              onChange={handleChange}
              required
              className="input"
              placeholder="Smoky turkey chili"
            />
          </div>
          <div className="form-field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={recipeForm.description}
              onChange={handleChange}
              className="textarea"
              placeholder="High-protein comfort bowl for rest days."
            />
          </div>
          <div className="form-field">
            <label htmlFor="ingredientsText">Ingredients (one per line)</label>
            <textarea
              id="ingredientsText"
              name="ingredientsText"
              rows={4}
              value={recipeForm.ingredientsText}
              onChange={handleChange}
              className="textarea"
            />
          </div>
          <div className="form-field">
            <label htmlFor="stepsText">Steps (one per line)</label>
            <textarea
              id="stepsText"
              name="stepsText"
              rows={4}
              value={recipeForm.stepsText}
              onChange={handleChange}
              className="textarea"
            />
          </div>
          <button type="submit" className="btn btn--primary">
            Publish Recipe
          </button>
        </form>
      </article>
      <article className="card">
        <h2 className="card-heading">Community Recipes</h2>
        {recipes.length === 0 ? (
          <p className="muted">No recipes to show yet.</p>
        ) : (
          <div className="card-list">
            {recipes.map((recipe) => (
              <article key={recipe._id} className="card-list__item">
                <div className="card-list__item-title">{recipe.title}</div>
                {recipe.description && <p className="card-list__item-subtitle">{recipe.description}</p>}
                {recipe.ingredients?.length ? (
                  <div>
                    <strong>Ingredients</strong>
                    <ul className="muted">
                      {recipe.ingredients.map((ingredient, index) => (
                        <li key={`${recipe._id}-ing-${index}`}>{ingredient}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {recipe.steps?.length ? (
                  <div>
                    <strong>Steps</strong>
                    <ol className="muted">
                      {recipe.steps.map((step, index) => (
                        <li key={`${recipe._id}-step-${index}`}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

function ForumSection({ forumPosts, forumForm, setForumForm, handleCreatePost }) {
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForumForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Start a Discussion</h2>
        <form onSubmit={handleCreatePost} className="form">
          <div className="form-field">
            <label htmlFor="forumTitle">Title</label>
            <input
              id="forumTitle"
              name="title"
              value={forumForm.title}
              onChange={handleChange}
              required
              className="input"
              placeholder="Tips for morning training?"
            />
          </div>
          <div className="form-field">
            <label htmlFor="forumContent">Content</label>
            <textarea
              id="forumContent"
              name="content"
              rows={5}
              value={forumForm.content}
              onChange={handleChange}
              required
              className="textarea"
            />
          </div>
          <div className="form-field">
            <label htmlFor="forumTags">Tags (comma separated)</label>
            <input
              id="forumTags"
              name="tags"
              value={forumForm.tags}
              onChange={handleChange}
              className="input"
              placeholder="strength, nutrition"
            />
          </div>
          <button type="submit" className="btn btn--primary">
            Publish Post
          </button>
        </form>
      </article>
      <article className="card">
        <h2 className="card-heading">Community Discussions</h2>
        {forumPosts.length === 0 ? (
          <p className="muted">No posts yet. Be the first to start a conversation.</p>
        ) : (
          <div className="card-list">
            {forumPosts.map((post) => (
              <article key={post._id} className="card-list__item">
                <div className="card-list__item-title">{post.title}</div>
                <p>{post.content}</p>
                {post.tags?.length ? (
                  <div className="tag-group">
                    {post.tags.map((tag, index) => (
                      <span key={`${post._id}-tag-${index}`} className="tag">
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

function ChatSection({ messages, chatInput, setChatInput, handleSendMessage, currentUserId }) {
  return (
    <div className="grid-two">
      <article className="card">
        <h2 className="card-heading">Community Chat</h2>
        <div className="chat-window">
          {messages.length === 0 ? (
            <p className="muted">No messages yet. Say hello!</p>
          ) : (
            messages.map((message) => (
              <div key={message._id} className="chat-message">
                <div className="chat-message__meta">{labelForMessageAuthor(message.fromUserId, currentUserId)}</div>
                <div>{message.content}</div>
                <small className="muted">{formatDate(message.createdAt)}</small>
              </div>
            ))
          )}
        </div>
        <form onSubmit={handleSendMessage} className="chat-form">
          <input
            type="text"
            value={chatInput}
            onChange={(event) => setChatInput(event.target.value)}
            placeholder="Share a quick update..."
            className="input chat-input"
          />
          <button type="submit" className="btn btn--primary">
            Send
          </button>
        </form>
      </article>
    </div>
  );
}

function CardListItem({ title, description }) {
  return (
    <article className="card-list__item">
      <div className="card-list__item-title">{title}</div>
      {description && <div className="card-list__item-subtitle">{description}</div>}
    </article>
  );
}

function formatDate(date) {
  if (!date) return '';
  return new Date(date).toLocaleString();
}

function labelForMessageAuthor(messageUserId, currentUserId) {
  if (!messageUserId) return 'System';
  if (currentUserId && messageUserId === currentUserId) return 'You';
  return `User ${String(messageUserId).slice(-4)}`;
}
