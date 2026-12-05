import { useEffect, useState } from 'react';
import api from '../../api/api';

const REFRESH_MS = 10000; // har 10 second baad data dobara aayega

function Kpi({ label, value, hint, accent, meter, small }) {
  return (
    <div className={'kpi' + (small ? ' kpi-sm' : '')} style={{ '--accent': accent }}>
      <div className="kpi-label"><i /> {label}</div>
      <div className="kpi-value">{Number(value).toLocaleString()}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
      {meter != null && (
        <div className="kpi-meter"><span style={{ width: meter + '%' }} /></div>
      )}
    </div>
  );
}

function Section({ title, caption }) {
  return (
    <div className="dash-section">
      <h3>{title}</h3>
      {caption && <span>{caption}</span>}
    </div>
  );
}

function Skeleton() {
  return (
    <>
      <div className="dash-head">
        <div>
          <p className="dash-eyebrow">Admin overview</p>
          <h2>Dashboard</h2>
        </div>
      </div>
      <div className="kpi-grid" style={{ marginTop: 24 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skel" style={{ height: 128 }} />
        ))}
      </div>
    </>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    let alive = true;

    async function load() {
      if (document.hidden) return; // tab chhupa ho to request na bhejo
      try {
        const [reports, analytics] = await Promise.all([
          api.get('/admin/reports'),
          api.get('/admin/analytics')
        ]);
        if (!alive) return;
        setData({ ...reports.data, analytics: analytics.data });
        setUpdatedAt(new Date());
        setError('');
      } catch (err) {
        if (alive) setError(err.response?.data?.message || 'Reports load nahi hue');
      }
    }

    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', load); // tab wapas khule to foran refresh

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  if (!data && error) return <p className="error">{error}</p>;
  if (!data) return <Skeleton />;

  const { totals, registrations, perExpo, analytics } = data;
  const occupancy = totals.booths ? Math.round((totals.assignedBooths / totals.booths) * 100) : 0;
  const appTotal = registrations.pending + registrations.approved + registrations.rejected;
  const segments = [
    ['Pending', registrations.pending, 'var(--warn)'],
    ['Approved', registrations.approved, 'var(--ok)'],
    ['Rejected', registrations.rejected, 'var(--red-l)']
  ];
  const maxBookmarks = Math.max(1, ...analytics.topSessions.map((s) => s.bookmarks));

  return (
    <>
      <div className="dash-head">
        <div>
          <p className="dash-eyebrow">Admin overview</p>
          <h2>Dashboard</h2>
          <p className="dash-sub">A live snapshot of expos, exhibitors and attendee activity.</p>
        </div>
        <div className="live-pill">
          <span className="live-dot" />
          Live{updatedAt && ' · ' + updatedAt.toLocaleTimeString()}
        </div>
      </div>
      {error && <p className="error">Refresh failed: {error}</p>}

      <div className="kpi-grid" style={{ marginTop: 24 }}>
        <Kpi label="Expos" value={totals.expos} accent="var(--pur)" hint="Total events created" />
        <Kpi label="Exhibitors" value={totals.exhibitors} accent="var(--red)" hint="Registered companies" />
        <Kpi label="Attendees" value={totals.attendees} accent="var(--pur-l)" hint="Registered users" />
        <Kpi label="Sessions" value={totals.sessions} accent="var(--ok)" hint="Scheduled talks" />
        <Kpi label="Booths" value={totals.booths} accent="var(--warn)" hint="Across all expos" />
        <Kpi
          label="Booths assigned"
          value={totals.assignedBooths}
          accent="var(--ok)"
          hint={occupancy + '% occupied'}
          meter={occupancy}
        />
      </div>

      <Section title="Attendee engagement" caption="How people interact with your expos" />
      <div className="kpi-grid cols-4">
        <Kpi small label="Registrations" value={analytics.totals.registrations} accent="var(--pur)" />
        <Kpi small label="Unique attendees" value={analytics.totals.uniqueAttendees} accent="var(--pur-l)" />
        <Kpi small label="Bookmarks" value={analytics.totals.bookmarks} accent="var(--warn)" />
        <Kpi small label="Inquiries" value={analytics.totals.inquiries} accent="var(--red)" />
      </div>

      <Section title="Session popularity" caption="Top 10 by bookmarks" />
      <div className="panel">
        {analytics.topSessions.length === 0 ? (
          <p className="dash-empty">No sessions yet</p>
        ) : (
          <ol className="pop-list">
            {analytics.topSessions.map((s, i) => (
              <li key={i}>
                <span className="pop-rank">{i + 1}</span>
                <div className="pop-main">
                  <div className="pop-title">{s.title}</div>
                  <div className="sub-line">{s.expo}{s.room ? ' · ' + s.room : ''}</div>
                  <div className="pop-bar">
                    <span style={{ width: (s.bookmarks / maxBookmarks) * 100 + '%' }} />
                  </div>
                </div>
                <span className="pop-count">{s.bookmarks}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <Section title="Booth traffic" caption={(analytics.totals.boothVisits || 0) + ' attendee interactions in total'} />
      <div className="panel">
        {(analytics.topBooths || []).length === 0 ? (
          <p className="dash-empty">No booth interactions yet</p>
        ) : (
          <ol className="pop-list">
            {analytics.topBooths.map((b, i) => (
              <li key={i}>
                <span className="pop-rank">{i + 1}</span>
                <div className="pop-main">
                  <div className="pop-title">{b.company}</div>
                  <div className="sub-line">{b.booth ? 'Booth ' + b.booth + ' · ' : ''}{b.visitors} visitor(s)</div>
                </div>
                <span className="pop-count">{b.visits}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <Section title="Per expo" caption="Attendance and exhibitor applications" />
      <div className="dash-grid-2">
        <div className="panel">
          <h4>Attendees</h4>
          {analytics.perExpo.length === 0 ? (
            <p className="dash-empty">No expos yet</p>
          ) : (
            <table className="dash-table">
              <thead>
                <tr><th>Expo</th><th>Attendees</th><th>Bookmarks</th><th>Inquiries</th></tr>
              </thead>
              <tbody>
                {analytics.perExpo.map((r, i) => (
                  <tr key={i}>
                    <td>{r.title}</td><td>{r.attendees}</td><td>{r.bookmarks}</td><td>{r.inquiries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="panel">
          <h4>Exhibitor applications</h4>
          <div className="status-bar">
            {segments.map(([name, value, color]) => (
              <span
                key={name}
                style={{ width: (appTotal ? (value / appTotal) * 100 : 0) + '%', background: color }}
              />
            ))}
          </div>
          <div className="status-legend">
            {segments.map(([name, value, color]) => (
              <div key={name}>
                <i style={{ background: color }} /> {name} <b>{value}</b>
              </div>
            ))}
          </div>

          <table className="dash-table" style={{ marginTop: 20 }}>
            <thead>
              <tr><th>Expo</th><th>Applied</th><th>Approved</th></tr>
            </thead>
            <tbody>
              {perExpo.length === 0 && (
                <tr><td colSpan="3" className="dash-empty">No applications yet</td></tr>
              )}
              {perExpo.map((r, i) => (
                <tr key={i}>
                  <td>{r.title}</td><td>{r.total}</td><td>{r.approved}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}