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
  const [touched, setTouched] = useState({ title: false, description: false });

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
    setTouched({ title: false, description: false });
  }

  const titleError = touched.title && (title.length < 3 || title.length > 200)
    ? 'Title must be between 3 and 200 characters'
    : '';

  const descriptionError = touched.description && description.length < 10
    ? 'Description must be at least 10 characters'
    : '';

  const isValid = title.length >= 3 && title.length <= 200 && description.length >= 10 && categoryId;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValid) return;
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
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setTouched((prev) => ({ ...prev, title: true }));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
          />
          {titleError && (
            <span className="form-error" style={{ display: 'block', marginTop: '0.25rem' }}>
              {titleError}
            </span>
          )}
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setTouched((prev) => ({ ...prev, description: true }));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
            rows={4}
          />
          {descriptionError && (
            <span className="form-error" style={{ display: 'block', marginTop: '0.25rem' }}>
              {descriptionError}
            </span>
          )}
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

        <button type="submit" disabled={submitting || !isValid}>
          {submitting ? 'Creating...' : 'Create Ticket'}
        </button>
      </form>
    </Modal>
  );
}
