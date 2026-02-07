import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const CalendarView = () => {
  const [events, setEvents] = useState([]);
  const [currentMonth] = useState(new Date());

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/calendar/events`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEvents(response.data);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getEventsForDay = (day) => {
    return events.filter((event) => isSameDay(new Date(event.date), day));
  };

  return (
    <Card className="glass p-6 rounded-2xl" data-testid="calendar-view">
      <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit' }}>
        School Calendar - {format(currentMonth, 'MMMM yyyy')}
      </h2>

      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="text-center font-semibold text-sm text-muted-foreground p-2">
            {day}
          </div>
        ))}

        {daysInMonth.map((day, idx) => {
          const dayEvents = getEventsForDay(day);
          return (
            <motion.div
              key={idx}
              whileHover={{ scale: 1.05 }}
              className={`min-h-[80px] p-2 rounded-xl border ${
                isToday(day)
                  ? 'bg-gradient-to-br from-blue-500 to-purple-500 text-white border-blue-600'
                  : 'bg-white/50 border-gray-200'
              }`}
            >
              <div className="text-sm font-semibold mb-1">{format(day, 'd')}</div>
              {dayEvents.length > 0 && (
                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((event) => (
                    <div
                      key={event.id}
                      className={`text-[10px] p-1 rounded ${
                        isToday(day) ? 'bg-white/20' : 'bg-blue-100 text-blue-900'
                      }`}
                    >
                      {event.title}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-[10px] text-muted-foreground">+{dayEvents.length - 2} more</div>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <div className="mt-6">
        <h3 className="text-lg font-bold mb-3" style={{ fontFamily: 'Outfit' }}>Upcoming Events</h3>
        <div className="space-y-2 max-h-[200px] overflow-y-auto scrollbar-hide">
          {events
            .filter((event) => new Date(event.date) >= new Date())
            .slice(0, 5)
            .map((event) => (
              <motion.div
                key={event.id}
                whileHover={{ scale: 1.02, x: 4 }}
                className="p-3 bg-white/60 rounded-xl"
              >
                <p className="font-semibold">{event.title}</p>
                <p className="text-sm text-muted-foreground">{event.description}</p>
                <p className="text-xs text-blue-600 mt-1">{format(new Date(event.date), 'PPP')}</p>
              </motion.div>
            ))}
        </div>
      </div>
    </Card>
  );
};

export default CalendarView;
