import { useEffect, useMemo, useState } from "react";
import { Check, CheckCheck, Circle, ListTodo, Plus, Sparkles, Trash2 } from "lucide-react";

const filters = ["All", "Active", "Completed"];

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Something went wrong. Please try again.");
  }
  return response.status === 204 ? null : response.json();
}

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    request("/api/todos")
      .then(setTodos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const completedCount = todos.filter((todo) => todo.completed).length;
  const activeCount = todos.length - completedCount;
  const visibleTodos = useMemo(
    () =>
      todos.filter((todo) => {
        if (filter === "Active") return !todo.completed;
        if (filter === "Completed") return todo.completed;
        return true;
      }),
    [todos, filter],
  );

  async function addTodo(event) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    setError("");
    try {
      const todo = await request("/api/todos", {
        method: "POST",
        body: JSON.stringify({ title: cleanTitle }),
      });
      setTodos((current) => [todo, ...current]);
      setTitle("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleTodo(todo) {
    setError("");
    try {
      const updated = await request(`/api/todos/${todo.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !todo.completed }),
      });
      setTodos((current) => current.map((item) => (item.id === todo.id ? updated : item)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeTodo(todo) {
    setError("");
    try {
      await request(`/api/todos/${todo.id}`, { method: "DELETE" });
      setTodos((current) => current.filter((item) => item.id !== todo.id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Daylight home">
          <span className="brand-mark"><Sparkles size={19} strokeWidth={2.2} /></span>
          <span>daylight<span className="brand-period">.</span></span>
        </a>
        <span className="top-note"><span className="status-dot" /> A little progress, every day</span>
      </header>

      <section className="todo-card" aria-labelledby="page-title">
        <div className="intro">
          <div className="eyebrow"><span className="eyebrow-line" /> YOUR PERSONAL SPACE</div>
          <h1 id="page-title">Make room for<br /><span>what matters.</span></h1>
          <p className="subtitle">One thing at a time. You’ve got this.</p>
        </div>

        <div className="progress-panel">
          <div className="progress-copy">
            <div className="progress-icon"><CheckCheck size={18} /></div>
            <div>
              <p className="progress-title">{completedCount ? "Look at you go!" : "A fresh start"}</p>
              <p className="progress-subtitle">
                {todos.length === 0
                  ? "Add your first task to get moving"
                  : `${completedCount} of ${todos.length} tasks completed`}
              </p>
            </div>
          </div>
          <div className="progress-track" aria-label={`${completedCount} of ${todos.length} tasks completed`}>
            <span style={{ width: `${todos.length ? (completedCount / todos.length) * 100 : 0}%` }} />
          </div>
        </div>

        <form className="add-form" onSubmit={addTodo}>
          <label className="sr-only" htmlFor="new-todo">Add a task</label>
          <input
            id="new-todo"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What would you like to get done?"
            maxLength={200}
          />
          <button type="submit" className="add-button" disabled={!title.trim()}>
            <Plus size={18} strokeWidth={2.5} /><span>Add task</span>
          </button>
        </form>

        {error && <p className="error-message" role="alert">{error}</p>}

        <div className="list-heading">
          <div className="list-title"><ListTodo size={17} /><h2>Your tasks</h2><span className="task-count">{activeCount}</span></div>
          <div className="filters" aria-label="Filter tasks">
            {filters.map((item) => (
              <button
                type="button"
                key={item}
                className={filter === item ? "filter active" : "filter"}
                onClick={() => setFilter(item)}
                aria-pressed={filter === item}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="todo-list">
          {loading ? (
            <div className="empty-state"><span className="loader" />Loading your tasks…</div>
          ) : visibleTodos.length ? (
            visibleTodos.map((todo) => (
              <article className={`todo-item${todo.completed ? " is-complete" : ""}`} key={todo.id}>
                <button
                  type="button"
                  className="check-button"
                  onClick={() => toggleTodo(todo)}
                  aria-label={todo.completed ? `Mark ${todo.title} active` : `Complete ${todo.title}`}
                >
                  {todo.completed ? <span className="checked"><Check size={14} strokeWidth={3} /></span> : <Circle size={20} />}
                </button>
                <span className="todo-text">{todo.title}</span>
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => removeTodo(todo)}
                  aria-label={`Delete ${todo.title}`}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))
          ) : (
            <div className="empty-state">
              <span className="empty-icon"><CheckCheck size={21} /></span>
              <span>{filter === "All" ? "Your list is clear. Add a task to get started." : `No ${filter.toLowerCase()} tasks right now.`}</span>
            </div>
          )}
        </div>
        <footer className="card-footer">
          <span><span className="footer-sparkle">✦</span> Keep showing up for yourself.</span>
          <span>{activeCount} {activeCount === 1 ? "task" : "tasks"} to go</span>
        </footer>
      </section>
      <p className="page-caption">Small steps still move you forward.</p>
    </main>
  );
}
