import api from "./api";

const interviewPath = (id) => `/api/interviews/${encodeURIComponent(id)}`;

export async function startHRInterview(configuration) {
  const { data } = await api.post("/api/interviews/hr/start", configuration);
  return data;
}

export async function getInterviewState(id) {
  const { data } = await api.get(interviewPath(id));
  return data;
}

export async function submitInterviewAnswer(id, payload) {
  const { data } = await api.post(`${interviewPath(id)}/answer`, payload);
  return data;
}

export async function getNextInterviewQuestion(id) {
  const { data } = await api.post(`${interviewPath(id)}/next`);
  return data;
}

export async function getInterviewReport(id) {
  const { data } = await api.get(`${interviewPath(id)}/report`);
  return data;
}

export async function getInterviewHistory(params = {}) {
  const { data } = await api.get("/api/interviews/history", { params });
  return data;
}

export async function getInterviewStats() {
  const { data } = await api.get("/api/interviews/stats");
  return data;
}
