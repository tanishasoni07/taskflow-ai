import { API_BASE_URL, request } from "./config";

const AI_API_URL = `${API_BASE_URL}/ai`;

export function sendAiMessage(message, conversationId = null) {
  return request(`${AI_API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversationId }),
  });
}

export function confirmAiAction(action, payload, conversationId = null) {
  return request(`${AI_API_URL}/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload, conversationId }),
  });
}

export function clearAiConversation(conversationId) {
  return request(`${AI_API_URL}/${"conversations"}/${conversationId}`, {
    method: "DELETE",
  });
}
