import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { bookingAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './ScheduledClasses.css';

const ScheduledClasses = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const user = useSelector(state => state.user.data);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [groupedSlots, setGroupedSlots] = useState({});

  useEffect(() => {
    const abortController = new AbortController();

    const fetchBookedSlots = async () => {
      try {
        const response = await bookingAPI.getMyBookings(undefined, undefined, abortController.signal);
        setBookedSlots(response.data.slots || []);
        groupSlotsByMonth(response.data.slots || []);
      } catch (error) {
        if (error.name === 'CanceledError' || error.name === 'AbortError') {
          console.log('🚫 ScheduledClasses: Request cancelled');
        } else {
          console.error('Error fetching bookings:', error);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBookedSlots();

    return () => {
      console.log('🧹 ScheduledClasses: Aborting request');
      abortController.abort();
    };
  }, []);

  const groupSlotsByMonth = (slots) => {
    const grouped = {};

    slots.forEach(slot => {
      const date = new Date(slot.date);
      const monthYear = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }

      grouped[monthYear].push(slot);
    });

    // Sort slots within each month
    Object.keys(grouped).forEach(key => {
      grouped[key].sort((a, b) => new Date(a.date) - new Date(b.date));
    });

    setGroupedSlots(grouped);
  };

  const handleDelete = async (date) => {
    if (!window.confirm('Are you sure you want to delete this slot?')) {
      return;
    }

    try {
      const response = await bookingAPI.deleteSlot(date);
      setBookedSlots(response.data.slots || []);
      groupSlotsByMonth(response.data.slots || []);
    } catch (error) {
      console.error('Error deleting slot:', error);
      alert('Error deleting slot. Please try again.');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="scheduled-classes-container">
      <div className="header">
        <h1>Scheduled Classes</h1>
        <div className="header-actions">
          <button onClick={() => navigate('/select-slots')} className="add-slot-button">
            Add New Slot
          </button>
          <button onClick={handleLogout} className="logout-button">
            Logout {user?.firstName} {user?.lastName}
          </button>
        </div>
      </div>

      {bookedSlots.length === 0 ? (
        <div className="empty-state">
          <p>No scheduled classes yet.</p>
          <button onClick={() => navigate('/select-slots')} className="add-first-slot-button">
            Book Your First Slot
          </button>
        </div>
      ) : (
        <div className="scheduled-grid">
          {Object.keys(groupedSlots)
            .sort((a, b) => new Date(a) - new Date(b))
            .map((monthYear) => (
              <div key={monthYear} className="month-section">
                <h2 className="month-title">{monthYear}</h2>

                <div className="slots-grid">
                  {groupedSlots[monthYear].map((slot, index) => {
                    const date = new Date(slot.date);
                    const day = date.getDate();

                    return (
                      <div key={index} className="slot-card">
                        <div className="slot-content">
                          <div className="slot-day-topic">
                            <div className="slot-day">Day {slot.day}</div>
                            <div className="slot-topic">{slot.topic}</div>
                          </div>

                          <div className="slot-date-display">
                            {day < 10 ? `0${day}` : day}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDelete(slot.date)}
                          className="delete-slot-button"
                        >
                          Delete
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};

export default ScheduledClasses;
