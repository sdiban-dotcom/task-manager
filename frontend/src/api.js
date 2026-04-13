import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
});

export const getTasks = () => api.get("/tasks");
export const createTask = (task) => api.post("/tasks", task);
export const updateTask = (id, data) => api.put(`/tasks/${id}`, data);
export const deleteTask = (id) => api.delete(`/tasks/${id}`);

// Jira
export const getJiraIssues = (maxResults = 20) =>
  api.get("/jira/issues", { params: { max_results: maxResults } });
export const getJiraIssue = (key) => api.get(`/jira/issues/${key}`);
