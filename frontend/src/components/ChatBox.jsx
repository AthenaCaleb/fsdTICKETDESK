import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import * as chatService from '../services/chatService';
import { joinTicketRoom, leaveTicketRoom, sendChatMessage, onChatMessage } from '../sockets/socketClient';

/**
 * Per-ticket live chat. History is loaded once via REST (the persisted
 * source of truth); the socket room is joined on mount and left on
 * unmount, and new messages arrive purely as a real-time push on top of
 * that initial history - a page refresh always re-hydrates from REST, so
 * a missed socket event never permanently loses a message.
 */
export default function ChatBox({ ticketId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState(null);
  const [joined, setJoined] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;

    async function setup() {
      try {
        const history = await chatService.getChatHistory(ticketId);
        if (cancelled) return;
        setMessages(history);

        await joinTicketRoom(ticketId);
        if (cancelled) return;
        setJoined(true);

        unsubscribe = onChatMessage((message) => {
          if (message.ticket === ticketId || message.ticket?._id === ticketId) {
            setMessages((prev) => [...prev, message]);
          }
        });
      } catch (err) {
        if (!cancelled) setError(err.message || 'Unable to load chat');
      }
    }

    setup();

    return () => {
      cancelled = true;
      unsubscribe();
      leaveTicketRoom(ticketId);
    };
  }, [ticketId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    if (!draft.trim()) return;
    try {
      await sendChatMessage(ticketId, draft.trim());
      setDraft('');
    } catch (err) {
      setError(err.message || 'Failed to send message');
    }
  }

  return (
    <div className="chat-box">
      <h4>Live Chat</h4>
      {error && <p className="form-error">{error}</p>}
      <div className="chat-messages">
        {messages.map((m) => (
          <div key={m.id || m._id} className={`chat-message ${m.sender?._id === user.id ? 'own' : ''}`}>
            <span className="chat-sender">{m.sender?.name || 'Unknown'}</span>
            <span className="chat-text">{m.message}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={joined ? 'Type a message...' : 'Connecting...'}
          disabled={!joined}
        />
        <button type="submit" disabled={!joined || !draft.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
