import { useEffect, useState } from 'react';
import Modal from './Modal';
import * as categoryService from '../services/categoryService';
import * as ticketService from '../services/ticketService';

export default function CreateTicketModal({ isOpen, onClose, onCreated }) {
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    categoryService.listCategories().then((list) => {
      setCategories(list);
      setCategoryId((prev) => prev || list[0]?._id || '');
    });
  }, [isOpen]);

  function resetForm() {
    setTitle('');
    setDescription('');
    setPriority('');
    setError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const ticket = await ticketService.createTicket({
        title,
        description,
        category: categoryId,
        priority: priority || undefined,
      });
      resetForm();
      onCreated(ticket);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Create Ticket" isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form">
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={200} />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            minLength={10}
            rows={4}
          />
        </label>

        <label>
          Category
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Priority (optional - defaults to category default)
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">Use category default</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </label>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" disabled={submitting || !categoryId}>
          {submitting ? 'Creating...' : 'Create Ticket'}
        </button>
      </form>
    </Modal>
  );
}
