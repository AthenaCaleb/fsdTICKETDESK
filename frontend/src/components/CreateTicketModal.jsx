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
        {/*
          TODO(STUDENT): Add client-side validation feedback for this
          form, shown to the user before they even hit submit (not just
          the server's error message after a failed request, which
          `error` below already handles).
          Build: track a validation message per field (e.g. a
          `fieldErrors` object in state, or one useState per field), and
          show it inline under the relevant input - the same pattern
          backend/src/validators/*.js already encode server-side (title:
          3-200 chars, description: at least 10 chars, category:
          required) - mirror those same rules here so the user finds out
          immediately, not after a round-trip to the server.
          Pattern to follow: the `{error && <p className="form-error">...}`
          line further down this file already shows how this app displays
          a validation-style message - do the same thing per-field, closer
          to each input.
          Test it: typing a 2-character title (or leaving description
          blank) should show an inline message and disable/block
          submission, without needing to hit the server at all. Right now
          nothing stops you from submitting an empty or too-short form
          client-side (validators/ticketValidators.js's createTicketValidator
          is also a TODO on the backend, so right now neither side checks).
        */}
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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
