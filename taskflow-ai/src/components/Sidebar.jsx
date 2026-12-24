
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
} from "lucide-react";

export default function Sidebar({
  tasksCount = 0,
  activeProjects = 0,
  notify,
  activePage = "Overview",
}) {
  const showNotice = (message) => {
    if (notify) notify(message);
  };

  return (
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

      <button
        className={`nav ${activePage === "Overview" ? "active" : ""}`}
        onClick={() => showNotice("You are viewing Overview.")}
      >
        <LayoutDashboard /> Overview
      </button>

      <button
        className={`nav ${activePage === "My Tasks" ? "active" : ""}`}
        onClick={() =>
          showNotice(`${tasksCount} tasks in your workspace.`)
        }
      >
        <ListTodo /> My Tasks
        <span className="nav-badge">{tasksCount}</span>
      </button>

      <button
        className={`nav ${activePage === "Projects" ? "active" : ""}`}
        onClick={() =>
          showNotice(
            `${activeProjects} projects have unfinished tasks.`
          )
        }
      >
        <FolderKanban /> Projects
      </button>

      <button
        className="nav"
        onClick={() =>
          showNotice("Team management is coming in a later step.")
        }
      >
        <Users /> Team
      </button>

      <small className="nav-label workflow-label">WORKFLOW</small>

      <button
        className="nav"
        onClick={() =>
          showNotice("Gantt timeline is coming in a later step.")
        }
      >
        <GanttChart /> Timeline
      </button>

      <button
        className="nav"
        onClick={() =>
          showNotice("The RACI matrix is coming in a later step.")
        }
      >
        <Target /> Goals &amp; RACI
      </button>

      <button
        className="nav ai-nav"
        onClick={() =>
          showNotice("AI integration is coming in a later step.")
        }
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
          onClick={() => showNotice("Settings are coming soon.")}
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
  );
}
