import { Link } from 'react-router-dom';

const STATUS_CLASS = {
  Open: 'badge-open',
  Assigned: 'badge-assigned',
  InProgress: 'badge-in-progress',
  Resolved: 'badge-resolved',
  Closed: 'badge-closed',
  Reopened: 'badge-reopened',
};

const PRIORITY_CLASS = {
  Low: 'priority-low',
  Medium: 'priority-medium',
  High: 'priority-high',
};

export default function TicketCard({ ticket }) {
  return (
    <Link to={`/tickets/${ticket._id}`} className="ticket-card">
      <div className="ticket-card-header">
        <span className="ticket-title">{ticket.title}</span>
        <span className={`badge ${STATUS_CLASS[ticket.status] || ''}`}>{ticket.status}</span>
      </div>
      <p className="ticket-description">{ticket.description}</p>
      <div className="ticket-card-footer">
        <span className={`priority ${PRIORITY_CLASS[ticket.priority] || ''}`}>{ticket.priority} priority</span>
        <span className="ticket-meta">{ticket.category?.name}</span>
        <span className="ticket-meta">
          {ticket.assignedTo ? `Assigned to ${ticket.assignedTo.name}` : 'Unassigned'}
        </span>
        <span className="ticket-meta">{new Date(ticket.createdAt).toLocaleDateString()}</span>
      </div>
    </Link>
  );
}
