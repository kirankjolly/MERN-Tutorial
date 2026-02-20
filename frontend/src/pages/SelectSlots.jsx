import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingAPI } from '../utils/api';
import './SelectSlots.css';

const SelectSlots = () => {
  console.log('🎨 SelectSlots component render', new Date().toISOString());

  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlots, setSelectedSlots] = useState([]);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [tempSelectedSlots, setTempSelectedSlots] = useState([]);

  const topics = [
    'Topic 1',
    'Topic 2',
    'Topic 3',
    'Topic 4',
    'Topic 5',
    'Topic 6',
    'Topic 7'
  ];

  useEffect(() => {
    const effectId = Math.random().toString(36).substring(7);
    console.log(`🔄 [${effectId}] SelectSlots useEffect triggered, currentDate:`, currentDate);

    const abortController = new AbortController();

    const fetchData = async () => {
      setLoading(true);
      try {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;

        console.log(`📡 [${effectId}] Fetching data for ${year}-${month}`);

        // Fetch both in parallel with abort signal
        const [slotsResponse, bookingsResponse] = await Promise.all([
          bookingAPI.getSlots(year, month, abortController.signal),
          bookingAPI.getMyBookings(year, month, abortController.signal)
        ]);

        console.log(`✅ [${effectId}] Data fetched successfully`);
        setAvailableSlots(slotsResponse.data.slots);
        setBookedSlots(bookingsResponse.data.slots || []);
      } catch (error) {
        if (error.name === 'CanceledError' || error.name === 'AbortError') {
          console.log(`🚫 [${effectId}] Request cancelled`);
        } else {
          console.error(`❌ [${effectId}] Error fetching data:`, error);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Cleanup function - abort requests
    return () => {
      console.log(`🧹 [${effectId}] Cleanup: Aborting requests`);
      abortController.abort();
    };
  }, [currentDate]);

  const changeMonth = (increment) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + increment);
    setCurrentDate(newDate);
    setSelectedSlots([]);
  };

  const isSlotBooked = (date) => {
    const dateStr = new Date(date).toISOString().split('T')[0];
    return bookedSlots.some(slot => {
      const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
      return slotDateStr === dateStr;
    });
  };

  const isSlotSelected = (date) => {
    const dateStr = new Date(date).toISOString().split('T')[0];
    return selectedSlots.some(slot => {
      const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
      return slotDateStr === dateStr;
    });
  };

  const toggleSlot = (slot) => {
    const dateStr = new Date(slot.date).toISOString().split('T')[0];

    if (isSlotBooked(slot.date)) {
      return; // Can't select already booked slots
    }

    if (isSlotSelected(slot.date)) {
      setSelectedSlots(selectedSlots.filter(s => {
        const sDateStr = new Date(s.date).toISOString().split('T')[0];
        return sDateStr !== dateStr;
      }));
    } else {
      setSelectedSlots([...selectedSlots, slot]);
    }
  };

  const handleSubmit = () => {
    if (selectedSlots.length === 0) {
      alert('Please select at least one slot');
      return;
    }
    setTempSelectedSlots([...selectedSlots]);
    setShowModal(true);
  };

  const confirmBooking = async () => {
    try {
      await bookingAPI.bookSlots(selectedSlots);
      setShowModal(false);
      navigate('/scheduled-classes');
    } catch (error) {
      console.error('Error booking slots:', error);
      alert('Error booking slots. Please try again.');
    }
  };

  const deleteFromModal = (date) => {
    const dateStr = new Date(date).toISOString().split('T')[0];
    const updated = tempSelectedSlots.filter(slot => {
      const sDateStr = new Date(slot.date).toISOString().split('T')[0];
      return sDateStr !== dateStr;
    });
    setTempSelectedSlots(updated);
    setSelectedSlots(updated);
  };

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDay = firstDay.getDay();

    const weeks = [];
    let days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < startDay; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split('T')[0];

      const slot = availableSlots.find(s => {
        const slotDateStr = new Date(s.date).toISOString().split('T')[0];
        return slotDateStr === dateStr;
      });

      const isBooked = isSlotBooked(date);
      const isSelected = isSlotSelected(date);
      const isSelectable = slot && !isBooked;

      let className = 'calendar-day';
      if (isBooked) className += ' booked';
      else if (isSelected) className += ' selected';
      else if (isSelectable) className += ' selectable';

      days.push(
        <div
          key={day}
          className={className}
          onClick={() => slot && !isBooked && toggleSlot(slot)}
        >
          {slot && (
            <>
              <div className="day-info">
                <span className="day-label">Day {slot.day}</span>
                <span className="topic-label">{slot.topic}</span>
              </div>
              <div className="day-number">{day < 10 ? `0${day}` : day}</div>
            </>
          )}
          {!slot && <div className="day-number">{day}</div>}
        </div>
      );

      if (days.length === 7) {
        weeks.push(<div key={`week-${weeks.length}`} className="calendar-week">{days}</div>);
        days = [];
      }
    }

    if (days.length > 0) {
      while (days.length < 7) {
        days.push(<div key={`empty-end-${days.length}`} className="calendar-day empty"></div>);
      }
      weeks.push(<div key={`week-${weeks.length}`} className="calendar-week">{days}</div>);
    }

    return weeks;
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="select-slots-container">
      <div className="calendar-section">
        <h2 className="section-title">Select your slots</h2>

        <div className="calendar-header">
          <div className="weekday">Sun</div>
          <div className="weekday">Mon</div>
          <div className="weekday">Tue</div>
          <div className="weekday">Wed</div>
          <div className="weekday">Thu</div>
          <div className="weekday">Fri</div>
          <div className="weekday">Sat</div>
        </div>

        <div className="calendar-grid">
          {renderCalendar()}
        </div>
      </div>

      <div className="schedule-section">
        <div className="schedule-header">
          <button onClick={() => changeMonth(-1)} className="nav-button">&lt;</button>
          <h2 className="schedule-title">
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <button onClick={() => changeMonth(1)} className="nav-button">&gt;</button>
        </div>

        <div className="monthly-schedule">
          <h3>Monthly Schedule</h3>
          <div className="time-slots">
            <div className="time-slot">
              <span>🕐</span> 09:00 hs
            </div>
            <div className="time-slot">06:00 hs</div>
          </div>

          <div className="topic-list">
            {topics.map((topic, index) => (
              <div key={index} className="topic-item">
                <strong>Day {index + 1}:</strong> {topic}
              </div>
            ))}
          </div>

          <button onClick={handleSubmit} className="submit-button">
            Submit
          </button>

          <div className="contact-info">
            <div className="social-icons">
              <span>📷</span>
              <span>👤</span>
              <span>🐦</span>
              <span>📱</span>
            </div>
            <p>For inquiry : +44 123456789</p>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            <h2>Selected Slots</h2>

            <div className="modal-slots">
              {tempSelectedSlots
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map((slot, index) => {
                  const date = new Date(slot.date);
                  return (
                    <div key={index} className="modal-slot-item">
                      <div className="slot-header">{index + 1}st Schedule</div>
                      <div className="slot-card">
                        <div className="slot-date">{date.getDate() < 10 ? `0${date.getDate()}` : date.getDate()}</div>
                        <div className="slot-info">
                          <div>Day {slot.day}</div>
                          <div>{slot.topic}</div>
                        </div>
                      </div>
                      <button onClick={() => deleteFromModal(slot.date)} className="delete-button">
                        Delete
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="cancel-button">
                Cancel
              </button>
              <button onClick={confirmBooking} className="ok-button">
                Ok
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectSlots;
