import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 30000,
});

// ── Agents ────────────────────────────────────────────────────────────────────
export const agentsApi = {
  list:   (companyId) => api.get('/agents', { params: companyId ? { companyId } : {} }),
  get:    (agentId)   => api.get(`/agents/${agentId}`),
  create: (data)      => api.post('/agents', data),
  update: (id, data)  => api.put(`/agents/${id}`, data),
  delete: (id)        => api.delete(`/agents/${id}`),
};

// ── Calls ─────────────────────────────────────────────────────────────────────
export const callsApi = {
  list:       (filters)        => api.get('/calls', { params: filters }),
  get:        (sessionId)      => api.get(`/calls/${sessionId}`),
  start:      (agentId)        => api.post('/calls/start', { agentId }),
  end:        (sessionId)      => api.post(`/calls/${sessionId}/end`),
  summary:    (sessionId)      => api.get(`/calls/${sessionId}/summary`),
  transcript: (sessionId)      => api.get(`/calls/${sessionId}/transcript`),
  addMessage: (id, role, text) => api.post(`/calls/${id}/message`, { role, text }),
};

// ── Voice sessions ────────────────────────────────────────────────────────────
export const voiceApi = {
  createSession: (systemPrompt) => api.post('/voice/test', { systemPrompt }),
  getTranscript: (sessionId)    => api.get(`/voice/test/${sessionId}/transcript`),
  deleteSession: (sessionId)    => api.delete(`/voice/test/${sessionId}`),
};

// ── Transcription ─────────────────────────────────────────────────────────────
export const transcribeApi = {
  transcribe: (audioBlob) => {
    const form = new FormData();
    form.append('audio', audioBlob, 'audio.webm');
    return api.post('/transcribe', form);
  },
};

// ── Text-to-Speech ────────────────────────────────────────────────────────────
export const ttsApi = {
  synthesize: (text) => api.post('/tts', { text }, { responseType: 'arraybuffer' }),
};

// ── Twilio Integration ────────────────────────────────────────────────────────
export const twilioIntegrationApi = {
  connect:      (accountSid, authToken) => api.post('/integrations/twilio/connect', { accountSid, authToken }),
  numbers:      ()                      => api.get('/integrations/twilio/numbers'),
  selectNumber: (phoneNumber, sid)      => api.post('/integrations/twilio/select-number', { phoneNumber, sid }),
  status:       ()                      => api.get('/integrations/twilio/status'),
  disconnect:   ()                      => api.post('/integrations/twilio/disconnect'),
};

// ── Google Calendar Integration ───────────────────────────────────────────────
export const googleCalendarApi = {
  // Navigate here to start the OAuth flow (redirects browser to Google)
  authUrl:    () => 'http://localhost:5000/api/integrations/google/auth',
  status:     () => api.get('/integrations/google/status'),
  disconnect: () => api.post('/integrations/google/disconnect'),
};

// ── Health ────────────────────────────────────────────────────────────────────
export const healthApi = {
  check: () => api.get('/health'),
};

export default api;
