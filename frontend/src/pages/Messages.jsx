import { useEffect, useState } from 'react';
import { MessageCircle, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const EXAMPLE_QUESTIONS = [
  'Do you prefer practical or sentimental gifts?',
  "What's something you've wanted recently?",
  'Do you prefer sweet or savoury snacks?'
];

export function Messages({ eventName, eventId = '', onNotify }) {
  const [channel, setChannel] = useState('to-recipient');
  const [draft, setDraft] = useState('');
  const [threads, setThreads] = useState({ 'to-recipient': [], 'from-santa': [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    api(`/events/${eventId}/messages`)
      .then(data => {
        if (cancelled) return;
        const next = { 'to-recipient': [], 'from-santa': [] };
        for (const message of data.messages || []) {
          const direction = message.direction === 'from-santa' ? 'from-santa' : 'to-recipient';
          next[direction].push({
            id: message.id,
            from: message.sender,
            label: message.label,
            text: message.text,
            time: new Date(message.createdAt).toLocaleString()
          });
        }
        setThreads(next);
      })
      .catch(err => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [eventId]);

  const activeMessages = threads[channel] || [];

  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean || !eventId) return;
    setLoading(true);
    setError('');
    try {
      await api(`/events/${eventId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ eventId, direction: channel, text: clean })
      });
      setThreads(prev => ({
        ...prev,
        [channel]: [...(prev[channel] || []), {
          id: `message-${Date.now()}`,
          from: 'me',
          label: channel === 'to-recipient' ? 'You (Anonymous Santa)' : 'You (Recipient)',
          text: clean,
          time: 'Just now'
        }]
      }));
      setDraft('');
      onNotify?.({
        type: 'message',
        title: 'Anonymous message sent',
        body: 'Your message was delivered securely to the other participant.'
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="ANONYMOUS SANTA MESSAGES"
        title="Ask anything. Keep the secret."
        description={`Chat privately inside ${eventName}. Your name, city, and email stay hidden throughout the entire conversation.`}
      />

      <div className="messages-layout">
        <Panel
          title={channel === 'to-recipient' ? 'Thread: You → Your recipient' : 'Thread: Your Secret Santa → You'}
          subtitle="Identities are masked on both sides"
        >
          <div className="thread-tabs" role="tablist" aria-label="Anonymous message threads">
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'to-recipient'}
              className={channel === 'to-recipient' ? 'is-active' : ''}
              onClick={() => setChannel('to-recipient')}
            >
              <MessageCircle size={15} /> As Secret Santa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'from-santa'}
              className={channel === 'from-santa' ? 'is-active' : ''}
              onClick={() => setChannel('from-santa')}
            >
              <Sparkles size={15} /> From your Santa
            </button>
          </div>

          <div className="chat-window">
            {loading && <div className="notice">Loading or sending securely...</div>}
            {error && <div className="error-banner">{error}</div>}
            {!loading && !error && activeMessages.length === 0 && (
              <div className="empty-state"><p>No anonymous messages yet.</p></div>
            )}
            {activeMessages.map(m => (
              <div key={m.id} className={`chat-bubble ${m.from === 'me' ? 'is-me' : 'is-them'}`}>
                <span className="chat-sender">{m.label}</span>
                <p>{m.text}</p>
                <small>{m.time}</small>
              </div>
            ))}
          </div>

          {channel === 'to-recipient' && (
            <div className="quick-prompts">
              <small>Quick ideas:</small>
              {EXAMPLE_QUESTIONS.map(q => (
                <button
                  key={q}
                  type="button"
                  className="prompt-chip"
                  onClick={() => sendMessage(q)}
                  disabled={loading || !eventId}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            className="inline-form"
            style={{ marginBottom: 0, marginTop: 14 }}
            onSubmit={e => {
              e.preventDefault();
              sendMessage(draft);
            }}
          >
            <input
              value={draft}
              onChange={e => setDraft(e.target.value)}
              placeholder={
                channel === 'to-recipient'
                  ? 'Write an anonymous question for your recipient...'
                  : 'Reply anonymously to your Secret Santa...'
              }
            />
            <button className="btn primary" type="submit" disabled={!draft.trim() || loading || !eventId}>
              <Send size={15} /> Send
            </button>
          </form>
        </Panel>

        <aside>
          <Panel title="Privacy rules" subtitle="Built for surprises">
            <div className="notice" style={{ marginTop: 0 }}>
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              <b>DynamoDB-backed privacy</b>
              <p style={{ margin: '6px 0 0' }}>
                Messages are stored in DynamoDB and delivered only to the matched recipient or giver for this exchange. Cognito authentication and participant/assignment checks protect access.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
