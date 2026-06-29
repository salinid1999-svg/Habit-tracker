import React, { useState } from "react";
import { Calendar, Clock, Plus, Sparkles, Trash2, ShieldAlert, Timer } from "lucide-react";
import { CalendarEvent } from "../types";

interface CalendarViewProps {
  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, "id">) => void;
  onDeleteEvent: (id: string) => void;
}

export default function CalendarView({ events, onAddEvent, onDeleteEvent }: CalendarViewProps) {
  // Setup horizontal date range: Today + 6 days
  const today = new Date();
  const dateStrip = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + i);
    return d;
  });

  const [selectedDateStr, setSelectedDateStr] = useState(
    today.toISOString().split("T")[0]
  );
  
  const [showAddEvent, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [duration, setDuration] = useState(1); // Hours
  const [eventType, setEventType] = useState<"task_block" | "habit_block" | "manual">("manual");

  const formatDateLabel = (date: Date) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return {
      dayName: days[date.getDay()],
      dayNum: date.getDate(),
      monthLabel: months[date.getMonth()],
      fullStr: date.toISOString().split("T")[0],
    };
  };

  const handleAddEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startTime) return;

    const startISO = `${selectedDateStr}T${startTime}`;
    const [hours, minutes] = startTime.split(":").map(Number);
    const endHour = hours + Math.floor(duration);
    const endMinutes = minutes + (duration % 1) * 60;
    
    const endHourStr = String(endHour).padStart(2, "0");
    const endMinStr = String(endMinutes).padStart(2, "0");
    const endISO = `${selectedDateStr}T${endHourStr}:${endMinStr}`;

    onAddEvent({
      title,
      start: startISO,
      end: endISO,
      type: eventType,
    });

    setTitle("");
    setStartTime("09:00");
    setDuration(1);
    setShowAddForm(false);
  };

  // Filter events for the selected date
  const filteredEvents = events.filter((ev) => ev.start.startsWith(selectedDateStr));

  // Sort events chronologically
  const sortedEvents = [...filteredEvents].sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
  );

  const getEventColors = (type: "task_block" | "habit_block" | "manual") => {
    switch (type) {
      case "task_block":
        return "border-l-4 border-indigo-600 bg-indigo-50 text-slate-800 shadow-sm";
      case "habit_block":
        return "border-l-4 border-emerald-600 bg-emerald-50 text-slate-800 shadow-sm";
      default:
        return "border-l-4 border-slate-400 bg-slate-50 text-slate-700";
    }
  };

  const calculateHours = (startStr: string, endStr: string) => {
    const start = new Date(startStr);
    const end = new Date(endStr);
    const diffMs = end.getTime() - start.getTime();
    const hours = diffMs / (1000 * 60 * 60);
    return hours.toFixed(1);
  };

  const extractTime = (isoStr: string) => {
    try {
      const parts = isoStr.split("T");
      if (parts.length < 2) return "";
      return parts[1].substring(0, 5);
    } catch {
      return "";
    }
  };

  return (
    <div id="calendar-view" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Calendar className="h-5 w-5 text-indigo-600" />
            AI Focus Schedule
          </h2>
          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Proactive Time Blocking</p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddEvent)}
          className="flex items-center gap-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 font-display text-xs font-bold text-slate-700 transition-all border border-slate-200 shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          Schedule Event
        </button>
      </div>

      {/* Date Horizontal Strip */}
      <div className="grid grid-cols-7 gap-2 mt-5">
        {dateStrip.map((date, idx) => {
          const { dayName, dayNum, monthLabel, fullStr } = formatDateLabel(date);
          const isSelected = selectedDateStr === fullStr;
          const hasEvents = events.some((ev) => ev.start.startsWith(fullStr));

          return (
            <button
              key={idx}
              onClick={() => {
                setSelectedDateStr(fullStr);
                setShowAddForm(false);
              }}
              className={`relative flex flex-col items-center justify-center py-3 rounded-xl border transition-all ${
                isSelected
                  ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold scale-102 shadow-sm"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-350 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="text-[10px] uppercase font-mono tracking-widest font-bold">{dayName}</span>
              <span className="text-lg font-display mt-0.5">{dayNum}</span>
              <span className="text-[9px] text-slate-400 font-mono font-medium">{monthLabel}</span>
              
              {hasEvents && (
                <span className="absolute bottom-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Event Add Form */}
      {showAddEvent && (
        <form onSubmit={handleAddEventSubmit} className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 shadow-inner">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Event Title</label>
              <input
                type="text"
                required
                placeholder="e.g., Deep Work Session"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Block Type</label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as any)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="manual">Manual Work</option>
                <option value="task_block">Deep Task Block</option>
                <option value="habit_block">Habit Routine</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Start Time</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Duration (Hours)</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg bg-slate-200 hover:bg-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white shadow"
            >
              Confirm Block
            </button>
          </div>
        </form>
      )}

      {/* Daily Timeline */}
      <div className="mt-5 space-y-3.5">
        <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 font-mono">
          Planned Events ({sortedEvents.length})
        </h4>

        {sortedEvents.length === 0 ? (
          <div className="py-10 border border-dashed border-slate-250 rounded-xl flex flex-col items-center justify-center text-center bg-slate-50/50">
            <Clock className="h-8 w-8 text-slate-300 mb-1.5" />
            <p className="text-xs text-slate-500 font-bold">No slots scheduled for this day.</p>
            <span className="text-[10px] text-slate-400 font-mono mt-0.5">Use "AI Optimize" or the companion chat to fill slots automatically.</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedEvents.map((ev) => {
              const durationHrs = calculateHours(ev.start, ev.end);
              const eventTime = extractTime(ev.start);
              const isAIBlock = ev.type === "task_block" || ev.type === "habit_block";

              return (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${getEventColors(
                    ev.type
                  )}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200/80 p-2 text-center shrink-0 min-w-16 shadow-sm">
                      <span className="text-xs font-mono font-bold text-slate-700">{eventTime}</span>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5">{durationHrs}h block</span>
                    </div>

                    <div className="min-w-0">
                      <h5 className="text-sm font-bold text-slate-800 truncate">{ev.title}</h5>
                      <div className="flex items-center gap-1.5 mt-1 font-mono text-[10px] text-slate-400 font-semibold">
                        {isAIBlock ? (
                          <span className="flex items-center gap-0.5 text-indigo-600">
                            <Sparkles className="h-3 w-3 animate-pulse" />
                            AI Proactive Reservation
                          </span>
                        ) : (
                          <span>Manual Commitment</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onDeleteEvent(ev.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-slate-300 shadow-sm transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
