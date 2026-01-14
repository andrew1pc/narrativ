import React, { useState } from 'react';
import { analysisApi } from '../services/api';

function EventsCard({ events, positionId }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [eventType, setEventType] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [localEvents, setLocalEvents] = useState(events);

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDaysUntil = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = date - now;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Past';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `${diffDays} days`;
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!eventType || !eventDate) return;

    try {
      setSaving(true);
      const data = await analysisApi.addEvent(positionId, {
        event_type: eventType,
        event_date: eventDate,
        description
      });
      setLocalEvents([...localEvents, data.event]);
      setShowAddForm(false);
      setEventType('');
      setEventDate('');
      setDescription('');
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Sort events by date
  const sortedEvents = [...localEvents].sort(
    (a, b) => new Date(a.event_date) - new Date(b.event_date)
  );

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm text-gray-400 uppercase tracking-wide">
          Upcoming Events
        </h3>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="text-blue-400 hover:text-blue-300 text-sm"
        >
          + Add
        </button>
      </div>

      {/* Add Event Form */}
      {showAddForm && (
        <form onSubmit={handleAddEvent} className="mb-4 p-4 bg-gray-700/50 rounded-lg">
          <div className="space-y-3">
            <input
              type="text"
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              placeholder="Event type (e.g., Earnings)"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-sm focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-sm focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={saving || !eventType || !eventDate}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm disabled:opacity-50"
            >
              {saving ? 'Adding...' : 'Add Event'}
            </button>
          </div>
        </form>
      )}

      {/* Events List */}
      {sortedEvents.length > 0 ? (
        <div className="space-y-3">
          {sortedEvents.map((event, idx) => (
            <div key={idx} className="flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-200">{event.event_type}</div>
                {event.description && (
                  <div className="text-xs text-gray-500">{event.description}</div>
                )}
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-300">{formatDate(event.event_date)}</div>
                <div className={`text-xs ${
                  getDaysUntil(event.event_date) === 'Past'
                    ? 'text-gray-500'
                    : getDaysUntil(event.event_date) === 'Today'
                    ? 'text-yellow-400'
                    : 'text-gray-400'
                }`}>
                  {getDaysUntil(event.event_date)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          <p>No events tracked</p>
          <p className="text-sm mt-1">Add earnings, product launches, etc.</p>
        </div>
      )}
    </div>
  );
}

export default EventsCard;
