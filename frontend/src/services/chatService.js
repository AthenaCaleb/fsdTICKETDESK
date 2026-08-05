import api from './api';

export async function getChatHistory(ticketId) {
  const { data } = await api.get(`/tickets/${ticketId}/chat`);
  return data.data;
}
