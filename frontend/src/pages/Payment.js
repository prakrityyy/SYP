import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import './Payment.css';

const PAYMENT_METHODS = [
  { value: 'esewa',  label: 'eSewa',  icon: '💚', color: '#60BB46' },
  { value: 'khalti', label: 'Khalti', icon: '💜', color: '#5C2D91' },
  { value: 'card',   label: 'Card',   icon: '💳', color: '#1D3557' },
  { value: 'cash',   label: 'Cash at Pickup', icon: '💵', color: '#2DC653' },
];

const Payment = () => {
  const { bookingId } = useParams();
  
  const navigate      = useNavigate();

  const [booking,   setBooking]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [method,    setMethod]    = useState('esewa');
  const [processing,setProcessing]= useState(false);
  const [timeLeft,  setTimeLeft]  = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    API.get(`/bookings/${bookingId}`)
      .then(r => {
        setBooking(r.data.booking);
        // Count down soft lock
        const expires = new Date(r.data.booking.soft_lock_expires_at);
        const update = () => {
          const diff = Math.max(0, Math.floor((expires - Date.now()) / 1000));
          setTimeLeft(diff);
          if (diff <= 0) clearInterval(timerRef.current);
        };
        update();
        timerRef.current = setInterval(update, 1000);
      })
      .catch(() => { toast.error('Booking not found.'); navigate('/my-bookings'); })
      .finally(() => setLoading(false));
    return () => clearInterval(timerRef.current);
  }, [bookingId, navigate]);

  const handlePay = async () => {
    if (timeLeft === 0) { toast.error('Session expired. Please re-book.'); return; }
    setProcessing(true);
    try {
      await API.post('/payments', {
        booking_id:     parseInt(bookingId),
        payment_method: method,
      });
      toast.success('🎉 Payment successful! Booking confirmed.');
      navigate('/my-bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment failed.');
    } finally { setProcessing(false); }
  };

  if (loading) return <div style={{textAlign:'center',padding:'80px',color:'var(--gray-500)'}}>Loading booking...</div>;
  if (!booking) return null;

  const mins = Math.floor((timeLeft||0) / 60);
  const secs = (timeLeft||0) % 60;
  const isExpired = timeLeft === 0;

  return (
    <div className="payment-page container">
      <div className="pay-layout">
        {/* Summary – REQ-5.1 */}
        <div className="pay-summary card">
          <div className="card-body">
            <h2 className="pay-title">📋 Booking Summary</h2>
            <div className="pay-vehicle">
              <img src={booking.image_url || 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=400'}
                alt={booking.model_name} className="pay-vehicle-img" />
              <div>
                <div className="pay-vname">{booking.brand} {booking.model_name}</div>
                <div className="pay-vcolor">{booking.color}</div>
              </div>
            </div>

            <div className="summary-rows">
              <div className="summary-row"><span>Booking ID</span><strong>#{booking.id}</strong></div>
              <div className="summary-row"><span>Pick-up Date</span><strong>{new Date(booking.start_date).toLocaleDateString('en-NP',{day:'numeric',month:'long',year:'numeric'})}</strong></div>
              <div className="summary-row"><span>Return Date</span><strong>{new Date(booking.end_date).toLocaleDateString('en-NP',{day:'numeric',month:'long',year:'numeric'})}</strong></div>
              <div className="summary-row"><span>Duration</span><strong>{booking.total_days} day{booking.total_days>1?'s':''}</strong></div>
              <div className="summary-row"><span>Daily Rate</span><strong>NPR {parseFloat(booking.price_per_day||0).toLocaleString()}</strong></div>
              <div className="summary-row total-row"><span>Total Amount</span><strong className="total-amt">NPR {parseFloat(booking.total_price).toLocaleString()}</strong></div>
            </div>

            {booking.notes && (
              <div className="summary-note">📝 Note: {booking.notes}</div>
            )}
          </div>
        </div>

        {/* Payment */}
        <div className="pay-right">
          {/* Soft-lock timer */}
          <div className={`timer-card card ${isExpired ? 'expired' : timeLeft < 120 ? 'urgent' : ''}`}>
            <div className="card-body" style={{textAlign:'center'}}>
              {isExpired ? (
                <>⏰ <strong>Session Expired</strong> – <Link to={`/vehicles/${booking.vehicle_id}`}>Re-book vehicle</Link></>
              ) : (
                <>⏱️ Vehicle held for <strong className="timer-count">{mins}:{String(secs).padStart(2,'0')}</strong></>
              )}
            </div>
          </div>

          <div className="card" style={{marginTop:'16px'}}>
            <div className="card-body">
              <h3 style={{marginBottom:'20px',color:'var(--secondary)'}}>💳 Select Payment Method</h3>
              <div className="method-grid">
                {PAYMENT_METHODS.map(m => (
                  <label key={m.value} className={`method-option ${method === m.value ? 'selected' : ''}`}>
                    <input type="radio" name="method" value={m.value} checked={method === m.value}
                      onChange={() => setMethod(m.value)} />
                    <span className="method-icon" style={{background:`${m.color}22`,color:m.color}}>{m.icon}</span>
                    <span className="method-label">{m.label}</span>
                  </label>
                ))}
              </div>

              <div className="pay-total-bar">
                <span>Total to Pay</span>
                <span className="pay-total-amt">NPR {parseFloat(booking.total_price).toLocaleString()}</span>
              </div>

              <button onClick={handlePay} className="btn btn-primary btn-lg w-full"
                disabled={processing || isExpired} style={{marginTop:'16px'}}>
                {processing
                  ? <><span className="spinner" /> Processing...</>
                  : `Pay NPR ${parseFloat(booking.total_price).toLocaleString()} via ${PAYMENT_METHODS.find(m=>m.value===method)?.label}`
                }
              </button>

              <div className="pay-secure">🔒 Secured by 256-bit TLS encryption · PCI-DSS compliant</div>
            </div>
          </div>

          <div className="pay-cancel-link">
            <button onClick={() => { if(window.confirm('Cancel this booking?')) { API.put(`/bookings/${bookingId}/cancel`).then(()=>{toast.success('Booking cancelled.');navigate('/vehicles');}); }}} className="btn btn-ghost btn-sm w-full">
              Cancel Booking
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Payment;
