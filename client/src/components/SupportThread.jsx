import '../pages/support.css';

// Ek support ticket ki poori baat-cheet. Exhibitor aur admin dono pages isi ko use karte hain.
export default function SupportThread({ ticket, userLabel, meta, actions, canReply, value, onChange, onSend }) {
  return (
    <div className="sup-ticket">
      <div className="sup-ticket-head">
        <div style={{ minWidth: 0 }}>
          <h4>{ticket.subject}</h4>
          {meta && <div className="sup-meta">{meta}</div>}
        </div>
        <div className="sup-head-right">
          <span className={'sup-badge ' + (ticket.status === 'open' ? 'open' : 'closed')}>{ticket.status}</span>
          {actions}
        </div>
      </div>

      <div className="sup-thread">
        {ticket.messages.map((m, i) => (
          <div key={i} className={'sup-bubble ' + (m.from === 'admin' ? 'from-admin' : 'from-user')}>
            <div className="sup-who">
              {m.from === 'admin' ? 'Organizer' : userLabel} · {new Date(m.at).toLocaleString()}
            </div>
            <div className="sup-text">{m.text}</div>
          </div>
        ))}
      </div>

      {canReply ? (
        <div className="sup-reply">
          <input
            type="text"
            placeholder="Write a reply..."
            value={value}
            maxLength={2000}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSend()}
          />
          <button type="button" className="btn btn-red" disabled={!value.trim()} onClick={onSend}>
            Send
          </button>
        </div>
      ) : (
        <p className="sup-closed">This request is closed.</p>
      )}
    </div>
  );
}