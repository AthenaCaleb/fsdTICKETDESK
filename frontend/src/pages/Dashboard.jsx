import { useEffect, useState } from 'react';
import * as ticketService from '../services/ticketService';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    ticketService
      .getDashboardSummary()
      .then(setSummary)
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard'));
  }, []);

  if (error) return <p className="form-error">{error}</p>;

  // TODO(STUDENT): Replace this with a real loading/skeleton state - right
  // now the page just renders nothing at all while `summary` is null,
  // which is safe (no crash) but gives the user zero feedback that
  // anything is happening.
  // Pattern to follow: pages/TicketList.jsx's `{loading && <p>Loading
  // tickets...</p>}` is the simplest version of this idea - a plain
  // loading message is a perfectly fine answer here too, or go further
  // with placeholder "skeleton" boxes shaped like the stat-card/
  // dashboard-panel elements below if you want the fancier version.
  // Test it: on a slow network (or a temporary artificial delay in
  // getDashboardSummary()), you should see a clear loading indicator
  // instead of a blank page while the dashboard data is in flight.
  if (!summary) return null;

  return (
    <div className="dashboard-page">
      <h1>Dashboard</h1>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{summary.totalTickets}</span>
          <span className="stat-label">Total Tickets</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{summary.unassignedOpenTickets}</span>
          <span className="stat-label">Unassigned Open Tickets</span>
        </div>
      </div>

      <div className="dashboard-columns">
        <div className="dashboard-panel">
          <h4>By Status</h4>
          <ul>
            {Object.entries(summary.byStatus).map(([status, count]) => (
              <li key={status}>
                <span>{status}</span>
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="dashboard-panel">
          <h4>By Priority</h4>
          <ul>
            {Object.entries(summary.byPriority).map(([priority, count]) => (
              <li key={priority}>
                <span>{priority}</span>
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
