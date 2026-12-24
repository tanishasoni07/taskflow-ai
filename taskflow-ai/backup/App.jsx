
import { useEffect, useState } from "react";
import {
  Zap,
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  Users,
  GanttChart,
  Target,
  Sparkles,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  Plus,
  CalendarDays,
  ArrowRight,
  Check,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  getTasks,
  createTask as saveTask,
  updateTask as saveTaskUpdate,
  deleteTask as removeTask,
} from "./api/tasks";
import {
  getProjects,
  createProject as saveProject,
  updateProject as saveProjectUpdate,
  deleteProject as removeProject,
} from "./api/projects";
import "./index.css";

const statuses = ["To Do", "In Progress", "Review", "Done"];

function formatDate(date) {
  if (!date) return "No date";

  if (/^[A-Za-z]{3}\s+\d{1,2}$/.test(date)) {
    return date;
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return parsed.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
  });
}

export default function App() {
  const [dark, setDark] = useState(() => {
    return localStorage.getItem("taskflow-theme") === "dark";
  });

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectLoading, setProjectLoading] = useState(true);
  const [projectModal, setProjectModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectStartDate, setProjectStartDate] = useState("");
  const [projectDueDate, setProjectDueDate] = useState("");
  const [projectSaving, setProjectSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("Website Redesign");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("To Do");
  const [dueDate, setDueDate] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    getTasks()
      .then((data) => {
        if (active) {
          setTasks(data);
          setApiError("");
        }
      })
      .catch((error) => {
        if (active) {
          setApiError(
            error.message || "Could not connect to the backend."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getProjects()
      .then((data) => {
        if (!active) return;
        setProjects(data);
        setApiError("");
        if (data.length > 0) {
          setProject((current) => data.some((item) => item.name === current) ? current : data[0].name);
        }
      })
      .catch((error) => {
        if (active) setApiError(error.message || "Could not load projects.");
      })
      .finally(() => {
        if (active) setProjectLoading(false);
      });
    return () => { active = false; };
  }, []);

  const createProject = async (event) => {
    event.preventDefault();
    if (!projectName.trim() || projectSaving) return;
    setProjectSaving(true);
    try {
      const saved = await saveProject({
        name: projectName.trim(),
        description: projectDescription.trim(),
        startDate: projectStartDate || "",
        dueDate: projectDueDate || "",
        color: ["purple", "blue", "orange"][projects.length % 3],
        icon: ["✳", "◈", "⌘"][projects.length % 3],
      });
      setProjects((current) => [...current, saved]);
      setProject(saved.name);
      setProjectName("");
      setProjectDescription("");
      setProjectStartDate("");
      setProjectDueDate("");
      setProjectModal(false);
      notify("Project saved to MySQL!");
    } catch (error) {
      notify(error.message || "Could not create project.");
    } finally {
      setProjectSaving(false);
    }
  };

  const editProject = async (item) => {
    const name = window.prompt("Project name:", item.name);
    if (name === null || !name.trim()) return;
    const description = window.prompt("Project description:", item.description || "");
    if (description === null) return;
    const startDate = window.prompt("Start date (YYYY-MM-DD, optional):", item.startDate || "");
    if (startDate === null) return;
    const dueDate = window.prompt("Due date (YYYY-MM-DD, optional):", item.dueDate || "");
    if (dueDate === null) return;
    try {
      const saved = await saveProjectUpdate(item.id, {
        name: name.trim(),
        description: description.trim(),
        startDate: startDate.trim(),
        dueDate: dueDate.trim(),
        color: item.color || "purple",
        icon: item.icon || "✳",
      });
      setProjects((current) => current.map((p) => p.id === item.id ? saved : p));
      setTasks((current) => current.map((task) => task.project === item.name ? { ...task, project: saved.name } : task));
      if (project === item.name) setProject(saved.name);
      notify("Project updated!");
    } catch (error) {
      notify(error.message || "Could not update project.");
    }
  };

  const deleteProject = async (item) => {
    if (!window.confirm(`Delete project "${item.name}"? Projects with tasks cannot be deleted.`)) return;
    try {
      await removeProject(item.id);
      setProjects((current) => current.filter((p) => p.id !== item.id));
      if (project === item.name) {
        const next = projects.find((p) => p.id !== item.id);
        setProject(next ? next.name : "");
      }
      notify("Project deleted.");
    } catch (error) {
      notify(error.message || "Could not delete project.");
    }
  };

  const notify = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const toggleTheme = () => {
    const nextTheme = !dark;
    setDark(nextTheme);
    localStorage.setItem(
      "taskflow-theme",
      nextTheme ? "dark" : "light"
    );
  };

  const createTask = async (event) => {
    event.preventDefault();

    if (!title.trim() || !project || saving) {
      if (!project) notify("Create a project before adding tasks.");
      return;
    }

    setSaving(true);
    setApiError("");

    try {
      const savedTask = await saveTask({
        title: title.trim(),
        project,
        priority,
        status,
        dueDate,
      });

      setTasks((current) => [savedTask, ...current]);
      setTitle("");
      setDueDate("");
      setPriority("Medium");
      setStatus("To Do");
      setModal(false);
      notify("Task saved to MySQL!");
    } catch (error) {
      notify(error.message || "Could not save task.");
    } finally {
      setSaving(false);
    }
  };
 const editTask = async (task) => {
  const newTitle = window.prompt("Edit task title:", task.title);

  if (newTitle === null || !newTitle.trim()) return;

  try {
    const updatedTask = await saveTaskUpdate(task.id, {
      title: newTitle.trim(),
      project: task.project,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate || "",
    });

    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? updatedTask : item
      )
    );

    notify("Task updated successfully!");
  } catch (error) {
    notify(error.message || "Could not update task.");
  }
};
 const deleteTask = async (task) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${task.title}"?`
  );

  if (!confirmed) return;

  try {
    await removeTask(task.id);

    setTasks((current) =>
      current.filter((item) => item.id !== task.id)
    );

    notify("Task deleted successfully!");
  } catch (error) {
    notify(error.message || "Could not delete task.");
  }
};
  const moveTask = async (task, step) => {
    const currentIndex = statuses.indexOf(task.status);
    const nextIndex = Math.max(
      0,
      Math.min(statuses.length - 1, currentIndex + step)
    );

    if (nextIndex === currentIndex) return;

    const updatedTask = {
      title: task.title,
      project: task.project,
      priority: task.priority,
      status: statuses[nextIndex],
      dueDate: task.dueDate || "",
    };

    try {
      setApiError("");

      const savedTask = await saveTaskUpdate(task.id, updatedTask);

      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? savedTask : item
        )
      );

      notify("Task status saved!");
    } catch (error) {
      setApiError(error.message || "Could not update task status.");
    }
  };

  const visibleTasks = tasks.filter((task) =>
    `${task.title} ${task.project}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const completed = tasks.filter(
    (task) => task.status === "Done"
  ).length;

  const inProgress = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const activeProjects = projects.filter((item) =>
    tasks.some((task) => task.project === item.name && task.status !== "Done")
  ).length;

  return (
    <div className={`app ${dark ? "dark" : ""}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">
            <Zap size={21} fill="currentColor" />
          </span>
          taskflow<span className="brand-ai">.ai</span>
        </div>

        <div className="workspace">
          <span className="workspace-icon">S</span>
          <div>
            <b>Studio North</b>
            <small>My workspace</small>
          </div>
        </div>

        <small className="nav-label">WORKSPACE</small>

        <button className="nav active">
          <LayoutDashboard /> Overview
        </button>

        <button
          className="nav"
          onClick={() => notify(`${tasks.length} tasks in your workspace.`)}
        >
          <ListTodo /> My Tasks
          <span className="nav-badge">{tasks.length}</span>
        </button>

        <button
          className="nav"
          onClick={() => document.getElementById("projects-section")?.scrollIntoView({ behavior: "smooth" })}
        >
          <FolderKanban /> Projects
        </button>

        <button
          className="nav"
          onClick={() => notify("Team management is coming in a later step.")}
        >
          <Users /> Team
        </button>

        <small className="nav-label workflow-label">WORKFLOW</small>

        <button
          className="nav"
          onClick={() => notify("Gantt timeline is coming in a later step.")}
        >
          <GanttChart /> Timeline
        </button>

        <button
          className="nav"
          onClick={() => notify("The RACI matrix is coming in a later step.")}
        >
          <Target /> Goals &amp; RACI
        </button>

        <button
          className="nav ai-nav"
          onClick={() => notify("AI integration is coming in a later step.")}
        >
          <Sparkles /> AI Assistant
          <span className="ai-badge">AI</span>
        </button>

        <div className="sidebar-bottom">
          <div className="upgrade">
            <Sparkles size={18} />
            <b>Your AI workspace</b>
            <p>Smart planning is coming soon.</p>
            <div className="upgrade-line">
              <span />
            </div>
          </div>

          <button
            className="nav"
            onClick={() => notify("Settings are coming soon.")}
          >
            <Settings /> Settings
          </button>

          <div className="user-profile">
            <div className="user-avatar">TS</div>
            <div>
              <b>Tanisha Soni</b>
              <small>Project lead</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <b>Overview</b>
          </div>

          <div className="top-actions">
            <label className="search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
              />
            </label>

            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={dark ? "Switch to daylight mode" : "Switch to nightlight mode"}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
              <span>{dark ? "Daylight" : "Nightlight"}</span>
            </button>

            <button
              className="icon-button"
              aria-label="Notifications"
              onClick={() => notify("You're all caught up!")}
            >
              <Bell size={19} />
            </button>

            <div className="user-avatar">TS</div>
          </div>
        </header>

        <div className="content">
          {loading && (
            <p role="status">Loading tasks from the database...</p>
          )}

          {apiError && (
            <p role="alert">
              Could not connect to the backend: {apiError}
            </p>
          )}

          <section className="welcome">
            <div>
              <span className="eyebrow">
                YOUR WORKSPACE AT A GLANCE
              </span>
              <h1>
                Good evening, Tanisha <span>✳</span>
              </h1>
              <p>
                Big goals start with small wins. Let's make today count.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setModal(true)}
            >
              <Plus size={17} /> New task
            </button>
          </section>

          <section className="stats">
            <article className="stat">
              <div>
                Total tasks
                <span className="stat-symbol purple">
                  <ListTodo />
                </span>
              </div>
              <strong>{tasks.length}</strong>
              <small>Across all projects</small>
            </article>

            <article className="stat">
              <div>
                In progress
                <span className="stat-symbol blue">
                  <Zap />
                </span>
              </div>
              <strong>{inProgress}</strong>
              <small>Work in motion</small>
            </article>

            <article className="stat">
              <div>
                Completed
                <span className="stat-symbol green">
                  <Check />
                </span>
              </div>
              <strong>{completed}</strong>
              <small>
                {Math.round((completed / Math.max(tasks.length, 1)) * 100)}%
                {" "}of your tasks
              </small>
            </article>

            <article className="stat">
              <div>
                Active projects
                <span className="stat-symbol gold">
                  <Target />
                </span>
              </div>
              <strong>{activeProjects}</strong>
              <small>Projects with unfinished tasks</small>
            </article>
          </section>

          <section className="section" id="projects-section">
            <div className="section-heading">
              <div>
                <h2>Your projects</h2>
                <p>Projects stored in your database.</p>
              </div>
              <button className="primary-button" onClick={() => setProjectModal(true)}>
                <Plus size={15} /> New project
              </button>
            </div>

            {projectLoading && <p className="muted">Loading projects...</p>}
            {!projectLoading && projects.length === 0 && (
              <div className="empty-projects">
                <p>No projects yet. Create your first project to get started.</p>
                <button className="primary-button" onClick={() => setProjectModal(true)}>
                  <Plus size={15} /> Create project
                </button>
              </div>
            )}

            <div className="projects">
              {projects.map((item, index) => {
                const linkedTasks = tasks.filter((task) => task.project === item.name);
                const doneTasks = linkedTasks.filter((task) => task.status === "Done").length;
                const progress = linkedTasks.length ? Math.round(doneTasks / linkedTasks.length * 100) : 0;
                const color = item.color || ["purple", "blue", "orange"][index % 3];
                return (
                  <article className="project-card" key={item.id}>
                    <div className={`project-icon ${color}`}>{item.icon || "✳"}</div>
                    <span className="project-type">{item.description || "Project workspace"}</span>
                    <h3>{item.name}</h3>
                    <div className="progress-label">
                      <span>{linkedTasks.length} tasks · {doneTasks} completed</span>
                      <b>{progress}%</b>
                    </div>
                    <div className="progress-track">
                      <span className={color} style={{ width: `${progress}%` }} />
                    </div>
                    <div className="project-footer">
                      <span>{item.dueDate ? `Due ${formatDate(item.dueDate)}` : "No deadline set"}</span>
                      <span className="project-actions">
                        <button className="small-icon-button" title="Edit project" aria-label={`Edit ${item.name}`} onClick={() => editProject(item)}><Pencil size={14} /></button>
                        <button className="small-icon-button" title="Delete project" aria-label={`Delete ${item.name}`} onClick={() => deleteProject(item)}><Trash2 size={14} /></button>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Task board</h2>
                <p>Move each task forward, one step at a time.</p>
              </div>

              <button
                className="outline-button"
                onClick={() => setModal(true)}
              >
                <Plus size={15} /> Add task
              </button>
            </div>

            <div className="board">
              {statuses.map((column, index) => {
                const columnTasks = visibleTasks.filter(
                  (task) => task.status === column
                );

                return (
                  <section className="board-column" key={column}>
                    <div className="column-title">
                      <i className={`dot dot-${index}`} />
                      <b>{column}</b>
                      <span>{columnTasks.length}</span>
                    </div>

                    <p className="column-subtitle">
                      {[
                        "Plan and prioritize",
                        "Work in motion",
                        "Almost there",
                        "Nicely done!",
                      ][index]}
                    </p>

                    <div className="task-list">
                      {columnTasks.map((task) => (
                        <article className="task-card" key={task.id}>
                          <div
                            className={`priority ${(task.priority || "Medium").toLowerCase()}`}
                          >
                            <i />
                            {task.priority || "Medium"}
                          </div>

                          <h4>{task.title}</h4>

                          <p className="task-project">
                            <FolderKanban size={13} />
                            {task.project}
                          </p>

                          <div className="task-footer">
                            <span>
                              <CalendarDays size={13} />
                              {formatDate(task.dueDate)}
                            </span>

                            <div className="move-buttons">
                              <button
                                type="button"
                                title="Edit task"
                                aria-label={`Edit ${task.title}`}
                                onClick={() => editTask(task)}
                              >
                                <Pencil size={13} />
                              </button>

                              <button
                                type="button"
                                title="Delete task"
                                aria-label={`Delete ${task.title}`}
                                onClick={() => deleteTask(task)}
                              >
                                <Trash2 size={13} />
                              </button>

                              {index > 0 && (
                                <button
                                  type="button"
                                  title="Move task back"
                                  aria-label={`Move ${task.title} back`}
                                  onClick={() => moveTask(task, -1)}
                                >
                                  ←
                                </button>
                              )}

                              {index < statuses.length - 1 && (
                                <button
                                  type="button"
                                  title="Move task forward"
                                  aria-label={`Move ${task.title} forward`}
                                  onClick={() => moveTask(task, 1)}
                                >
                                  →
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}

                      {!columnTasks.length && (
                        <p className="empty">
                          {search ? "No matching tasks." : "No tasks here yet."}
                        </p>
                      )}
                    </div>

                    <button
                      className="add-task-link"
                      onClick={() => {
                        setStatus(column);
                        setModal(true);
                      }}
                    >
                      <Plus size={15} /> Add a task
                    </button>
                  </section>
                );
              })}
            </div>
          </section>

          <section className="ai-panel">
            <div className="ai-large-icon">
              <Sparkles size={24} />
            </div>

            <div>
              <span className="eyebrow">TASKFLOW INTELLIGENCE</span>
              <h3>Your AI project assistant is on the way.</h3>
              <p>
                We'll add AI-powered task planning, progress summaries,
                and project risk detection in a later step.
              </p>
            </div>

            <button
              className="outline-button"
              onClick={() => notify("AI integration is coming in a later step.")}
            >
              Explore AI <ArrowRight size={15} />
            </button>
          </section>

          <footer>
            <span>© 2026 TaskFlow AI</span>
            <span>Plan smarter. Collaborate better. Deliver on time.</span>
            <span className="online">
              <i /> All systems operational
            </span>
          </footer>
        </div>
      </main>

      {projectModal && (
        <div className="modal-backdrop" onClick={() => !projectSaving && setProjectModal(false)}>
          <form className="modal" onSubmit={createProject} onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">PROJECT MANAGEMENT</span>
                <h2>Create a project</h2>
                <p>Set up a project and connect tasks to it.</p>
              </div>
              <button type="button" className="icon-button" aria-label="Close project form" disabled={projectSaving} onClick={() => setProjectModal(false)}>
                <X size={20} />
              </button>
            </div>
            <label>
              Project name
              <input autoFocus required maxLength={120} value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="e.g. Customer Portal" />
            </label>
            <label>
              Description
              <input value={projectDescription} onChange={(event) => setProjectDescription(event.target.value)} placeholder="What is this project about?" />
            </label>
            <div className="form-row">
              <label>
                Start date
                <input type="date" value={projectStartDate} onChange={(event) => setProjectStartDate(event.target.value)} />
              </label>
              <label>
                Deadline
                <input type="date" value={projectDueDate} onChange={(event) => setProjectDueDate(event.target.value)} />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="outline-button" disabled={projectSaving} onClick={() => setProjectModal(false)}>Cancel</button>
              <button className="primary-button" type="submit" disabled={projectSaving}>
                <Plus size={16} /> {projectSaving ? "Saving..." : "Create project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {modal && (
        <div
          className="modal-backdrop"
          onClick={() => !saving && setModal(false)}
        >
          <form
            className="modal"
            onSubmit={createTask}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">TASK MANAGEMENT</span>
                <h2>Create a task</h2>
                <p>Give your next idea a place to start.</p>
              </div>

              <button
                type="button"
                className="icon-button"
                aria-label="Close task form"
                disabled={saving}
                onClick={() => setModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Task name
              <input
                autoFocus
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Build the dashboard"
              />
            </label>

            <label>
              Project
              <select
                value={project}
                onChange={(event) => setProject(event.target.value)}
              >
                {projects.map((item) => (
                  <option key={item.id} value={item.name}>{item.name}</option>
                ))}
              </select>
              {projects.length === 0 && (
                <small className="muted">Create a project before adding tasks.</small>
              )}
            </label>

            <div className="form-row">
              <label>
                Priority
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </label>

              <label>
                Status
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {statuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Due date
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="outline-button"
                disabled={saving}
                onClick={() => setModal(false)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={saving || projects.length === 0}
              >
                <Plus size={16} />
                {saving ? "Saving..." : "Create task"}
              </button>
            </div>
          </form>
        </div>
      )}

      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          {notice}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
