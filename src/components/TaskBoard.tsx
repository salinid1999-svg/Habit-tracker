import React, { useState } from "react";
import { 
  CheckSquare, Square, Calendar, Clock, Plus, Flame, Sparkles, 
  Trash2, ChevronDown, ChevronUp, AlertCircle, CalendarRange, ListChecks
} from "lucide-react";
import { Task, SubTask } from "../types";

interface TaskBoardProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, "id" | "heatLevel" | "subtasks">) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onOptimizeTasks: () => void;
  isOptimizing: boolean;
  onScheduleFocusBlock: (task: Task) => void;
}

export default function TaskBoard({
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onOptimizeTasks,
  isOptimizing,
  onScheduleFocusBlock
}: TaskBoardProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"high" | "medium" | "low">("medium");
  const [deadline, setDeadline] = useState("");
  const [estimatedHours, setEstimatedHours] = useState(2);
  
  const [expandedTaskIds, setExpandedTaskIds] = useState<string[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !deadline) return;
    onAddTask({
      title,
      description: description || undefined,
      priority,
      deadline,
      estimatedHours: Number(estimatedHours) || 2,
      completed: false,
    });
    setTitle("");
    setDescription("");
    setPriority("medium");
    setDeadline("");
    setEstimatedHours(2);
    setShowAddForm(false);
  };

  const toggleSubtask = (task: Task, subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdateTask({
      ...task,
      subtasks: updatedSubtasks,
    });
  };

  const toggleTaskCompletion = (task: Task) => {
    onUpdateTask({
      ...task,
      completed: !task.completed,
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getHeatBadgeColor = (heat: "cold" | "warm" | "hot") => {
    switch (heat) {
      case "hot":
        return "bg-rose-50 text-rose-700 border border-rose-100";
      case "warm":
        return "bg-amber-50 text-amber-700 border border-amber-100";
      default:
        return "bg-sky-50 text-sky-700 border border-sky-100";
    }
  };

  const getPriorityColor = (prio: "high" | "medium" | "low") => {
    switch (prio) {
      case "high":
        return "text-rose-700 bg-rose-50 border border-rose-100 px-1 rounded";
      case "medium":
        return "text-amber-700 bg-amber-50 border border-amber-100 px-1 rounded";
      default:
        return "text-emerald-700 bg-emerald-50 border border-emerald-100 px-1 rounded";
    }
  };

  // Sort tasks: Incomplete first, then Hot heat level first, then High priority, then soonest deadline
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    const heatWeight = { hot: 3, warm: 2, cold: 1 };
    if (a.heatLevel !== b.heatLevel) {
      return heatWeight[b.heatLevel] - heatWeight[a.heatLevel];
    }
    const prioWeight = { high: 3, medium: 2, low: 1 };
    if (a.priority !== b.priority) {
      return prioWeight[b.priority] - prioWeight[a.priority];
    }
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });

  return (
    <div id="task-board" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Title / Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-indigo-600" />
            Intelligent Task Prioritizer
          </h2>
          <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest font-semibold">AI Heat-Mapped Deadlines</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOptimizeTasks}
            disabled={isOptimizing || tasks.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-display text-xs font-bold text-indigo-700 transition-all hover:bg-indigo-600 hover:text-white disabled:opacity-40 shadow-sm"
          >
            <Sparkles className={`h-3.5 w-3.5 ${isOptimizing ? "animate-spin" : ""}`} />
            {isOptimizing ? "Optimizing..." : "AI Optimize Priorities"}
          </button>
          
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 font-display text-xs font-bold text-slate-700 transition-all border border-slate-200 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        </div>
      </div>

      {/* Task Creation Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5 shadow-inner">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Task Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Design slide deck"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Deadline Date</label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Description (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Break down slide structure and content ideas"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1 font-mono">Est. Work Hours</label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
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
              Save Task
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      <div className="mt-5 space-y-3">
        {tasks.length === 0 ? (
          <div className="py-12 border border-dashed border-slate-250 rounded-2xl flex flex-col items-center justify-center text-center">
            <CheckSquare className="h-10 w-10 text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-700">No tasks planned yet</p>
            <p className="text-xs text-slate-500 max-w-xs mt-1">
              Add a task or tell your AI Companion to map out your upcoming workload.
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => {
            const isExpanded = expandedTaskIds.includes(task.id);
            const totalSubtasks = task.subtasks.length;
            const completedSubtasks = task.subtasks.filter((st) => st.completed).length;

            return (
              <div
                key={task.id}
                className={`group rounded-xl border transition-all duration-200 ${
                  task.completed
                    ? "border-slate-200 bg-slate-50 opacity-60 text-slate-500"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm hover:bg-slate-50/30"
                }`}
              >
                {/* Main Task Row */}
                <div className="flex items-center justify-between p-4 gap-3">
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => toggleTaskCompletion(task)}
                      className="text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {task.completed ? (
                        <CheckSquare className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Square className="h-5 w-5 text-slate-400 hover:text-indigo-600" />
                      )}
                    </button>
                  </div>

                  <div className="flex-1 min-w-0" onClick={() => toggleExpand(task.id)}>
                    <div className="flex flex-wrap items-center gap-2 mb-1 cursor-pointer">
                      <span
                        className={`text-sm font-bold truncate ${
                          task.completed ? "line-through text-slate-400" : "text-slate-900 group-hover:text-indigo-600"
                        }`}
                      >
                        {task.title}
                      </span>
                      
                      {!task.completed && (
                        <>
                          <span className={`text-[9px] font-bold ${getPriorityColor(task.priority)}`}>
                            {task.priority}
                          </span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono ${getHeatBadgeColor(task.heatLevel)} flex items-center gap-0.5`}>
                            <Flame className="h-2.5 w-2.5" />
                            {task.heatLevel} risk
                          </span>
                        </>
                      )}
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-500 truncate cursor-pointer">{task.description}</p>
                    )}
                    
                    {/* Metadata Subline */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[11px] text-slate-400 font-mono font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Due: {task.deadline}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Est: {task.estimatedHours}h
                      </span>
                      {totalSubtasks > 0 && (
                        <span className="flex items-center gap-1 text-indigo-600">
                          <CheckSquare className="h-3 w-3" />
                          Steps: {completedSubtasks}/{totalSubtasks}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions column */}
                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && task.heatLevel === "hot" && !task.scheduledDate && (
                      <button
                        onClick={() => onScheduleFocusBlock(task)}
                        title="AI-Suggest Scheduling Focus Block"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                      >
                        <CalendarRange className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => toggleExpand(task.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>

                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-slate-200 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subtasks / Schedule expansion */}
                {isExpanded && (
                  <div className="border-t border-slate-150 bg-slate-50/50 p-4 space-y-3">
                    {/* Subtasks block */}
                    <div>
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 font-mono">
                        Execution Steps ({completedSubtasks}/{totalSubtasks})
                      </h4>
                      {task.subtasks.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          No mini-steps created yet. Tap "AI Optimize Priorities" to generate a breakdown.
                        </p>
                      ) : (
                        <div className="grid gap-2">
                          {task.subtasks.map((subtask) => (
                            <div
                              key={subtask.id}
                              className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5"
                            >
                              <button
                                onClick={() => toggleSubtask(task, subtask.id)}
                                className="text-slate-400 hover:text-slate-600 transition-colors"
                              >
                                {subtask.completed ? (
                                  <CheckSquare className="h-4 w-4 text-emerald-600" />
                                ) : (
                                  <Square className="h-4 w-4 text-slate-300" />
                                )}
                              </button>
                              <span
                                className={`text-xs ${
                                  subtask.completed ? "line-through text-slate-400" : "text-slate-700 font-medium"
                                }`}
                              >
                                {subtask.title}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Schedule block suggestion details */}
                    {task.scheduledDate && (
                      <div className="rounded-lg border border-indigo-150 bg-indigo-50/40 p-3 flex items-center justify-between shadow-sm">
                        <div className="flex items-center gap-2 text-indigo-700">
                          <Calendar className="h-4 w-4" />
                          <span className="text-xs font-mono font-bold">
                            Scheduled on {task.scheduledDate} at {task.scheduledTime || "Flexible"}
                          </span>
                        </div>
                        <span className="text-[9px] font-mono font-bold uppercase bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-full">
                          Focus Reserved
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
