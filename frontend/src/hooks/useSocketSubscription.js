// TODO(STUDENT): Extract a custom hook for a pattern currently duplicated
// across two components: components/ChatBox.jsx and
// components/NotificationBell.jsx both do the exact same thing in their
// own setup `useEffect` - subscribe to a socket event on mount, unsubscribe
// on unmount:
//
//   useEffect(() => {
//     const unsubscribe = onSomething(handler);
//     return unsubscribe;
//   }, [...]);
//
// (ChatBox.jsx's version is folded into a larger setup effect alongside
// joining the ticket room; NotificationBell.jsx's is simpler and closer to
// the shape above.)
//
// Build: a hook here, e.g. `useSocketSubscription(subscribeFn, handler)`,
// that wraps that exact "subscribe then return the unsubscribe function"
// useEffect once, so neither component has to hand-roll it.
// Pattern to follow: hooks/useDebounce.js in this same folder is the only
// other custom hook in the app - notice it's a plain function starting
// with `use`, calling other hooks (useState/useEffect) internally, and
// returning whatever the calling component needs. This hook doesn't need
// to return anything (a subscription has no meaningful "current value"),
// it just needs to run the effect.
// Then: update components/NotificationBell.jsx to call
// `useSocketSubscription(onNotification, handler)` instead of its current
// inline useEffect for that subscription (its data-fetching effect can
// stay separate - only the "listen for live socket events" half moves
// into this hook).
// Test it: chat and notifications should both keep working exactly as
// before after the refactor - this is a code-quality exercise (removing
// duplication), not a behavior change. Confirm by grep-ing the two
// component files for "useEffect" - the socket-subscription one should be
// gone from both, replaced by a single call to this hook.

export default function useSocketSubscription(subscribeFn, handler) {
  // left blank intentionally - see the TODO above
}
