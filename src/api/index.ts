import { Project } from "../utils/types";

const baseUrl = "/.netlify/functions";

// Throws when the function responds with a non-2xx status, so callers
// (and createAsyncThunk) see a rejection instead of an error body.
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data.error === "string" && data.error) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(`${baseUrl}/${url}`, {
    headers: {
      "Cache-Control": "no-cache",
    },
  });
  return handleResponse<T>(response);
}

async function post<T>(url: string, data: Omit<Project, "id">): Promise<T> {
  const response = await fetch(`${baseUrl}/${url}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json;charset=utf-8",
      "Cache-Control": "no-cache",
    },
    body: JSON.stringify(data),
  });
  return handleResponse<T>(response);
}

export const fetchProjectsList = () => request<Project[]>("projects");
export const newProject = (data: Omit<Project, "id">) =>
  post<Project>("projects", data);
