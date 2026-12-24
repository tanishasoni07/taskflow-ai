import { API_BASE_URL, request } from "./config";

const API_URL = `${API_BASE_URL}/projects`;

export function getProjects() {
  return request(API_URL);
}

export function createProject(project) {
  return request(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project),
  });
}

export function updateProject(id, project) {
  return request(`${API_URL}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(project),
  });
}

export function deleteProject(id) {
  return request(`${API_URL}/${id}`, { method: "DELETE" });
}
