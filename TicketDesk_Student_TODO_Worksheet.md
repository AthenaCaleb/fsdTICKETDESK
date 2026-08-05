# TicketDesk — Student TODO Worksheet

You're on the `student-start` branch. 30 pieces of working logic have been
removed and replaced with `TODO(STUDENT)` comments — everything else (chat,
uploads, notifications, logging, security middleware, Swagger, tests,
Docker) already works. Each TODO comment in the code has the full detail:
what to build, which already-built pattern in this same codebase to follow,
and how to test it. This worksheet is the checklist — check items off as
you go.

The finished version lives on the `main` branch (ports 5050/5173). This
branch runs on **6050** (backend) / **5174** (frontend) so both can run
side by side.

---

## Before You Start — Trainer Demo

Run the **finished** version first (`main` branch) so you know what you're
building toward, before switching to `student-start`.

1. `git checkout main`
2. Backend: `cd backend && cp .env.example .env && npm install && npm run seed && npm run dev` → `http://localhost:5050`
3. Frontend: `cd frontend && cp .env.example .env && npm install && npm run dev` → `http://localhost:5173`
4. Log in as each seeded role (password `Password123!` for all):
   - Admin — `admin@ticketdesk.local`
   - Agent — `agent@ticketdesk.local`
   - Requester — `requester@ticketdesk.local`
5. Walk one ticket through the full workflow: Requester creates it (Open) →
   Agent assigns to self (Assigned) → InProgress → Resolved → Admin closes
   (Closed) → Requester reopens (Reopened).
6. Show live chat updating between two open browser windows.
7. Show a notification arrive live in the bell (no refresh) when the other
   role changes the ticket.
8. Show the Dashboard's status/priority breakdown.
9. `git checkout student-start` and start building.

---

## Backend + Database (16)

- [ ] **1. Agent branch of the permission matrix** — `backend/src/utils/ticketPermissions.js`, `canChangeStatus()`.
  Agents currently can never change a ticket's status, even one assigned to them.
  Verify: as the assigned Agent, PATCH a ticket's status → should succeed (was 403).

- [ ] **2. Requester branch of the permission matrix** — `backend/src/utils/ticketPermissions.js`, `canComment()`.
  Requesters currently can't comment, upload attachments, or chat on their own tickets.
  Verify: as the ticket's Requester, POST a comment → should succeed (was 403).

- [ ] **3. Remaining workflow transitions + role guards** — `backend/src/utils/ticketStateMachine.js`.
  Only Open→Assigned→InProgress exists; the rest of the workflow graph is missing.
  Verify: PATCH a ticket all the way to Resolved→Closed→Reopened→Assigned without a 400.

- [ ] **4. Retrofit 2 endpoints to the shared response format** — `backend/src/controllers/categoryController.js`, `notificationController.js` (`markRead`).
  Both use a raw try/catch that swallows errors instead of `asyncHandler`/`success()`/`fail()`.
  Verify: PATCH a bad notification id → should return a clean 404, not hang.

- [ ] **5. Input validation on ticket creation** — `backend/src/validators/ticketValidators.js`, `createTicketValidator`.
  Currently empty — any title/description length is accepted.
  Verify: POST a ticket with a 2-character title → should 400.

- [ ] **6. Rate limiting on a second endpoint** — `backend/src/middlewares/rateLimiter.js` (`ticketCreateRateLimiter`) + wire into `backend/src/routes/ticketRoutes.js`.
  A no-op placeholder exists but isn't built out or wired in.
  Verify: script 25+ rapid POST /api/tickets from one IP → should 429 past your limit.

- [ ] **7. Chat → notification bridge for offline participants** — `backend/src/services/chatService.js`, `sendMessage()`.
  Live chat works for open windows; offline participants get no bell notification.
  Verify: send a chat message while the other participant isn't viewing that ticket — they should get a notification.

- [ ] **8. `GET /api/health`** — `backend/src/controllers/healthController.js`.
  Currently returns a hardcoded placeholder instead of real uptime/DB status.
  Verify: `GET /api/health` should return real `uptimeSeconds`, `database`, and `timestamp` values.

- [ ] **9. One missing workflow unit test** — `backend/tests/unit/ticketStateMachine.test.js`.
  One illegal transition (`Open → Reopened`) isn't covered by any existing test.
  Verify: `npm test` shows your new case passing.

- [ ] **10. Custom header check on a second endpoint** — comment creation route in `backend/src/routes/ticketRoutes.js` + `backend/src/services/commentService.js`.
  Only ticket creation currently requires `x-request-id`.
  Verify: POST a comment without the header → should 400 once wired in.

- [ ] **11. `.populate()` on an unpopulated endpoint** — `backend/src/services/commentService.js`, `listComments()`.
  Comment authors currently come back as raw ids, not `{name, email, role}`.
  Verify: `GET` a ticket's comments — each `author` should be a populated object.

- [ ] **12. Design a compound index** — `backend/src/models/Ticket.js`.
  Access pattern is stated in the code comment — you decide the field order and justify it.
  Verify: confirm the index exists via `db.tickets.getIndexes()` in mongosh.

- [ ] **13. Second dashboard aggregation stage** — `backend/src/services/dashboardService.js`, `getSummary()`.
  `byStatus` is built; `byPriority` is an empty placeholder.
  Verify: `GET /api/dashboard/summary` → `byPriority` should show real counts.

- [ ] **14. Search-filter logic** — `backend/src/utils/ticketQueryBuilder.js`, `applySearchFilter()`.
  Verify: `GET /api/tickets?search=vpn` should only return matching tickets.

- [ ] **15. Sort logic** — `backend/src/utils/ticketQueryBuilder.js`, `resolveSort()`.
  Verify: `GET /api/tickets?sort=-priority` should return High-priority tickets first.

- [ ] **16. Pagination logic** — `backend/src/utils/ticketQueryBuilder.js`, `resolvePagination()`.
  Verify: `GET /api/tickets?page=2&limit=5` should return the next page, not the same one every time.

## Frontend (14)

- [ ] **1. `TicketContext` provider + `useTicketContext()`** — `frontend/src/context/TicketContext.jsx`, `fetchTickets()`.
  The ticket list currently never populates — this function is empty.
  Verify: visiting `/tickets` shows real tickets.

- [ ] **2. `FilterBar` search state** — `frontend/src/components/FilterBar.jsx`.
  The search box currently does nothing when you type in it.
  Verify: typing a search term filters the list ~400ms after you stop typing.

- [ ] **3. `Pagination` click handlers** — `frontend/src/components/Pagination.jsx`.
  Previous/Next buttons render but don't change pages.
  Verify: clicking Next/Previous changes which tickets are shown.

- [ ] **4. Ticket-list data fetching** — `frontend/src/pages/TicketList.jsx`.
  No `useEffect` currently calls `fetchTickets()` at all.
  Verify: the list loads on page visit and refetches when you change a filter or page.

- [ ] **5. `AbortController` cleanup** — `frontend/src/pages/TicketDetail.jsx`, `loadAll()`/its effect.
  Fetches aren't cancelled if you navigate away mid-load.
  Verify: confirm the abort guard fires (temporary console.log) when navigating away quickly.

- [ ] **6. `NotificationBell` dropdown + click-outside** — `frontend/src/components/NotificationBell.jsx`.
  Clicking the bell currently does nothing.
  Verify: clicking the bell opens the dropdown; clicking elsewhere closes it.

- [ ] **7. `ChatBox` send wiring** — `frontend/src/components/ChatBox.jsx`.
  The message input doesn't accept typing and Send does nothing.
  Verify: typing and sending a message shows it live for anyone else viewing that ticket.

- [ ] **8. `AttachmentUploader` upload flow** — `frontend/src/components/AttachmentUploader.jsx`, `handleFileChange()`.
  Choosing a file currently does nothing.
  Verify: choosing a file shows upload progress, then appears in the attachment list.

- [ ] **9. Wire `AppLayout` into two pages** — `frontend/src/App.jsx`.
  Ticket detail and Dashboard currently render without the sidebar/topbar.
  Verify: visiting a ticket or the dashboard shows the same sidebar/topbar as the ticket list.

- [ ] **10. Loading state on Dashboard** — `frontend/src/pages/Dashboard.jsx`.
  The page currently renders nothing at all while data loads.
  Verify: a loading indicator shows briefly before the real dashboard appears.

- [ ] **11. Extract a shared custom hook** — new file `frontend/src/hooks/useSocketSubscription.js`.
  `ChatBox` and `NotificationBell` each hand-roll the same "subscribe/unsubscribe" effect.
  Verify: after refactoring both to use the hook, chat and notifications still work exactly as before.

- [ ] **12. Client-side form validation feedback** — `frontend/src/components/CreateTicketModal.jsx`.
  Native HTML validation was removed; nothing stops an empty/too-short submission client-side.
  Verify: a 2-character title shows an inline error before you can submit.

- [ ] **13. Socket disconnect on logout** — `frontend/src/context/AuthContext.jsx`, `logout()`.
  A real bug: the socket is never disconnected on logout, so a second user logging in on
  the same tab can end up receiving the first user's live events.
  Verify: log out, log in as someone else, confirm you don't receive the previous user's events.

- [ ] **14. Empty-state UI on the ticket list** — `frontend/src/pages/TicketList.jsx`.
  An empty result currently just shows a blank grid.
  Verify: filter to zero matching tickets — see a clear "No tickets found" message.

---

## When you're done

All 30 boxes checked and `cd backend && npm test` passing is a good
finish line — every stubbed item has an existing test or a documented
manual check tied to it above.
