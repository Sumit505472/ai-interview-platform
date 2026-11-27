import api from "./api";

export async function getSavedResumeAnalysis(resumeId) {
  const { data } = await api.get(`/api/resume/${resumeId}/analysis`);
  return data.analysis || null;
}

export async function analyzeResume(resumeId) {
  const { data } = await api.post(`/api/resume/${resumeId}/analyze`);
  return data.analysis || null;
}
