import { useState, useRef, useEffect } from "react";
import { Sparkles, X, Send, Trash2, Check, Bot } from "lucide-react";
import { sendAiMessage, confirmAiAction, clearAiConversation } from "../api/ai";

const QUICK_PROMPTS = [
  "What should I work on today?",
  "Show my overdue tasks.",
  "Create a task for me.",
  "Summarize my project progress.",
  "Break my project into subtasks.",
  "Generate my daily plan.",
];

const WELCOME_MSG = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm **TaskFlow Copilot**. Ask me to prioritize tasks, plan your day, summarize project progress, or create tasks for you.",
  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
};

export default function TaskFlowCopilot({ onTasksChanged }) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  async function handleSend(text) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || loading) return;

    setError("");
    setPendingAction(null);
    const userMsg = {
      id: Date.now(),
      role: "user",
      content: trimmed,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendAiMessage(trimmed, conversationId);
      if (res.conversationId) setConversationId(res.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: res.reply,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      if (res.requiresConfirmation && res.proposedAction) {
        setPendingAction(res.proposedAction);
      }
    } catch (err) {
      setError(err.message || "Failed to reach TaskFlow Copilot.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!pendingAction || loading) return;
    setLoading(true);
    setError("");
    try {
      await confirmAiAction(pendingAction.action, pendingAction.payload, conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: "assistant",
          content: `Done! Action **${pendingAction.action}** completed.`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setPendingAction(null);
      if (onTasksChanged) onTasksChanged();
    } catch (err) {
      setError(err.message || "Failed to execute action.");
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    if (conversationId) {
      try {
        await clearAiConversation(conversationId);
      } catch {
        // Ignore cleanup errors
      }
    }
    setConversationId(null);
    setPendingAction(null);
    setError("");
    setMessages([WELCOME_MSG]);
  }

  return (
    <>
      <button
        className="copilot-fab"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle TaskFlow Copilot"
      >
        {open ? <X size={22} /> : <Sparkles size={22} />}
        <span>{open ? "Close" : "Copilot"}</span>
      </button>

      {open && (
        <div className="copilot-panel" role="dialog" aria-label="TaskFlow Copilot">
          <div className="copilot-header">
            <div className="copilot-title">
              <Bot size={20} />
              <div>
                <strong>TaskFlow Copilot</strong>
                <small>AI Productivity Assistant</small>
              </div>
            </div>
            <div className="copilot-header-actions">
              <button onClick={handleClear} title="Clear conversation" aria-label="Clear conversation">
                <Trash2 size={16} />
              </button>
              <button onClick={() => setOpen(false)} title="Close" aria-label="Close">
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="copilot-messages">
            {messages.map((m) => (
              <div key={m.id} className={`copilot-msg ${m.role}`}>
                <div className="copilot-bubble">{m.content}</div>
                <span className="copilot-time">{m.time}</span>
              </div>
            ))}
            {loading && (
              <div className="copilot-msg assistant">
                <div className="copilot-bubble typing">Thinking...</div>
              </div>
            )}
            {pendingAction && (
              <div className="copilot-confirm">
                <div>
                  <strong>Confirm {pendingAction.action}</strong>
                  <pre>{JSON.stringify(pendingAction.payload, null, 2)}</pre>
                </div>
                <div className="copilot-confirm-actions">
                  <button className="btn-confirm" onClick={handleConfirm} disabled={loading}>
                    <Check size={14} /> Confirm
                  </button>
                  <button className="btn-cancel" onClick={() => setPendingAction(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            {error && <div className="copilot-error">{error}</div>}
            <div ref={bottomRef} />
          </div>

          <div className="copilot-prompts">
            {QUICK_PROMPTS.map((p) => (
              <button key={p} type="button" onClick={() => handleSend(p)} disabled={loading}>
                {p}
              </button>
            ))}
          </div>

          <form
            className="copilot-input"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask TaskFlow Copilot..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Send">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
