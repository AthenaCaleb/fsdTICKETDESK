import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as ticketService from '../services/ticketService';
import * as userService from '../services/userService';
import ChatBox from '../components/ChatBox';
import AttachmentUploader from '../components/AttachmentUploader';
import { canInteractWithTicket, canChangeStatus, canAssign, canDelete } from '../utils/permissions';

const NEXT_STATUSES = {
  Open: ['Assigned'],
  Assigned: ['InProgress'],
  InProgress: ['Resolved'],
  Resolved: ['Closed'],
  Closed: ['Reopened'],
  Reopened: ['Assigned'],
};

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const loadAll = useCallback(async (signal) => {
    setLoading(true);
    setError(null);

    // Fetched in parallel - a failure on one (e.g. activity log) should
    // never block the other two from rendering.
    const [ticketResult, commentsResult, activityResult] = await Promise.allSettled([
      ticketService.getTicket(id),
      ticketService.listComments(id),
      ticketService.getActivityLog(id),
    ]);

    if (ticketResult.status === 'fulfilled') {
      setTicket(ticketResult.value);
    } else {
      setError(ticketResult.reason?.response?.data?.message || 'Failed to load ticket');
    }
    setComments(commentsResult.status === 'fulfilled' ? commentsResult.value : []);
    setActivity(activityResult.status === 'fulfilled' ? activityResult.value : []);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    // TODO(STUDENT): This effect fetches data but never cleans up if the
    // component unmounts before the fetch resolves (e.g. the user clicks
    // to a different ticket quickly) - the fetch keeps running and calls
    // setTicket/setComments/setActivity/setError/setLoading on a component
    // that's no longer mounted.
    // Build:
    //   1. `const controller = new AbortController();`
    //   2. Pass `controller.signal` into `loadAll(...)` below - loadAll
    //      already accepts a `signal` parameter above, it just isn't used
    //      yet.
    //   3. Inside loadAll, guard every `setX(...)` call with
    //      `if (signal.aborted) return;` immediately before it.
    //   4. Return `() => controller.abort();` from this effect so
    //      unmounting (or `id` changing again) cancels the stale fetch.
    // Pattern to follow: components/ChatBox.jsx's setup effect already
    // solves the same problem with a plain `cancelled` boolean flag
    // instead of AbortController - same idea (stop touching state once
    // told to stop caring), different mechanism.
    // Test it: hard to see as a visible bug directly, but you can confirm
    // it's wired correctly by adding a temporary console.log inside the
    // `if (signal.aborted)` branches and quickly navigating away from a
    // ticket detail page mid-load.
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (user.role === 'Admin') {
      userService.listAgents().then(setAgents);
    }
  }, [user.role]);

  async function handleStatusChange(status) {
    setActionError(null);
    try {
      const updated = await ticketService.changeStatus(id, status);
      setTicket(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to change status');
    }
  }

  async function handleAssign(agentId) {
    setActionError(null);
    try {
      const updated = await ticketService.assignTicket(id, agentId);
      setTicket(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to assign ticket');
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    try {
      const comment = await ticketService.addComment(id, commentDraft.trim());
      setComments((prev) => [...prev, comment]);
      setCommentDraft('');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to add comment');
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this ticket? This cannot be undone.')) return;
    try {
      await ticketService.deleteTicket(id);
      navigate('/tickets');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to delete ticket');
    }
  }

  if (loading) return <p>Loading ticket...</p>;
  if (error) return <p className="form-error">{error}</p>;
  if (!ticket) return null;

  const canInteract = canInteractWithTicket(user, ticket);
  const nextStatuses = NEXT_STATUSES[ticket.status] || [];

  return (
    <div className="ticket-detail-page">
      <div className="page-header">
        <h1>{ticket.title}</h1>
        {canDelete(user) && (
          <button type="button" className="danger" onClick={handleDelete}>
            Delete Ticket
          </button>
        )}
      </div>

      <div className="ticket-detail-meta">
        <span className="badge">{ticket.status}</span>
        <span>{ticket.priority} priority</span>
        <span>{ticket.category?.name}</span>
        <span>Created by {ticket.createdBy?.name}</span>
        <span>{ticket.assignedTo ? `Assigned to ${ticket.assignedTo.name}` : 'Unassigned'}</span>
      </div>

      <p className="ticket-detail-description">{ticket.description}</p>

      {actionError && <p className="form-error">{actionError}</p>}

      <section className="ticket-actions">
        <h4>Workflow</h4>
        <div className="action-row">
          {nextStatuses
            .filter((status) => canChangeStatus(user, ticket, status))
            .map((status) => (
              <button key={status} type="button" onClick={() => handleStatusChange(status)}>
                Move to {status}
              </button>
            ))}

          {canAssign(user) && !ticket.assignedTo && user.role === 'Agent' && (
            <button type="button" onClick={() => handleAssign(user.id)}>
              Assign to me
            </button>
          )}

          {user.role === 'Admin' && (
            <div className="assign-admin">
              <select value={selectedAgentId} onChange={(e) => setSelectedAgentId(e.target.value)}>
                <option value="">Select an agent...</option>
                {agents.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button type="button" disabled={!selectedAgentId} onClick={() => handleAssign(selectedAgentId)}>
                Assign
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="ticket-detail-columns">
        <div className="ticket-detail-main">
          <section>
            <h4>Comments</h4>
            <ul className="comment-list">
              {comments.map((c) => (
                <li key={c._id}>
                  <strong>{c.author?.name}</strong>: {c.message}
                </li>
              ))}
              {comments.length === 0 && <li className="attachment-empty">No comments yet</li>}
            </ul>
            {canInteract && (
              <form className="comment-form" onSubmit={handleAddComment}>
                <textarea
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Add a comment..."
                  rows={3}
                />
                <button type="submit" disabled={!commentDraft.trim()}>
                  Post Comment
                </button>
              </form>
            )}
          </section>

          {canInteract && (
            <AttachmentUploader
              ticketId={id}
              attachments={ticket.attachments}
              onUploaded={(attachment) =>
                setTicket((prev) => ({ ...prev, attachments: [...prev.attachments, attachment] }))
              }
            />
          )}

          {canInteract && <ChatBox ticketId={id} />}
        </div>

        <aside className="ticket-detail-sidebar">
          <h4>Activity</h4>
          <ul className="activity-list">
            {activity.map((entry) => (
              <li key={entry._id}>
                <span className="activity-action">{entry.action.replace(/_/g, ' ')}</span>
                <span className="activity-by">by {entry.performedBy?.name}</span>
                <span className="activity-time">{new Date(entry.timestamp).toLocaleString()}</span>
              </li>
            ))}
            {activity.length === 0 && <li className="attachment-empty">No activity yet</li>}
          </ul>
        </aside>
      </div>
    </div>
  );
}
