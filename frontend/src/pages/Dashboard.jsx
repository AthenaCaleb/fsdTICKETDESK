import { useEffect, useState } from 'react';
import * as ticketService from '../services/ticketService';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    ticketService
      .getDashboardSummary()
      .then((data) => {
        setSummary(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load dashboard');
        setLoading(false);
      });
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p className="form-error">{error}</p>;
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
