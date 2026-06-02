import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import toast from 'react-hot-toast';

const statusColor = {
  pending:   'badge-warning',
  confirmed: 'badge-info',
  active:    'badge-success',
  completed: 'badge-secondary',
  cancelled: 'badge-danger',
};

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading]   = useState(true);

  function loadBookings() {
    setLoading(true);
    API.get('/bookings/my')
      .then(r => setBookings(r.data.bookings || []))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadBookings(); }, []);

  function cancelBooking(id) {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    API.put(`/bookings/${id}/cancel`)
      .then(() => { toast.success('Booking cancelled.'); loadBookings(); })
      .catch(err => toast.error(err.response?.data?.message || 'Cancel failed.'));
  }

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 0', textAlign: 'center', color: 'var(--gray-500)' }}>
        Loading your bookings...
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '32px 0 64px' }}>
      <div className="page-header">
        <h1 className="page-title">📅 My Bookings</h1>
        <p style={{ color: 'var(--gray-500)', marginTop: 4 }}>Track all your vehicle rental history</p>
      </div>

      {bookings.length === 0 ? (
        <div className="empty-state">
          <div className="icon">📭</div>
          <h3>No bookings yet</h3>
          <p>Browse our vehicles and make your first booking!</p>
          <Link to="/vehicles" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Vehicles</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {bookings.map(b => (
            <div key={b.id} className="card">
              <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', gap: 20, alignItems: 'center' }}>
                <img
                  src={b.image_url || 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=300'}
                  alt={b.model_name}
                  style={{ width: 80, height: 60, objectFit: 'cover', borderRadius: 8 }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <strong style={{ fontSize: 16, color: 'var(--secondary)' }}>{b.brand} {b.model_name}</strong>
                    <span className={`badge ${statusColor[b.status] || 'badge-secondary'}`}>{b.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--gray-500)', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <span>📅 {new Date(b.start_date).toLocaleDateString()} → {new Date(b.end_date).toLocaleDateString()}</span>
                    <span>🕐 {b.total_days} day{b.total_days > 1 ? 's' : ''}</span>
                    <span style={{ color: 'var(--primary)', fontWeight: 700 }}>NPR {parseFloat(b.total_price).toLocaleString()}</span>
                    <span>Booking #{b.id}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                  {b.status === 'pending' && (
                    <div style={{ fontSize: 12, color: '#854d0e', background: '#fef9c3', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                      ⏳ Awaiting admin approval
                    </div>
                  )}
                  {b.status === 'confirmed' && (
                    <div style={{ fontSize: 12, color: '#166534', background: '#dcfce7', padding: '4px 10px', borderRadius: 6, fontWeight: 600 }}>
                      ✅ Approved — ready to ride!
                    </div>
                  )}
                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b.id)}>Cancel</button>
                  )}
                  {b.status === 'completed' && (
                    <Link to={`/review/${b.id}`} className="btn btn-outline btn-sm">Write Review ⭐</Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyBookings;
