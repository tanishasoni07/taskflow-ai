const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export const API_BASE_URL = (
  configuredApiBaseUrl || "http://localhost:8080/api"
).replace(/\/$/, "");

export async function request(url, options) {
  let response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error(
      `Backend unavailable at ${API_BASE_URL}. Start the Spring Boot backend and verify DB_PASSWORD. (${error.message})`
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || body.message || body.title || message;
    } catch {
      // Spring may return a plain-text error.
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;
  return response.json();
}
