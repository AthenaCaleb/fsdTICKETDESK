import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { TicketProvider } from './context/TicketContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import TicketList from './pages/TicketList';
import TicketDetail from './pages/TicketDetail';
import Dashboard from './pages/Dashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TicketProvider>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/tickets" replace />} />
              <Route path="tickets" element={<TicketList />} />
            </Route>

            {/*
              TODO(STUDENT): Wire AppLayout into these two pages, the same
              way "tickets" above already renders inside the AppLayout-
              wrapped parent route. Move both of the routes below up into
              that same parent <Route> block (as siblings of the "tickets"
              route), instead of each wrapping itself in its own bare
              ProtectedRoute here.
              Pattern to follow: the "tickets" <Route> above is the
              already-correct example - it's a plain <Route path="tickets"
              element={<TicketList />} /> nested INSIDE the
              AppLayout-wrapped parent, so TicketList automatically gets
              the sidebar/topbar/notification bell via AppLayout's
              <Outlet/>.
              Test it: visiting /tickets/:id or /dashboard should show the
              same sidebar and topbar (with the notification bell) that
              /tickets shows. Right now both pages render bare - no
              sidebar, no topbar, no way to navigate away except the
              browser back button.
            */}
            <Route path="tickets/:id" element={<ProtectedRoute><TicketDetail /></ProtectedRoute>} />
            <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/tickets" replace />} />
          </Routes>
        </TicketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
