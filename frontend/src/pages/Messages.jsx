import { useState } from 'react';
import { MessageCircle, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';

const EXAMPLE_QUESTIONS = [
  'Do you prefer practical or sentimental gifts?',
  "What's something you've wanted recently?",
  'Do you prefer sweet or savoury snacks?'
];

export function Messages({ eventName, onNotify }) {
  const [channel, setChannel] = useState('to-recipient');
  const [draft, setDraft] = useState('');
  const [threads, setThreads] = useState({
    'to-recipient': [
      {
        id: 'm1',
        from: 'me',
        label: 'You (Anonymous Santa)',
        text: 'Hi! Do you prefer practical or sentimental gifts?',
        time: 'Today · 2:15 PM'
      },
      {
        id: 'm2',
        from: 'them',
        label: 'Your recipient',
        text: 'Ooh, definitely cozy & practical things I can use every day!',
        time: 'Today · 2:42 PM'
      }
    ],
    'from-santa': [
      {
        id: 's1',
        from: 'them',
        label: 'Your Secret Santa',
        text: 'Quick question — do you prefer sweet or savoury snacks?',
        time: 'Yesterday · 7:10 PM'
      }
    ]
  });

  const activeMessages = threads[channel] || [];

  function sendMessage(text) {
    const clean = text.trim();
    if (!clean) return;
    const msg = {
      id: `local-${Date.now()}`,
      from: 'me',
      label: channel === 'to-recipient' ? 'You (Anonymous Santa)' : 'You (Recipient)',
      text: clean,
      time: 'Just now'
    };
    setThreads(prev => ({
      ...prev,
      [channel]: [...(prev[channel] || []), msg]
    }));
    setDraft('');
    onNotify?.({
      type: 'message',
      title: 'Anonymous message sent',
      body:
        channel === 'to-recipient'
          ? 'Your anonymous question is queued for your recipient.'
          : 'Your anonymous reply is queued for your Secret Santa.'
    });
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
            <button className="btn primary" type="submit" disabled={!draft.trim()}>
              <Send size={15} /> Send
            </button>
          </form>
        </Panel>

        <aside>
          <Panel title="Privacy rules" subtitle="Built for surprises">
            <div className="notice" style={{ marginTop: 0 }}>
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              <b>Backend requirement</b>
              <p style={{ margin: '6px 0 0' }}>
                Cross-device anonymous messaging requires a teammate-deployed endpoint (<code>GET/POST /events/&#123;eventId&#125;/messages</code>) backed by DynamoDB with Cognito auth. Messages sent here demonstrate the UI preview in memory only and are not saved to <code>localStorage</code>.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
