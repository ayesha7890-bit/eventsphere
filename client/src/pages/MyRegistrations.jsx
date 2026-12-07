import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api'; 

export default function MyRegistrations() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/registrations/my')
      .then((res) => {
        setApplications(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Applications load nahi ho sakein');
        setLoading(false);
      });
  }, []);

  function getStatusBadge(status) {
    const s = (status || 'pending').toLowerCase();
    if (s === 'approved') {
      return {
        color: 'var(--ok)',
        background: 'color-mix(in srgb, var(--ok) 12%, transparent)',
        border: '1px solid color-mix(in srgb, var(--ok) 35%, transparent)'
      };
    }
    if (s === 'rejected') {
      return {
        color: 'var(--red)',
        background: 'color-mix(in srgb, var(--red) 12%, transparent)',
        border: '1px solid color-mix(in srgb, var(--red) 35%, transparent)'
      };
    }
    return {
      color: 'var(--warn)',
      background: 'color-mix(in srgb, var(--warn) 12%, transparent)',
      border: '1px solid color-mix(in srgb, var(--warn) 35%, transparent)'
    };
  }

  if (loading) {
    return (
      <div className="wrap" style={{ padding: '4rem 20px', textAlign: 'center', color: 'var(--muted)' }}>
        Loading your applications...
      </div>
    );
  }

  if (error) {
    return (
      <div className="wrap" style={{ padding: '4rem 20px', textAlign: 'center', color: 'var(--red)' }}>
        {error}
      </div>
    );
  }

  return (
    <div className="wrap" style={{ padding: '2.5rem 20px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header Section */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: '2rem',
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--line)'
        }}
      >
        <div>
          <h1
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: '2rem',
              margin: 0,
              color: 'var(--text)'
            }}
          >
            My Expo Applications
          </h1>
          <p style={{ color: 'var(--muted)', margin: '6px 0 0', fontSize: '.92rem' }}>
            Track your exhibitor registration status and booth assignments
          </p>
        </div>

        <Link
          to="/expos"
          className="btn"
          style={{
            padding: '10px 20px',
            borderRadius: 8,
            textDecoration: 'none',
            fontWeight: 600,
            fontSize: '.9rem',
            boxShadow: '0 4px 16px color-mix(in srgb, var(--red) 25%, transparent)'
          }}
        >
          + Apply for New Expo
        </Link>
      </div>

      {/* Empty State */}
      {applications.length === 0 ? (
        <div
          style={{
            background: 'linear-gradient(145deg, color-mix(in srgb, var(--text) 3%, transparent), color-mix(in srgb, var(--text) 1%, transparent))',
            border: '1px solid var(--line)',
            borderRadius: 14,
            padding: '3.5rem 2rem',
            textAlign: 'center'
          }}
        >
          <p style={{ color: 'var(--muted)', fontSize: '1.05rem', marginBottom: '1.25rem' }}>
            You have not applied for any expos yet. Browse upcoming expos and submit your exhibitor application to showcase your company.
          </p>
          <Link to="/expos" className="btn" style={{ padding: '10px 22px', borderRadius: 8 }}>
            Explore Upcoming Expos
          </Link>
        </div>
      ) : (
        /* Cards Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))',
            gap: '1.5rem'
          }}
        >
          {applications.map((app) => {
            const badgeStyle = getStatusBadge(app.status);
            const isApproved = (app.status || '').toLowerCase() === 'approved';

            return (
              <div
                key={app._id}
                style={{
                  background: 'linear-gradient(160deg, var(--surf) 0%, var(--bg) 100%)',
                  border: '1px solid var(--line)',
                  borderRadius: 14,
                  padding: '1.5rem',
                  boxShadow: '0 10px 30px color-mix(in srgb, var(--shadow-c) 27%, transparent)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div>
                  {/* Card Top: Expo Title & Status Pill */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                      marginBottom: '1.25rem',
                      paddingBottom: '1rem',
                      borderBottom: '1px solid color-mix(in srgb, var(--text) 6%, transparent)'
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontFamily: 'Playfair Display, serif',
                          fontSize: '1.3rem',
                          margin: '0 0 6px 0',
                          color: 'var(--text)'
                        }}
                      >
                        {app.expo?.title || 'Expo'}
                      </h3>
                      <div style={{ fontSize: '.85rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>📍 {app.expo?.location || 'Venue TBA'}</span>
                        {app.expo?.startDate && (
                          <span>• {new Date(app.expo.startDate).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>

                    <span
                      style={{
                        ...badgeStyle,
                        padding: '4px 12px',
                        borderRadius: 20,
                        fontSize: '.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.6px',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {app.status || 'Pending'}
                    </span>
                  </div>

                  {/* Card Details Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '12px',
                      background: 'color-mix(in srgb, var(--text) 2%, transparent)',
                      padding: '14px',
                      borderRadius: 10,
                      border: '1px solid color-mix(in srgb, var(--text) 4%, transparent)',
                      marginBottom: '1.25rem'
                    }}
                  >
                    <div>
                      <span style={{ display: 'block', fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Company
                      </span>
                      <strong style={{ fontSize: '.92rem', color: 'var(--text)' }}>
                        {app.companyName}
                      </strong>
                    </div>

                    <div>
                      <span style={{ display: 'block', fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Category
                      </span>
                      <strong style={{ fontSize: '.92rem', color: 'var(--text)' }}>
                        {app.category}
                      </strong>
                    </div>

                    <div>
                      <span style={{ display: 'block', fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Preferred Booth
                      </span>
                      <strong style={{ fontSize: '.92rem', color: 'var(--text)', textTransform: 'capitalize' }}>
                        {app.preferredBoothSize || 'Standard'}
                      </strong>
                    </div>

                    <div>
                      <span style={{ display: 'block', fontSize: '.72rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Assigned Booth
                      </span>
                      {app.assignedBooth ? (
                        <strong style={{ fontSize: '.95rem', color: 'var(--ok)' }}>
                          {app.assignedBooth.code}
                        </strong>
                      ) : (
                        <span style={{ fontSize: '.85rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                          Not assigned yet
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                
{/* Action Button */}
{isApproved ? (
  <Link
    to={`/expos/${app.expo?._id}/booth`}
    className="btn"
    style={{
      display: 'block',
      textAlign: 'center',
      width: '100%',
      padding: '10px',
      borderRadius: 8,
      fontWeight: 600,
      fontSize: '.9rem',
      textDecoration: 'none'
    }}
  >
    Select / Manage Booth on Floor Plan
  </Link>
) : (
                  <div
                    style={{
                      textAlign: 'center',
                      fontSize: '.82rem',
                      color: 'var(--muted)',
                      padding: '8px',
                      borderRadius: 8,
                      background: 'color-mix(in srgb, var(--text) 2%, transparent)'
                    }}
                  >
                    {app.status?.toLowerCase() === 'rejected'
                      ? 'Application was not approved by organizer'
                      : 'Booth selection unlocks once organizer approves'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}