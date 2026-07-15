"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { apiFetch, ApiError } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";
import type { Task, TaskPayload } from "@/lib/tasks";

type FilterMode = "all" | "active" | "completed";

const EMPTY_TASK_FORM: TaskPayload = {
  title: "",
  description: "",
  completed: false,
};

export function DashboardShell() {
  const router = useRouter();
  const { token, user, logout, refreshProfile } = useAuth();
  const [profile, setProfile] = useState<AuthUser | null>(user);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [isTasksLoading, setIsTasksLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [taskForm, setTaskForm] = useState<TaskPayload>(EMPTY_TASK_FORM);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const deferredSearchQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    let isActive = true;

    const loadProfile = async () => {
      if (!token) {
        return;
      }

      setIsProfileLoading(true);
      setError(null);

      try {
        const me = await apiFetch<AuthUser>("/auth/me", {
          method: "GET",
          token,
        });

        if (isActive) {
          setProfile(me);
          await refreshProfile();
        }
      } catch (loadError) {
        if (loadError instanceof ApiError && loadError.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        if (isActive) {
          setError("We couldn't load your profile right now.");
        }
      } finally {
        if (isActive) {
          setIsProfileLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isActive = false;
    };
  }, [logout, refreshProfile, router, token]);

  useEffect(() => {
    let isActive = true;

    const loadTasks = async () => {
      if (!token) {
        return;
      }

      setIsTasksLoading(true);

      try {
        const nextTasks = await apiFetch<Task[]>("/tasks", {
          method: "GET",
          token,
        });

        if (isActive) {
          setTasks(nextTasks);
        }
      } catch (loadError) {
        if (loadError instanceof ApiError && loadError.status === 401) {
          logout();
          router.replace("/login");
          return;
        }

        if (isActive) {
          setError("We couldn't load your tasks right now.");
        }
      } finally {
        if (isActive) {
          setIsTasksLoading(false);
        }
      }
    };

    void loadTasks();

    return () => {
      isActive = false;
    };
  }, [logout, router, token]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const resetTaskForm = () => {
    setTaskForm(EMPTY_TASK_FORM);
    setEditingTaskId(null);
  };

  const handleTaskSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      const payload: TaskPayload = {
        title: taskForm.title,
        description: taskForm.description,
        completed: taskForm.completed,
      };

      if (editingTaskId === null) {
        const createdTask = await apiFetch<Task>("/tasks", {
          method: "POST",
          token,
          body: JSON.stringify(payload),
        });
        setTasks((currentTasks) => [createdTask, ...currentTasks]);
      } else {
        const updatedTask = await apiFetch<Task>(`/tasks/${editingTaskId}`, {
          method: "PUT",
          token,
          body: JSON.stringify(payload),
        });
        setTasks((currentTasks) =>
          currentTasks.map((task) =>
            task.id === updatedTask.id ? updatedTask : task,
          ),
        );
      }

      resetTaskForm();
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 401) {
        logout();
        router.replace("/login");
        return;
      }

      if (saveError instanceof ApiError) {
        setError(saveError.message);
      } else {
        setError("We couldn't save that task.");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title,
      description: task.description ?? "",
      completed: task.completed,
    });
  };

  const handleToggleTask = async (task: Task) => {
    if (!token) {
      return;
    }

    try {
      const updatedTask = await apiFetch<Task>(`/tasks/${task.id}`, {
        method: "PUT",
        token,
        body: JSON.stringify({
          title: task.title,
          description: task.description ?? "",
          completed: !task.completed,
        } satisfies TaskPayload),
      });

      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === updatedTask.id ? updatedTask : currentTask,
        ),
      );

      if (editingTaskId === task.id) {
        setTaskForm((currentForm) => ({
          ...currentForm,
          completed: updatedTask.completed,
        }));
      }
    } catch (toggleError) {
      if (toggleError instanceof ApiError && toggleError.status === 401) {
        logout();
        router.replace("/login");
        return;
      }

      setError("We couldn't update that task.");
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!token) {
      return;
    }

    try {
      await apiFetch<void>(`/tasks/${taskId}`, {
        method: "DELETE",
        token,
      });

      setTasks((currentTasks) =>
        currentTasks.filter((task) => task.id !== taskId),
      );

      if (editingTaskId === taskId) {
        resetTaskForm();
      }
    } catch (deleteError) {
      if (deleteError instanceof ApiError && deleteError.status === 401) {
        logout();
        router.replace("/login");
        return;
      }

      setError("We couldn't delete that task.");
    }
  };

  const normalizedSearch = deferredSearchQuery.trim().toLowerCase();
  const filteredTasks = tasks.filter((task) => {
    const matchesFilter =
      filterMode === "all" ||
      (filterMode === "active" && !task.completed) ||
      (filterMode === "completed" && task.completed);

    const matchesSearch =
      normalizedSearch.length === 0 ||
      task.title.toLowerCase().includes(normalizedSearch) ||
      (task.description ?? "").toLowerCase().includes(normalizedSearch);

    return matchesFilter && matchesSearch;
  });

  const taskCounts = {
    total: tasks.length,
    active: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
  };

  return (
    <main className="dashboard-shell">
      <section className="dashboard-panel">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow">Protected dashboard</p>
            <h1>Welcome back{profile ? `, ${profile.name}` : ""}.</h1>
            <p className="dashboard-copy">
              Your workspace is now connected to the Spring Boot task API, so
              you can create, update, complete, search, and remove your own
              tasks from one place.
            </p>
          </div>

          <button className="ghost-button" onClick={handleLogout} type="button">
            Logout
          </button>
        </header>

        <div className="dashboard-grid">
          <article className="dashboard-card">
            <span>Session</span>
            <strong>{token ? "Authenticated" : "Signed out"}</strong>
            <p>
              JWT auth is stored client-side so protected pages can reuse your
              session between refreshes.
            </p>
          </article>

          <article className="dashboard-card">
            <span>Profile</span>
            <strong>{profile?.email ?? "Loading profile"}</strong>
            <p>
              {isProfileLoading
                ? "Refreshing your account details from /api/auth/me."
                : "Your profile comes directly from the protected backend endpoint."}
            </p>
          </article>

          <article className="dashboard-card">
            <span>Tasks</span>
            <strong>{taskCounts.total} total tasks</strong>
            <p>
              {taskCounts.active} active and {taskCounts.completed} completed
              tasks are currently in your personal workspace.
            </p>
          </article>
        </div>

        <section className="workspace-grid">
          <section className="task-editor">
            <div className="section-header">
              <div>
                <p className="eyebrow">
                  {editingTaskId === null ? "Create task" : "Edit task"}
                </p>
                <h2>
                  {editingTaskId === null
                    ? "Capture your next task."
                    : "Update your selected task."}
                </h2>
              </div>
              {editingTaskId !== null ? (
                <button
                  className="ghost-button"
                  onClick={resetTaskForm}
                  type="button"
                >
                  Cancel edit
                </button>
              ) : null}
            </div>

            <form className="auth-form" onSubmit={handleTaskSubmit}>
              <label className="field">
                <span>Title</span>
                <input
                  maxLength={150}
                  onChange={(event) =>
                    setTaskForm((currentForm) => ({
                      ...currentForm,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Finish the API docs"
                  required
                  value={taskForm.title}
                />
              </label>

              <label className="field">
                <span>Description</span>
                <textarea
                  className="field-textarea"
                  maxLength={1000}
                  onChange={(event) =>
                    setTaskForm((currentForm) => ({
                      ...currentForm,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Add supporting notes or a short checklist"
                  rows={5}
                  value={taskForm.description}
                />
              </label>

              <label className="checkbox-row">
                <input
                  checked={taskForm.completed}
                  onChange={(event) =>
                    setTaskForm((currentForm) => ({
                      ...currentForm,
                      completed: event.target.checked,
                    }))
                  }
                  type="checkbox"
                />
                <span>Mark as completed</span>
              </label>

              <button className="primary-button" disabled={isSaving} type="submit">
                {isSaving
                  ? editingTaskId === null
                    ? "Saving task..."
                    : "Updating task..."
                  : editingTaskId === null
                    ? "Create task"
                    : "Update task"}
              </button>
            </form>
          </section>

          <section className="task-list-panel">
            <div className="section-header">
              <div>
                <p className="eyebrow">Task list</p>
                <h2>Your personal workspace.</h2>
              </div>
            </div>

            <div className="toolbar">
              <label className="search-field">
                <span>Search</span>
                <input
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search title or description"
                  value={searchQuery}
                />
              </label>

              <div className="filter-group">
                {(["all", "active", "completed"] as const).map((mode) => (
                  <button
                    key={mode}
                    className={
                      filterMode === mode ? "filter-pill active" : "filter-pill"
                    }
                    onClick={() => setFilterMode(mode)}
                    type="button"
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {isTasksLoading ? (
              <p className="empty-state">Loading your tasks...</p>
            ) : filteredTasks.length === 0 ? (
              <p className="empty-state">
                {tasks.length === 0
                  ? "You don't have any tasks yet. Create your first one from the form."
                  : "No tasks match your current search or filter."}
              </p>
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => (
                  <article
                    className={task.completed ? "task-item completed" : "task-item"}
                    key={task.id}
                  >
                    <div className="task-item-main">
                      <label className="task-checkbox">
                        <input
                          checked={task.completed}
                          onChange={() => void handleToggleTask(task)}
                          type="checkbox"
                        />
                        <span />
                      </label>

                      <div className="task-copy">
                        <h3>{task.title}</h3>
                        <p>{task.description || "No description added."}</p>
                        <small>
                          Updated {new Date(task.updatedAt).toLocaleString()}
                        </small>
                      </div>
                    </div>

                    <div className="task-actions">
                      <button
                        className="secondary-button"
                        onClick={() => handleEditTask(task)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="ghost-button"
                        onClick={() => void handleDeleteTask(task.id)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>

        {error ? <p className="form-error">{error}</p> : null}
      </section>
    </main>
  );
}
