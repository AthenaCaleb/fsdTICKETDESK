import User from '../models/User.js';

export async function listUsers({ role } = {}) {
  const query = role ? { role } : {};
  return User.find(query).select('name email role').sort({ name: 1 });
}
