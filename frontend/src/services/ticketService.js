import api from './api';

export async function listTickets(params) {
  const { data } = await api.get('/tickets', { params });
  return data.data; // { items, pagination }
}

export async function getTicket(id) {
  const { data } = await api.get(`/tickets/${id}`);
  return data.data;
}

export async function createTicket(payload) {
  const { data } = await api.post('/tickets', payload, {
    headers: { 'x-request-id': crypto.randomUUID() },
  });
  return data.data;
}

export async function deleteTicket(id) {
  await api.delete(`/tickets/${id}`);
}

export async function assignTicket(id, agentId) {
  const { data } = await api.post(`/tickets/${id}/assign`, { agentId });
  return data.data;
}

export async function changeStatus(id, status) {
  const { data } = await api.patch(`/tickets/${id}/status`, { status });
  return data.data;
}

export async function listComments(id) {
  const { data } = await api.get(`/tickets/${id}/comments`);
  return data.data;
}

export async function addComment(id, message) {
  const { data } = await api.post(`/tickets/${id}/comments`, { message });
  return data.data;
}

export async function uploadAttachment(id, file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post(`/tickets/${id}/attachments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return data.data;
}

export function attachmentDownloadUrl(ticketId, fileId) {
  return `${api.defaults.baseURL}/tickets/${ticketId}/attachments/${fileId}`;
}

export async function downloadAttachment(ticketId, fileId) {
  const { data } = await api.get(`/tickets/${ticketId}/attachments/${fileId}`, {
    responseType: 'blob',
  });
  return data;
}

export async function getActivityLog(id) {
  const { data } = await api.get(`/tickets/${id}/activity`);
  return data.data;
}

export async function getDashboardSummary() {
  const { data } = await api.get('/dashboard/summary');
  return data.data;
}
