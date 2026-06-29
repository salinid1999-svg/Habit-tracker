import React, { useState, useEffect } from "react";
import { 
  Calendar, Clock, CheckSquare, Sparkles, AlertTriangle, 
  ArrowRight, ShieldAlert, CheckCircle2, ChevronRight, Check
} from "lucide-react";
import { Task, CalendarEvent } from "../types";

interface ActiveDeadlinesProps {
  tasks: Task[];
  events: CalendarEvent[];
  onUpdateTask: (task: Task) => void;
  onAddEvent: (eventInput: Omit<CalendarEvent, "id">) => void;
  triggerToast: (msg: string) => void;
}

export default function ActiveDeadlines({
  tasks,
  events,
  onUpdateTask,
  onAddEvent,
  triggerToast
}: ActiveDeadlinesProps) {
  const [activeTasks, setActiveTasks] = useState<Task[]>([]);
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(null);
  const [newDeadline, setNewDeadline] = useState("");
  const [selectedTaskSuggestion, setSelectedTaskSuggestion] = useState<string | null>(null);
  const [isGeneratingSuggestion, setIsGeneratingSuggestion] = useState(false);
  const [aiSuggestionMap, setAiSuggestionMap] = useState<Record<string, string>>({});

  // Trigger countdown calculations on mount and on an interval
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    // Filter active (incomplete) tasks
    const incomplete = tasks.filter(t => !t.completed);
    setActiveTasks(incomplete);
  }, [tasks]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30000); // update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const calculateCountdown = (deadlineStr: string) => {
    const deadlineDate = new Date(`${deadlineStr}T23:59:59`);
    const diffMs = deadlineDate.getTime() - now.getTime();
    
    if (diffMs <= 0) {
      return { text: "Overdue", isOverdue: true, style: "text-rose-600 bg-rose-50 border-rose-100 dark:bg-rose-950/30 dark:border-rose-900/40 dark:text-rose-400" };
    }

    const totalMinutes = Math.floor(diffMs / 1000 / 60);
    const days = Math.floor(totalMinutes / 60 / 24);
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const mins = totalMinutes % 60;

    let text = "";
    if (days > 0) text += `${days}d `;
    if (hours > 0 || days > 0) text += `${hours}h `;
    text += `${mins}m`;

    let style = "text-emerald-700 bg-emerald-50 border-emerald-150 dark:bg-emerald-950/30 dark:border-emerald-900/40 dark:text-emerald-400";
    if (days === 0 && hours < 12) {
      style = "text-rose-700 bg-rose-50 border-rose-150 animate-pulse dark:bg-rose-950/40 dark:border-rose-900/40 dark:text-rose-400";
    } else if (days < 2) {
      style = "text-amber-700 bg-amber-50 border-amber-150 dark:bg-amber-950/30 dark:border-amber-900/40 dark:text-amber-400";
    }

    return { text: `${text} left`, isOverdue: false, style };
  };

  const handleMarkComplete = (task: Task) => {
    onUpdateTask({
      ...task,
      completed: true
    });
    triggerToast(`Goal milestone secured: "${task.title}" is complete!`);
  };

  const handleRescheduleSubmit = (e: React.FormEvent, task: Task) => {
    e.preventDefault();
    if (!newDeadline) return;

    const originalDeadline = task.deadline;
    const updated: Task = {
      ...task,
      deadline: newDeadline,
      heatLevel: "cold" // reset risk rating since rescheduled
    };

    onUpdateTask(updated);
    setRescheduleTaskId(null);
    setNewDeadline("");
    triggerToast(`Rescheduled "${task.title}" from ${originalDeadline} to ${newDeadline}.`);
  };

  const getPriorityBadge = (priority: Task["priority"]) => {
    switch (priority) {
      case "high":
        return <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/40 dark:border-rose-900/40 dark:text-rose-400">High</span>;
      case "medium":
        return <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-900/40 dark:text-amber-400">Medium</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800/40 dark:border-slate-700/40 dark:text-slate-400">Low</span>;
    }
  };

  // Generate real-time custom AI suggestions for tasks
  const handleGetSuggestion = async (task: Task) => {
    setSelectedTaskSuggestion(task.id);
    setIsGeneratingSuggestion(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { 
              role: "user", 
              parts: [{ 
                text: `Provide a single, extremely actionable, 15-word tactical advice/step to finish the task "${task.title}" before its deadline (${task.deadline}). Use direct, sharp advice.` 
              }] 
            }
          ],
          state: { tasks: [task], habits: [], goals: [] },
          localTime: new Date().toLocaleString()
        })
      });
      const data = await response.json();
      if (response.ok && data.text) {
        setAiSuggestionMap(prev => ({
          ...prev,
          [task.id]: data.text
        }));
      } else {
        throw new Error();
      }
    } catch {
      // Offline fallback suggestion
      const suggestions = [
        "Chunk the work: Set a 35-minute timer and outline the first 3 subtasks.",
        "Remove all friction: Open the file or document right now so it is ready for focus.",
        "Commit to a draft: Write a crappy, low-fidelity draft first to get momentum.",
        "Timeblock early: Defer non-essential checks and focus exclusively on the core hypothesis."
      ];
      const randomSugg = suggestions[Math.floor(Math.random() * suggestions.length)];
      setAiSuggestionMap(prev => ({
        ...prev,
        [task.id]: randomSugg
      }));
    } finally {
      setIsGeneratingSuggestion(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-sm">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-800 dark:text-slate-100">Active Deadline Navigator</h3>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">Real-time priority countdowns & proactive scheduling</p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-150 dark:border-slate-800">
          <Clock className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
          <span>Active Loop Tracks: <strong className="text-indigo-600 dark:text-indigo-400 font-bold">{activeTasks.length}</strong></span>
        </div>
      </div>

      {/* DETAILED ACTIVE DEADLINES LIST */}
      <div className="space-y-4">
        {activeTasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center bg-white dark:bg-slate-900">
            <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">All Clear! No active deadlines pending.</p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Enjoy the quiet loop or create a new objective.</p>
          </div>
        ) : (
          activeTasks.map((task) => {
            const cd = calculateCountdown(task.deadline);
            const isRescheduling = rescheduleTaskId === task.id;
            const customSugg = aiSuggestionMap[task.id];

            return (
              <div 
                key={task.id} 
                className={`rounded-xl border p-5 shadow-sm bg-white dark:bg-slate-900 transition-all ${
                  task.heatLevel === "hot" 
                    ? "border-rose-200 dark:border-rose-950/60 ring-1 ring-rose-50/50 dark:ring-0" 
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  
                  {/* Task Metadata Column */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {getPriorityBadge(task.priority)}
                      
                      {task.heatLevel === "hot" && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-rose-700 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900/30 uppercase animate-pulse">
                          <ShieldAlert className="h-3 w-3 text-rose-500" />
                          Risk Hot
                        </span>
                      )}

                      <span className={`px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase ${cd.style}`}>
                        {cd.text}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 tracking-tight leading-tight">
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {task.description}
                        </p>
                      )}
                    </div>

                    {/* Deadline & Estimate details */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] text-slate-400 dark:text-slate-500 pt-1">
                      <span className="flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-400">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        Deadline: {task.deadline}
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Estimate: {task.estimatedHours}h focus
                      </span>
                      {task.scheduledDate && (
                        <span className="flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded">
                          Scheduled: {task.scheduledDate} @ {task.scheduledTime || "09:00"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-wrap md:flex-col items-center md:items-end gap-2 shrink-0 self-center">
                    <button
                      onClick={() => handleMarkComplete(task)}
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm hover:shadow transition-all w-full md:w-auto justify-center"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3px]" />
                      Mark Complete
                    </button>

                    <button
                      onClick={() => {
                        setRescheduleTaskId(isRescheduling ? null : task.id);
                        setNewDeadline(task.deadline);
                      }}
                      className="flex items-center justify-center gap-1 border border-slate-200 hover:border-slate-350 bg-slate-50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 text-slate-600 font-bold text-xs px-3.5 py-2 rounded-xl transition-all w-full md:w-auto"
                    >
                      Reschedule
                    </button>

                    <button
                      onClick={() => handleGetSuggestion(task)}
                      disabled={selectedTaskSuggestion === task.id && isGeneratingSuggestion}
                      className="flex items-center justify-center gap-1 bg-indigo-50 hover:bg-indigo-100/80 dark:bg-indigo-950/40 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-400 font-bold text-xs px-3.5 py-2 rounded-xl transition-all w-full md:w-auto"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Get Advice
                    </button>
                  </div>

                </div>

                {/* RESCHEDULE INLINE FORM */}
                {isRescheduling && (
                  <form 
                    onSubmit={(e) => handleRescheduleSubmit(e, task)}
                    className="mt-4 p-4 border border-indigo-100 dark:border-indigo-950 bg-indigo-50/15 dark:bg-indigo-950/20 rounded-xl flex flex-col sm:flex-row items-end gap-3.5"
                  >
                    <div className="flex-1 w-full">
                      <label className="block text-[10px] font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wide mb-1">
                        Select New Objective Deadline
                      </label>
                      <input
                        type="date"
                        required
                        value={newDeadline}
                        onChange={(e) => setNewDeadline(e.target.value)}
                        className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:bg-slate-950 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setRescheduleTaskId(null)}
                        className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 sm:flex-initial bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg"
                      >
                        Confirm Delay
                      </button>
                    </div>
                  </form>
                )}

                {/* AI ADVICE CONTAINER */}
                {customSugg && (
                  <div className="mt-4 p-3.5 border border-indigo-100 bg-indigo-50/10 dark:border-indigo-950/50 dark:bg-indigo-950/20 rounded-xl">
                    <div className="flex items-start gap-2 text-xs">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500 mt-0.5 shrink-0" />
                      <div>
                        <span className="font-bold text-indigo-900 dark:text-indigo-400 mr-1.5 uppercase text-[9px] tracking-wider">Aether Focus Tip:</span>
                        <span className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{customSugg}</span>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

      {/* METRIC VISUAL DEADLINE GRID */}
      {activeTasks.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-800 p-5 shadow-sm">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3 flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-indigo-500" />
            Strategic Task Schedule Matrix
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {activeTasks.slice(0, 4).map((task) => {
              const overdue = new Date(`${task.deadline}T23:59:59`).getTime() < now.getTime();
              return (
                <div 
                  key={task.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between ${
                    overdue 
                      ? "bg-rose-50/20 border-rose-200 dark:border-rose-950" 
                      : "bg-slate-50/50 border-slate-150 dark:bg-slate-950/30 dark:border-slate-800"
                  }`}
                >
                  <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500 truncate" title={task.deadline}>{task.deadline}</p>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-300 truncate mt-1" title={task.title}>{task.title}</p>
                  <span className={`inline-block text-[8px] font-extrabold uppercase mt-2 max-w-max px-1.5 py-0.5 rounded ${
                    overdue ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}>
                    {overdue ? "Overdue" : "Pending"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
