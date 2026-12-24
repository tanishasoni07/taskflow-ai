
import { API_BASE_URL, request } from "./config";

const API_URL = `${API_BASE_URL}/tasks`;

export async function getTasks() {
  return request(API_URL);
}

export async function createTask(task) {
  return request(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
}

export async function updateTask(id, task) {
  return request(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
}

export async function deleteTask(id) {
  return request(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}
