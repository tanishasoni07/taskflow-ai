const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;

const defaultApiBaseUrl = import.meta.env.DEV ? "http://localhost:8080/api" : "";

export const API_BASE_URL = (configuredApiBaseUrl || defaultApiBaseUrl).replace(
  /\/$/,
  ""
);

export async function request(url, options) {
  if (!API_BASE_URL) {
    throw new Error(
      "Backend API URL is not configured. Set VITE_API_BASE_URL to your deployed Spring Boot backend URL and redeploy."
    );
  }

  let response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new Error(
      `Backend unavailable at ${API_BASE_URL}. (${error.message})`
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
