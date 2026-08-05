import api from './api';

export async function listAgents() {
  const { data } = await api.get('/users', { params: { role: 'Agent' } });
  return data.data;
}
