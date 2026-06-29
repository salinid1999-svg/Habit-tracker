import React, { useState } from "react";
import { Check, Plus, Flame, Award, Trash2, Calendar, Target, CheckSquare, Square } from "lucide-react";
import { Habit, Goal } from "../types";

interface HabitTrackerProps {
  habits: Habit[];
  goals: Goal[];
  onAddHabit: (title: string, frequency: "daily" | "weekly") => void;
  onToggleHabit: (habit: Habit, dateStr: string) => void;
  onDeleteHabit: (id: string) => void;
  onAddGoal: (title: string, category: string, targetDate: string) => void;
  onToggleMilestone: (goal: Goal, milestoneId: string) => void;
  onDeleteGoal: (id: string) => void;
}

export default function HabitTracker({
  habits,
  goals,
  onAddHabit,
  onToggleHabit,
  onDeleteHabit,
  onAddGoal,
  onToggleMilestone,
  onDeleteGoal,
}: HabitTrackerProps) {
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [habitTitle, setHabitTitle] = useState("");
  const [habitFreq, setHabitFreq] = useState<"daily" | "weekly">("daily");

  const [showAddGoal, setShowAddGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalCat, setGoalCat] = useState("Professional");
  const [goalDate, setGoalDate] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  // Get current week from Sunday to Saturday
  const getCurrentWeekDates = () => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sun, 1 is Mon, ..., 6 is Sat
    const dates: string[] = [];
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - currentDay + i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return dates;
  };

  const dateList = getCurrentWeekDates();

  const handleAddHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle) return;
    onAddHabit(habitTitle, habitFreq);
    setHabitTitle("");
    setShowAddHabit(false);
  };

  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle || !goalDate) return;
    onAddGoal(goalTitle, goalCat, goalDate);
    setGoalTitle("");
    setGoalDate("");
    setShowAddGoal(false);
  };

  const isHabitCompletedOnDate = (habit: Habit, dateStr: string) => {
    return habit.completedDates.includes(dateStr);
  };

  const getDayLetter = (dateStr: string) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const d = new Date(dateStr);
    return days[d.getDay()];
  };

  return (
    <div id="habit-goal-tracker" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Habit Tracker Block */}
      <div id="habit-tracker" className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-150 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-500 animate-pulse" />
              Proactive Habit Loops
            </h2>
            <p className="font-mono text-[10px] text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-semibold">Neurological Streaks</p>
          </div>

          <button
            onClick={() => setShowAddHabit(!showAddHabit)}
            className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-750 px-3 py-1.5 font-display text-xs font-bold text-slate-700 dark:text-zinc-300 transition-all border border-slate-200 dark:border-zinc-700 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Habit
          </button>
        </div>

        {/* Add Habit Form */}
        {showAddHabit && (
          <form onSubmit={handleAddHabitSubmit} className="mt-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-4 space-y-3 shadow-inner">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-1 font-mono">Habit Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Read papers for 30 mins"
                value={habitTitle}
                onChange={(e) => setHabitTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-1 font-mono">Frequency</label>
              <select
                value={habitFreq}
                onChange={(e) => setHabitFreq(e.target.value as any)}
                className="w-full rounded-lg border border-slate-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-800 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="daily">Daily Loop</option>
                <option value="weekly">Weekly Checklist</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddHabit(false)}
                className="rounded-lg bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 dark:hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-600 hover:bg-amber-700 px-4 py-1.5 text-xs font-bold text-white shadow"
              >
                Activate Loop
              </button>
            </div>
          </form>
        )}

        {/* Habit List */}
        <div className="mt-5 space-y-3.5">
          {habits.length === 0 ? (
            <div className="py-12 border border-dashed border-slate-250 dark:border-zinc-800 rounded-xl flex flex-col items-center justify-center text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <Flame className="h-8 w-8 text-slate-300 dark:text-zinc-700 mb-1.5" />
              <p className="text-xs text-slate-500 dark:text-zinc-400 font-bold">No habits added yet</p>
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 max-w-xs mt-0.5">Build daily momentum with proactive execution loops.</span>
            </div>
          ) : (
            habits.map((habit) => {
              const isDoneToday = isHabitCompletedOnDate(habit, todayStr);

              return (
                <div
                  key={habit.id}
                  className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50 hover:bg-slate-50/50 dark:hover:bg-zinc-900/30 shadow-sm transition-all"
                >
                  <div className="flex-1 min-w-0">
                    {/* Fixed truncation to break-words whitespace-normal, ensuring name is fully readable */}
                    <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-100 break-words whitespace-normal leading-relaxed">{habit.title}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 font-mono text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">
                      <span className="capitalize">{habit.frequency} Loop</span>
                      <span className="text-slate-200 dark:text-zinc-800">|</span>
                      <span className="flex items-center gap-0.5 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/30 px-1.5 py-0.5 rounded-full font-bold">
                        <Flame className="h-3.5 w-3.5 fill-current text-amber-500" />
                        {habit.streak} day streak
                      </span>
                    </div>
                  </div>

                  {/* Date Bubble Checklist Grid */}
                  <div className="flex items-center justify-between xl:justify-end gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {dateList.map((dt) => {
                        const isDone = isHabitCompletedOnDate(habit, dt);
                        const isToday = dt === todayStr;

                        return (
                          <button
                            key={dt}
                            onClick={() => onToggleHabit(habit, dt)}
                            title={`${dt === todayStr ? "Today" : dt}: ${isDone ? "Completed" : "Incomplete"}`}
                            className={`flex h-9 w-10 flex-col items-center justify-center rounded-lg border text-[9px] font-mono font-bold transition-all shrink-0 ${
                              isDone
                                ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-400 font-bold shadow-sm"
                                : isToday
                                ? "bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-900/30 text-amber-900 dark:text-amber-400 hover:border-amber-500 dark:hover:border-amber-550 font-extrabold shadow-sm ring-1 ring-amber-100 dark:ring-amber-950/50"
                                : "bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-400 dark:text-zinc-500 hover:border-slate-350 dark:hover:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800"
                            }`}
                          >
                            <span>{getDayLetter(dt)}</span>
                            {isDone ? (
                              <Check className="h-2 w-2 stroke-[3px] mt-0.5" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-200 dark:bg-zinc-700 mt-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => onDeleteHabit(habit.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-white dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 shadow-sm transition-all shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Goals & Milestones Block */}
      <div id="goal-tracker" className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-150 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Target className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Strategic Goals
            </h2>
            <p className="font-mono text-[10px] text-slate-500 dark:text-zinc-400 uppercase tracking-widest font-semibold">Milestones & Progress</p>
          </div>

          <button
            onClick={() => setShowAddGoal(!showAddGoal)}
            className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 px-3 py-1.5 font-display text-xs font-bold text-slate-700 dark:text-zinc-300 transition-all border border-slate-200 dark:border-zinc-700 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Goal
          </button>
        </div>

        {/* Add Goal Form */}
        {showAddGoal && (
          <form onSubmit={handleAddGoalSubmit} className="mt-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-4 space-y-3 shadow-inner">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-1 font-mono">Goal Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Build personal portfolio"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-855 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-1 font-mono">Category</label>
                <select
                  value={goalCat}
                  onChange={(e) => setGoalCat(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-855 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-800 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="Professional">Professional</option>
                  <option value="Personal Growth">Personal Growth</option>
                  <option value="Fitness & Health">Fitness & Health</option>
                  <option value="Finance">Finance</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-1 font-mono">Target Date</label>
              <input
                type="date"
                required
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-zinc-855 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-800 dark:text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddGoal(false)}
                className="rounded-lg bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 dark:hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white shadow"
              >
                Launch Goal
              </button>
            </div>
          </form>
        )}

        {/* Goals List */}
        <div className="mt-5 space-y-4">
          {goals.length === 0 ? (
            <div className="py-12 border border-dashed border-slate-250 dark:border-zinc-800 rounded-xl flex flex-col items-center justify-center text-center bg-slate-50/50 dark:bg-zinc-950/20">
              <Target className="h-8 w-8 text-slate-300 dark:text-zinc-700 mb-1.5" />
              <p className="text-xs text-slate-500 dark:text-zinc-400 font-bold">No major goals created yet</p>
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 max-w-xs mt-0.5">Let your AI Companion break down big visions into strategic plans.</span>
            </div>
          ) : (
            goals.map((goal) => {
              const activeMilestones = goal.milestones.length;
              const completedMilestones = goal.milestones.filter((m) => m.completed).length;
              const autoProgress = activeMilestones > 0 
                ? Math.round((completedMilestones / activeMilestones) * 100) 
                : goal.progress;

              return (
                <div
                  key={goal.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50 hover:bg-slate-50/20 dark:hover:bg-zinc-900/30 shadow-sm transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-zinc-100">{goal.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1 font-mono text-[10px] text-slate-400 dark:text-zinc-500 font-semibold">
                        <span className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border border-indigo-150 dark:border-indigo-900/30 px-2 py-0.5 rounded-full">
                          {goal.category}
                        </span>
                        <span className="text-slate-200 dark:text-zinc-800">•</span>
                        <span className="flex items-center gap-0.5">
                          <Calendar className="h-3.5 w-3.5" />
                          Target: {goal.targetDate}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteGoal(goal.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 shadow-sm transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-mono text-slate-400 dark:text-zinc-500 font-semibold">
                      <span>Milestones Completion</span>
                      <span className="text-indigo-600 dark:text-indigo-400 font-bold">{autoProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-300"
                        style={{ width: `${autoProgress}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones list */}
                  {goal.milestones.length > 0 && (
                    <div className="border-t border-slate-150 dark:border-zinc-800 pt-3.5 mt-2 space-y-2">
                      <h5 className="text-[10px] uppercase font-bold text-slate-400 dark:text-zinc-500 tracking-widest font-mono">Milestones</h5>
                      <div className="grid gap-1.5">
                        {goal.milestones.map((ms) => (
                          <div
                            key={ms.id}
                            className="flex items-center gap-2 rounded-lg bg-slate-50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-zinc-300 font-medium"
                          >
                            <button
                              onClick={() => onToggleMilestone(goal, ms.id)}
                              className="text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors shrink-0"
                            >
                              {ms.completed ? (
                                <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Square className="h-4 w-4 text-slate-300 dark:text-zinc-600" />
                              )}
                            </button>
                            <span className={ms.completed ? "line-through text-slate-400 dark:text-zinc-500 truncate" : "truncate"}>
                              {ms.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
