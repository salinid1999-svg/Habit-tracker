import React, { useState, useEffect } from "react";
import { 
  Sparkles, Flame, ShieldAlert, Calendar, CheckSquare, Target,
  RefreshCw, MessageSquareCode, Bell, Zap, Volume2, HelpCircle,
  Sun, Moon, ArrowLeft, Award, CheckCircle2, Heart
} from "lucide-react";
import { Task, Habit, Goal, CalendarEvent, ChatMessage, AIBriefing } from "./types";
import AIBriefingCard from "./components/AIBriefingCard";
import TaskBoard from "./components/TaskBoard";
import CalendarView from "./components/CalendarView";
import HabitTracker from "./components/HabitTracker";
import AICompanionChat from "./components/AICompanionChat";
import ActiveDeadlines from "./components/ActiveDeadlines";
import MoodCheckIn from "./components/MoodCheckIn";

// Helper for generating unique IDs
const genId = () => Math.random().toString(36).substr(2, 9);

// Default seed data to ensure the app loads immediately with a premium look and feel
const SEED_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Draft Research Proposal Outline",
    description: "Structure key methodology arguments and secure source bibliography",
    priority: "high",
    deadline: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0], // 2 days from now
    estimatedHours: 3.5,
    completed: false,
    heatLevel: "hot",
    subtasks: [
      { id: "sub-1-1", title: "Compile 10 main research papers", completed: true },
      { id: "sub-1-2", title: "Draft hypothesis statement", completed: false },
      { id: "sub-1-3", title: "Review with senior supervisor", completed: false }
    ],
    scheduledDate: new Date(Date.now() + 86400000).toISOString().split("T")[0], // Tomorrow
    scheduledTime: "10:00"
  },
  {
    id: "task-2",
    title: "Finalize Quarterly KPI Deck",
    description: "Consolidate marketing metrics and export final PPTX for team sync",
    priority: "medium",
    deadline: new Date(Date.now() + 86400000 * 4).toISOString().split("T")[0], // 4 days from now
    estimatedHours: 2,
    completed: false,
    heatLevel: "warm",
    subtasks: [
      { id: "sub-2-1", title: "Gather user engagement data", completed: true },
      { id: "sub-2-2", title: "Design mockup slides", completed: false }
    ]
  },
  {
    id: "task-3",
    title: "Submit Expense Reimbursements",
    description: "Scan receipts and submit via employee dashboard",
    priority: "low",
    deadline: new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0], // 7 days from now
    estimatedHours: 1,
    completed: false,
    heatLevel: "cold",
    subtasks: []
  }
];

const SEED_HABITS: Habit[] = [
  {
    id: "habit-1",
    title: "Deep Focus Focus Blocks",
    frequency: "daily",
    completedDates: [
      new Date(Date.now() - 86400000).toISOString().split("T")[0] // completed yesterday
    ],
    streak: 5
  },
  {
    id: "habit-2",
    title: "Submit Daily Progress Log",
    frequency: "daily",
    completedDates: [
      new Date(Date.now() - 86400000).toISOString().split("T")[0]
    ],
    streak: 3
  }
];

const SEED_GOALS: Goal[] = [
  {
    id: "goal-1",
    title: "Launch Personal Portfolio Site",
    category: "Professional",
    targetDate: new Date(Date.now() + 86400000 * 14).toISOString().split("T")[0], // 14 days from now
    progress: 45,
    milestones: [
      { id: "ms-1-1", title: "Refine UX wireframes and palette", completed: true },
      { id: "ms-1-2", title: "Develop core React template components", completed: false },
      { id: "ms-1-3", title: "Deploy to production hosting", completed: false }
    ]
  }
];

const SEED_EVENTS: CalendarEvent[] = [
  {
    id: "event-1",
    title: "Task Block: Draft Research Proposal Outline",
    start: `${new Date(Date.now() + 86400000).toISOString().split("T")[0]}T10:00`,
    end: `${new Date(Date.now() + 86400000).toISOString().split("T")[0]}T13:30`,
    type: "task_block",
    associatedId: "task-1"
  }
];

export default function App() {
  // Load state from LocalStorage or fallback to Seeds
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem("aether_tasks");
    return saved ? JSON.parse(saved) : SEED_TASKS;
  });

  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem("aether_habits");
    return saved ? JSON.parse(saved) : SEED_HABITS;
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem("aether_goals");
    return saved ? JSON.parse(saved) : SEED_GOALS;
  });

  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    const saved = localStorage.getItem("aether_events");
    return saved ? JSON.parse(saved) : SEED_EVENTS;
  });

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("aether_chat");
    return saved ? JSON.parse(saved) : [];
  });

  const [briefing, setBriefing] = useState<AIBriefing | null>(() => {
    const saved = localStorage.getItem("aether_briefing");
    return saved ? JSON.parse(saved) : null;
  });

  // UI state variables
  const [activeView, setActiveView] = useState<'dashboard' | 'deadlines' | 'mood' | 'streaks' | 'goals'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("aether_dark_mode");
    return saved === "true";
  });

  const [isLoadingBriefing, setIsLoadingBriefing] = useState(false);
  const [isOptimizingTasks, setIsOptimizingTasks] = useState(false);
  const [isGeneratingChat, setIsGeneratingChat] = useState(false);
  
  // Custom interactive notification toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync state to local storage on changes
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem("aether_dark_mode", String(isDarkMode));
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem("aether_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("aether_habits", JSON.stringify(habits));
  }, [habits]);

  useEffect(() => {
    localStorage.setItem("aether_goals", JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem("aether_events", JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem("aether_chat", JSON.stringify(chatHistory));
  }, [chatHistory]);

  useEffect(() => {
    localStorage.setItem("aether_briefing", JSON.stringify(briefing));
  }, [briefing]);

  // Run initial briefing call if empty
  useEffect(() => {
    if (!briefing && tasks.length > 0) {
      handleRefreshBriefing();
    }
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5500);
  };

  // 1. Proactive AI Briefing API call
  const handleRefreshBriefing = async () => {
    setIsLoadingBriefing(true);
    try {
      const res = await fetch("/api/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks,
          habits,
          goals,
          localTime: new Date().toLocaleString(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setBriefing(data);
        if (data.alertMessage) {
          triggerToast(`Aether Notice: ${data.alertMessage}`);
        }
      } else {
        throw new Error(data.error || "Failed to fetch briefing");
      }
    } catch (e: any) {
      console.error(e);
      triggerToast(e.message || "Could not connect to Gemini AI server. Is the API Key set?");
    } finally {
      setIsLoadingBriefing(false);
    }
  };

  // 2. Intelligent Task Prioritizer API call
  const handleOptimizeTasks = async () => {
    setIsOptimizingTasks(true);
    try {
      const res = await fetch("/api/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks,
          localTime: new Date().toLocaleString(),
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        // Merge AI-computed priorities, heat levels, and subtask breakdowns back to tasks
        const updatedTasks = tasks.map((task) => {
          const aiMatch = data.find((item: any) => item.id === task.id);
          if (aiMatch) {
            return {
              ...task,
              heatLevel: aiMatch.heatLevel,
              subtasks: aiMatch.subtasks.map((st: any, i: number) => {
                const existing = task.subtasks[i];
                return {
                  id: existing?.id || genId(),
                  title: st.title,
                  completed: existing?.completed || false,
                };
              }),
              scheduledDate: aiMatch.suggestedDate,
              scheduledTime: aiMatch.suggestedTime,
            };
          }
          return task;
        });
        setTasks(updatedTasks);
        
        // Auto-schedule these suggestions as calendar events if requested
        const newEvents: CalendarEvent[] = [];
        updatedTasks.forEach((t) => {
          if (t.scheduledDate && t.scheduledTime && !events.some((e) => e.associatedId === t.id)) {
            newEvents.push({
              id: genId(),
              title: `Task Block: ${t.title}`,
              start: `${t.scheduledDate}T${t.scheduledTime}`,
              end: `${t.scheduledDate}T${String(Number(t.scheduledTime.split(":")[0]) + 2).padStart(2, "0")}:${t.scheduledTime.split(":")[1]}`,
              type: "task_block",
              associatedId: t.id,
            });
          }
        });
        
        if (newEvents.length > 0) {
          setEvents((prev) => [...prev, ...newEvents]);
          triggerToast(`Aether optimized priorities & booked ${newEvents.length} focus sessions for you!`);
        } else {
          triggerToast("Aether completed task heat mapping and breakdown successfully.");
        }
      } else {
        throw new Error(data.error || "Optimization error");
      }
    } catch (e: any) {
      console.error(e);
      triggerToast(e.message || "Failed to prioritize tasks.");
    } finally {
      setIsOptimizingTasks(false);
    }
  };

  // 3. AI Companion Chat & Action Engine
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: genId(),
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newHistory = [...chatHistory, userMsg];
    setChatHistory(newHistory);
    setIsGeneratingChat(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.sender === "user" ? "user" : "model", parts: [{ text: m.text }] })),
          state: { tasks, habits, goals },
          localTime: new Date().toLocaleString(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        const aiMsg: ChatMessage = {
          id: genId(),
          sender: "ai",
          text: data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          suggestions: data.suggestions,
        };

        setChatHistory((prev) => [...prev, aiMsg]);

        // Process Autonomous Action commands returned by AI
        if (data.action && data.action.type !== "none") {
          executeAutonomousAction(data.action.type, data.action.payload);
        }
      } else {
        throw new Error(data.error || "Chat response error");
      }
    } catch (e: any) {
      console.error(e);
      triggerToast(e.message || "Could not complete chat request.");
    } finally {
      setIsGeneratingChat(false);
    }
  };

  const executeAutonomousAction = (type: string, payload: any) => {
    switch (type) {
      case "CREATE_TASK": {
        const newTask: Task = {
          id: genId(),
          title: payload.title || "Untitled Task Plan",
          description: payload.description || undefined,
          priority: payload.priority || "medium",
          deadline: payload.deadline || new Date(Date.now() + 86400000).toISOString().split("T")[0],
          estimatedHours: payload.estimatedHours || 1.5,
          completed: false,
          heatLevel: "cold",
          subtasks: [],
        };
        setTasks((prev) => [...prev, newTask]);
        triggerToast(`Autonomous action triggered: Created task "${newTask.title}"!`);
        break;
      }
      case "CREATE_HABIT": {
        const newHabit: Habit = {
          id: genId(),
          title: payload.title || "Untitled Habit",
          frequency: payload.frequency || "daily",
          completedDates: [],
          streak: 0,
        };
        setHabits((prev) => [...prev, newHabit]);
        triggerToast(`Autonomous action triggered: Initiated habit loop "${newHabit.title}"!`);
        break;
      }
      case "SCHEDULE_EVENT": {
        const newEvent: CalendarEvent = {
          id: genId(),
          title: payload.title || "Scheduled Focus Session",
          start: payload.start,
          end: payload.end,
          type: payload.type || "manual",
          associatedId: payload.associatedId,
        };
        setEvents((prev) => [...prev, newEvent]);
        triggerToast(`Autonomous action triggered: Reserved slot "${newEvent.title}" on your schedule!`);
        break;
      }
    }
  };

  // Quick Action Handler: schedule focus block for a task instantly
  const handleScheduleFocusBlock = (task: Task) => {
    const todayISO = new Date().toISOString().split("T")[0];
    const newEvent: CalendarEvent = {
      id: genId(),
      title: `Task Block: ${task.title}`,
      start: `${todayISO}T14:00`,
      end: `${todayISO}T16:00`,
      type: "task_block",
      associatedId: task.id,
    };
    
    // Update task
    onUpdateTask({
      ...task,
      scheduledDate: todayISO,
      scheduledTime: "14:00",
    });

    setEvents((prev) => [...prev, newEvent]);
    triggerToast(`Focus slot reserved for "${task.title}" today at 14:00.`);
  };

  // State manipulation triggers passed to child components
  const handleAddTask = (taskInput: Omit<Task, "id" | "heatLevel" | "subtasks">) => {
    const newTask: Task = {
      ...taskInput,
      id: genId(),
      heatLevel: "cold",
      subtasks: [],
    };
    setTasks((prev) => [...prev, newTask]);
    triggerToast(`Added task: ${taskInput.title}`);
  };

  const onUpdateTask = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const onDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setEvents((prev) => prev.filter((e) => e.associatedId !== id));
  };

  const handleAddEvent = (eventInput: Omit<CalendarEvent, "id">) => {
    const newEvent: CalendarEvent = {
      ...eventInput,
      id: genId(),
    };
    setEvents((prev) => [...prev, newEvent]);
    triggerToast(`Scheduled event: ${eventInput.title}`);
  };

  const onDeleteEvent = (id: string) => {
    const event = events.find((e) => e.id === id);
    if (event?.associatedId) {
      // Clear scheduling metadata on the task
      const task = tasks.find((t) => t.id === event.associatedId);
      if (task) {
        onUpdateTask({
          ...task,
          scheduledDate: undefined,
          scheduledTime: undefined,
        });
      }
    }
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAddHabit = (title: string, frequency: "daily" | "weekly") => {
    const newHabit: Habit = {
      id: genId(),
      title,
      frequency,
      completedDates: [],
      streak: 0,
    };
    setHabits((prev) => [...prev, newHabit]);
    triggerToast(`Initiated habit loop: ${title}`);
  };

  const handleToggleHabit = (habit: Habit, dateStr: string) => {
    const isCompleted = habit.completedDates.includes(dateStr);
    let updatedDates = [...habit.completedDates];
    let updatedStreak = habit.streak;

    if (isCompleted) {
      updatedDates = updatedDates.filter((d) => d !== dateStr);
      if (dateStr === new Date().toISOString().split("T")[0]) {
        updatedStreak = Math.max(0, updatedStreak - 1);
      }
    } else {
      updatedDates.push(dateStr);
      if (dateStr === new Date().toISOString().split("T")[0]) {
        updatedStreak += 1;
      }
    }

    const updated: Habit = {
      ...habit,
      completedDates: updatedDates,
      streak: updatedStreak,
    };

    setHabits((prev) => prev.map((h) => (h.id === habit.id ? updated : h)));
  };

  const handleDeleteHabit = (id: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== id));
  };

  const handleAddGoal = (title: string, category: string, targetDate: string) => {
    const newGoal: Goal = {
      id: genId(),
      title,
      category,
      targetDate,
      progress: 0,
      milestones: [],
    };
    setGoals((prev) => [...prev, newGoal]);
    triggerToast(`Added Strategic Goal: ${title}`);
  };

  const handleToggleMilestone = (goal: Goal, milestoneId: string) => {
    const updatedMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );

    const completedCount = updatedMilestones.filter((m) => m.completed).length;
    const progress = Math.round((completedCount / updatedMilestones.length) * 100);

    const updated: Goal = {
      ...goal,
      milestones: updatedMilestones,
      progress,
    };

    setGoals((prev) => prev.map((g) => (g.id === goal.id ? updated : g)));
  };

  const handleDeleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  };

  const handleClearHistory = () => {
    setChatHistory([]);
  };

  // Calculated Metrics
  const activeTasks = tasks.filter((t) => !t.completed);
  const atRiskCount = activeTasks.filter((t) => t.heatLevel === "hot").length;
  const activeGoals = goals.length;
  const averageGoalProgress = goals.length > 0
    ? Math.round(goals.reduce((acc, curr) => acc + curr.progress, 0) / goals.length)
    : 0;
  
  const totalStreaks = habits.reduce((acc, curr) => acc + curr.streak, 0);

  return (
    <div className={`min-h-screen pb-16 font-sans transition-colors duration-300 ${isDarkMode ? "bg-zinc-950 text-zinc-100 dark" : "bg-slate-50 text-slate-800"}`}>
      {/* 1. Header Bar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Zap className="h-5 w-5 fill-current animate-pulse" />
            </div>
            <div>
              <h1 className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                Aura.ai <span className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-[9px] font-bold uppercase rounded tracking-wider">Pro</span>
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono tracking-wide uppercase">Autonomous Productivity</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handleRefreshBriefing}
              disabled={isLoadingBriefing}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 px-3 py-1.5 font-display text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingBriefing ? "animate-spin" : ""}`} />
              Generate Briefing
            </button>
            <div className="h-6 w-px bg-slate-200 dark:bg-zinc-800" />
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              title="Toggle theme"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4" />}
            </button>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800">
              <Bell className="h-4 w-4" />
            </div>
          </div>
        </div>
      </header>

      {/* 2. Sub-Navigation Tabs */}
      <nav className="border-b border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 h-12 overflow-x-auto scrollbar-thin">
          <button
            onClick={() => setActiveView("dashboard")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeView === "dashboard"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            }`}
          >
            🎛️ Dashboard
          </button>
          <button
            onClick={() => setActiveView("deadlines")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeView === "deadlines"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            }`}
          >
            🕒 Active Deadlines
          </button>
          <button
            onClick={() => setActiveView("mood")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeView === "mood"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            }`}
          >
            🧠 Mood Check-In
          </button>
          <button
            onClick={() => setActiveView("streaks")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeView === "streaks"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            }`}
          >
            🧬 Neurological Streaks
          </button>
          <button
            onClick={() => setActiveView("goals")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeView === "goals"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            }`}
          >
            🎯 Strategic Goals
          </button>
        </div>
      </nav>

      {/* 3. Banner Alerts */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm backdrop-blur-lg animate-bounce transition-all">
          <div className="flex gap-3">
            <Bell className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-slate-900 dark:text-zinc-100">System Proactive Notice</p>
              <p className="text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">{toastMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* 4. Clickable Metrics Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div 
            onClick={() => setActiveView("deadlines")}
            className={`rounded-xl border p-4.5 shadow-sm cursor-pointer hover:border-indigo-400 hover:scale-[1.01] transition-all bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-100`}
            title="Click to open Active Deadlines"
          >
            <p className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-bold">Active Deadlines</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-display font-semibold text-slate-900 dark:text-zinc-100">{activeTasks.length}</span>
              <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">tasks total</span>
            </div>
          </div>

          <div 
            onClick={() => setActiveView("deadlines")}
            className={`rounded-xl border p-4.5 shadow-sm cursor-pointer hover:border-rose-400 hover:scale-[1.01] transition-all bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-100`}
            title="Click to view urgent deadlines"
          >
            <p className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-bold">At Deadline Risk</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-2xl font-display font-semibold ${atRiskCount > 0 ? "text-rose-600" : "text-slate-900 dark:text-zinc-100"}`}>
                {atRiskCount}
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">hot-mapped</span>
            </div>
          </div>

          <div 
            onClick={() => setActiveView("goals")}
            className={`rounded-xl border p-4.5 shadow-sm cursor-pointer hover:border-indigo-400 hover:scale-[1.01] transition-all bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-100`}
            title="Click to open Strategic Goals overview"
          >
            <p className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-bold">Strategic Goals</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-display font-semibold text-slate-900 dark:text-zinc-100">{averageGoalProgress}%</span>
              <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">avg progress</span>
            </div>
          </div>

          <div 
            onClick={() => setActiveView("streaks")}
            className={`rounded-xl border p-4.5 shadow-sm cursor-pointer hover:border-amber-400 hover:scale-[1.01] transition-all bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-800 dark:text-zinc-100`}
            title="Click to view Neurological Streaks"
          >
            <p className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-bold">Neurological Streaks</p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-display font-semibold text-amber-600 dark:text-amber-500">{totalStreaks}d</span>
              <span className="text-xs font-mono text-slate-500 dark:text-zinc-400">streak days</span>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Main Views Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {activeView === "dashboard" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Column A: Proactive AI Core Panel (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* Daily Mood Check-In Callout */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-500 fill-current" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200">Daily Mood Check-In</h4>
                      <p className="text-[9px] text-slate-400 dark:text-zinc-500 font-mono">Calibrate emotional baseline with your tasks</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveView("mood")}
                    className="text-[9px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold px-2.5 py-1.5 rounded-lg border border-indigo-150 dark:border-indigo-900/30 hover:bg-indigo-100/70 transition-colors"
                  >
                    Check In Now
                  </button>
                </div>
              </div>

              <AIBriefingCard
                briefing={briefing}
                isLoading={isLoadingBriefing}
                onRefresh={handleRefreshBriefing}
              />

              <AICompanionChat
                chatHistory={chatHistory}
                onSendMessage={handleSendMessage}
                isGenerating={isGeneratingChat}
                onClearHistory={handleClearHistory}
              />
            </div>

            {/* Column B: Interactive Planners & Checklists (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <TaskBoard
                tasks={tasks}
                onAddTask={handleAddTask}
                onUpdateTask={onUpdateTask}
                onDeleteTask={onDeleteTask}
                onOptimizeTasks={handleOptimizeTasks}
                isOptimizing={isOptimizingTasks}
                onScheduleFocusBlock={handleScheduleFocusBlock}
              />

              <CalendarView
                events={events}
                onAddEvent={handleAddEvent}
                onDeleteEvent={onDeleteEvent}
              />

              <HabitTracker
                habits={habits}
                goals={goals}
                onAddHabit={handleAddHabit}
                onToggleHabit={handleToggleHabit}
                onDeleteHabit={handleDeleteHabit}
                onAddGoal={handleAddGoal}
                onToggleMilestone={handleToggleMilestone}
                onDeleteGoal={handleDeleteGoal}
              />
            </div>

          </div>
        )}

        {activeView === "deadlines" && (
          <div className="space-y-4">
            <button
              onClick={() => setActiveView("dashboard")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline mb-2"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </button>
            <ActiveDeadlines
              tasks={tasks}
              events={events}
              onUpdateTask={onUpdateTask}
              onAddEvent={handleAddEvent}
              triggerToast={triggerToast}
            />
          </div>
        )}

        {activeView === "mood" && (
          <div className="space-y-4">
            <button
              onClick={() => setActiveView("dashboard")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline mb-2"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </button>
            <MoodCheckIn
              tasks={tasks}
              habits={habits}
              goals={goals}
              onAddTask={handleAddTask}
              onUpdateTask={onUpdateTask}
              triggerToast={triggerToast}
            />
          </div>
        )}

        {activeView === "streaks" && (
          <div className="space-y-6 animate-fadeIn">
            <button
              onClick={() => setActiveView("dashboard")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </button>

            {/* NEUROLOGICAL STREAKS DETAIL VIEW */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-white">
                  <Flame className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-800 dark:text-zinc-100">Neurological Streaks Analytics</h3>
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Cognitive neuroplasticity metrics and consistency triggers</p>
                </div>
              </div>

              {/* STREAKS STATS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Active Loops</span>
                  <p className="text-2xl font-semibold text-slate-800 dark:text-zinc-100 mt-1">{habits.length}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Cumulative Streak</span>
                  <p className="text-2xl font-semibold text-amber-600 mt-1">{totalStreaks} days</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Neuro-Consistency Level</span>
                  <p className="text-2xl font-semibold text-emerald-600 mt-1">
                    {habits.length > 0 ? `${Math.round((habits.filter(h => h.streak > 0).length / habits.length) * 100)}%` : "0%"}
                  </p>
                </div>
              </div>

              {/* DETAIL LIST */}
              <div className="mt-6 space-y-4">
                <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider font-mono">Loop Consistency Breakdown</h4>
                {habits.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-zinc-400 py-6 text-center">No habit loops initialized yet. Add some in the dashboard.</p>
                ) : (
                  habits.map((habit) => (
                    <div key={habit.id} className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <h5 className="text-xs font-extrabold text-slate-800 dark:text-zinc-100">{habit.title}</h5>
                        <p className="text-[9px] text-slate-400 font-mono mt-0.5 uppercase tracking-wide">{habit.frequency} tracking block</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400">Total Completions: <strong>{habit.completedDates.length}</strong></span>
                        <span className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-150 dark:border-amber-900/30 px-2.5 py-1 rounded-full">
                          <Flame className="h-4 w-4 fill-current text-amber-500" />
                          {habit.streak}d streak
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeView === "goals" && (
          <div className="space-y-6 animate-fadeIn">
            <button
              onClick={() => setActiveView("dashboard")}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Dashboard
            </button>

            {/* STRATEGIC GOALS DETAIL VIEW */}
            <div className="p-6 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-800 dark:text-zinc-100">Strategic Objectives Overview</h3>
                  <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Long-term vision progress, categories, and milestones tracking</p>
                </div>
              </div>

              {/* STATS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Active Objectives</span>
                  <p className="text-2xl font-semibold text-slate-800 dark:text-zinc-100 mt-1">{goals.length}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Average Completion</span>
                  <p className="text-2xl font-semibold text-indigo-600 mt-1">{averageGoalProgress}%</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-150 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 text-center">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Completed Milestones</span>
                  <p className="text-2xl font-semibold text-emerald-600 mt-1">
                    {goals.reduce((acc, curr) => acc + curr.milestones.filter(m => m.completed).length, 0)} total
                  </p>
                </div>
              </div>

              {/* DETAIL LIST */}
              <div className="mt-6 space-y-5">
                <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider font-mono">Goal Milestones Progression</h4>
                {goals.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-zinc-400 py-6 text-center">No strategic goals created yet. Use the dashboard check-in block to add goals.</p>
                ) : (
                  goals.map((goal) => (
                    <div key={goal.id} className="p-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3.5">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40 uppercase font-mono">{goal.category}</span>
                          <h5 className="text-sm font-extrabold text-slate-800 dark:text-zinc-100 mt-1">{goal.title}</h5>
                        </div>
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{goal.progress}% progress</span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${goal.progress}%` }} />
                      </div>

                      {/* Milestones Checklist */}
                      <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Milestone Progress Steps:</span>
                        {goal.milestones.length === 0 ? (
                          <p className="text-[10px] text-slate-400 dark:text-zinc-500">No specific steps set up yet.</p>
                        ) : (
                          goal.milestones.map((milestone) => (
                            <div key={milestone.id} className="flex items-center gap-2 text-xs">
                              {milestone.completed ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                              ) : (
                                <div className="h-4 w-4 rounded-full border border-slate-300 dark:border-zinc-700 shrink-0" />
                              )}
                              <span className={`font-medium ${milestone.completed ? "text-slate-400 line-through" : "text-slate-700 dark:text-zinc-300"}`}>{milestone.title}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
