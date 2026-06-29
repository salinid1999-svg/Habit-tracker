import React, { useState, useEffect } from "react";
import { 
  Heart, Sparkles, Brain, FileText, CheckCircle2, RotateCcw, 
  HelpCircle, ChevronLeft, ChevronRight, AlertTriangle, Plus, Trash2, Calendar
} from "lucide-react";
import { Task, Habit, Goal, MoodLog, FlashCard } from "../types";

interface MoodCheckInProps {
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  onAddTask: (taskInput: Omit<Task, "id" | "heatLevel" | "subtasks">) => void;
  onUpdateTask: (task: Task) => void;
  triggerToast: (msg: string) => void;
}

const PRESET_FLASHCARDS: FlashCard[] = [
  {
    id: "fc-1",
    category: "Mindfulness",
    front: "Stressed about a massive backlog?",
    back: "Break it down. Choose exactly ONE task, close all other browser tabs, set a 25-minute timer, and do nothing else. The rest of the world can wait."
  },
  {
    id: "fc-2",
    category: "Focus Strategy",
    front: "How to 'Eat the Frog'?",
    back: "Identify your most critical, high-friction task of the day. Do it FIRST thing in the morning before checking emails or teams. Once done, everything else feels easy."
  },
  {
    id: "fc-3",
    category: "Energy Management",
    front: "Feeling low on focus energy?",
    back: "Stand up and walk away from your screen. Take 10 deep diaphragmatic breaths, drink a glass of water, and stretch. Re-oxygenating your brain resets focus."
  },
  {
    id: "fc-4",
    category: "Mindset Shift",
    front: "Overwhelmed by perfectionism?",
    back: "A finished task is infinitely better than an unstarted perfect task. Lower your bar to 'draft format' and iterate later. Action cures anxiety."
  }
];

export default function MoodCheckIn({
  tasks,
  habits,
  goals,
  onAddTask,
  onUpdateTask,
  triggerToast
}: MoodCheckInProps) {
  // Local storage mood logs
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>(() => {
    const saved = localStorage.getItem("aether_mood_logs");
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedMood, setSelectedMood] = useState<MoodLog["mood"] | "">("");
  const [moodNote, setMoodNote] = useState("");
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [notepadContent, setNotepadContent] = useState("");
  const [extractedTasks, setExtractedTasks] = useState<string[]>([]);
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);

  // Custom user-created flashcards
  const [customFlashcards, setCustomFlashcards] = useState<FlashCard[]>(() => {
    const saved = localStorage.getItem("aether_custom_flashcards");
    return saved ? JSON.parse(saved) : [];
  });
  const [newCardFront, setNewCardFront] = useState("");
  const [newCardBack, setNewCardBack] = useState("");
  const [newCardCat, setNewCardCat] = useState("Mindfulness");
  const [showAddCard, setShowAddCard] = useState(false);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem("aether_mood_logs", JSON.stringify(moodLogs));
  }, [moodLogs]);

  useEffect(() => {
    localStorage.setItem("aether_custom_flashcards", JSON.stringify(customFlashcards));
  }, [customFlashcards]);

  const allFlashcards = [...PRESET_FLASHCARDS, ...customFlashcards];

  const moodOptions = [
    { value: "great" as const, emoji: "😊", label: "Great", color: "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100/50" },
    { value: "good" as const, emoji: "🙂", label: "Good", color: "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100/50" },
    { value: "neutral" as const, emoji: "😐", label: "Neutral", color: "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100" },
    { value: "stressed" as const, emoji: "😔", label: "Stressed", color: "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/50" },
    { value: "overwhelmed" as const, emoji: "😫", label: "Overwhelmed", color: "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100/50" },
  ];

  // Workload analysis stats
  const activeTasks = tasks.filter(t => !t.completed);
  const hotTasksCount = activeTasks.filter(t => t.heatLevel === "hot").length;
  const highPriorityTasksCount = activeTasks.filter(t => t.priority === "high").length;
  const totalEstimatedHours = activeTasks.reduce((sum, t) => sum + t.estimatedHours, 0);

  const handleMoodSubmit = async (moodVal: MoodLog["mood"]) => {
    setSelectedMood(moodVal);
    const todayStr = new Date().toISOString().split("T")[0];
    
    // Check if we already have a log for today and remove it to avoid duplicates
    const filteredLogs = moodLogs.filter(log => log.date !== todayStr);
    
    const newLog: MoodLog = {
      id: Math.random().toString(36).substr(2, 9),
      date: todayStr,
      mood: moodVal,
      emoji: moodOptions.find(o => o.value === moodVal)?.emoji || "😐",
      note: moodNote.trim() || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMoodLogs([newLog, ...filteredLogs]);
    triggerToast(`Mood logged for today: ${moodVal.toUpperCase()}`);

    // Generate dynamic advice based on mood and current workload
    setIsGeneratingAdvice(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { 
              role: "user", 
              parts: [{ 
                text: `I checked in my mood today as: ${moodVal}. Here is my note: "${moodNote}". Provide a highly supportive, 2-3 sentence cognitive behavioral strategy tailored to this mood and my current workload: ${activeTasks.length} active tasks, ${highPriorityTasksCount} high-priority, ${hotTasksCount} overdue/hot tasks, total estimate ${totalEstimatedHours} hours.` 
              }] 
            }
          ],
          state: { tasks, habits, goals },
          localTime: new Date().toLocaleString()
        })
      });
      const data = await response.json();
      if (response.ok && data.text) {
        setAiAdvice(data.text);
      } else {
        throw new Error();
      }
    } catch {
      // High-fidelity fallback advice if AI is offline
      let localAdvice = "";
      if (moodVal === "stressed" || moodVal === "overwhelmed") {
        localAdvice = `Workload warning: You have ${activeTasks.length} active tasks totaling ${totalEstimatedHours} hours of deep focus. Prioritize breathing exercises and use the Reschedule button on the 'Active Deadlines' panel to defer non-critical items. Start with just 15 minutes of single-tasking.`;
      } else if (moodVal === "great" || moodVal === "good") {
        localAdvice = `Excellent mental energy! You have ${highPriorityTasksCount} high-priority items. Seize this momentum to 'Eat the Frog' first thing today. Focus is your superpower right now.`;
      } else {
        localAdvice = `Steady as she goes. Review your task list for the day and block explicit rest times to maintain cognitive equilibrium. Small increments build consistent progress.`;
      }
      setAiAdvice(localAdvice);
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  // Extract checklist tasks from Notepad content using smart patterns
  const handleExtractTasks = () => {
    if (!notepadContent.trim()) {
      triggerToast("Write some thoughts in the notepad first!");
      return;
    }

    // Split text into sentences or bullet points
    const lines = notepadContent.split(/[.\n;]/);
    const parsed: string[] = [];

    const actionKeywords = [
      "need to", "must", "have to", "should", "todo", "task", "schedule", "plan to", "draft", "write", 
      "call", "email", "finish", "complete", "make", "fix", "buy", "check"
    ];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // Simple keyword heuristics
      const hasKeyword = actionKeywords.some(kw => trimmed.toLowerCase().includes(kw));
      // Extract task title
      if (hasKeyword && trimmed.length > 5 && trimmed.length < 100) {
        // Strip out bullet prefix if any
        const cleanTitle = trimmed.replace(/^[-*•\d.\s]+/, "").trim();
        if (cleanTitle && !parsed.includes(cleanTitle)) {
          parsed.push(cleanTitle);
        }
      }
    });

    if (parsed.length > 0) {
      setExtractedTasks(parsed);
      triggerToast(`Extracted ${parsed.length} action items from your thoughts dump!`);
    } else {
      // Default fallback task if no match found
      setExtractedTasks([`Focus item: ${notepadContent.slice(0, 40).trim()}...`]);
      triggerToast("Extracted summary action point.");
    }
  };

  const handleCreateExtractedTask = (title: string) => {
    onAddTask({
      title,
      description: "Extracted automatically from thoughts notepad",
      priority: "medium",
      completed: false,
      deadline: new Date(Date.now() + 86400000).toISOString().split("T")[0],
      estimatedHours: 1.0
    });
    setExtractedTasks(prev => prev.filter(t => t !== title));
  };

  const handleAddCustomFlashcard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardFront.trim() || !newCardBack.trim()) return;

    const newCard: FlashCard = {
      id: Math.random().toString(36).substr(2, 9),
      category: newCardCat,
      front: newCardFront.trim(),
      back: newCardBack.trim()
    };

    setCustomFlashcards(prev => [...prev, newCard]);
    setNewCardFront("");
    setNewCardBack("");
    setShowAddCard(false);
    setCurrentCardIndex(allFlashcards.length); // go to newly created card
    triggerToast("Custom focus flashcard added successfully!");
  };

  const handleDeleteCustomCard = (id: string, index: number) => {
    setCustomFlashcards(prev => prev.filter(c => c.id !== id));
    setCurrentCardIndex(Math.max(0, index - 1));
    setIsFlipped(false);
    triggerToast("Flashcard deleted.");
  };

  const currentCard = allFlashcards[currentCardIndex] || PRESET_FLASHCARDS[0];

  return (
    <div className="space-y-6">
      {/* SECTION 1: Mood Check-in Question */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
            <Heart className="h-4 w-4 fill-current" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-800">Mood Check-In with AI</h3>
            <p className="text-[10px] text-slate-400 font-mono">Calibrate workload with emotional status</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <p className="text-xs font-semibold text-slate-700">How are you feeling today?</p>
          
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {moodOptions.map((opt) => {
              const isSelected = selectedMood === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => handleMoodSubmit(opt.value)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                    isSelected 
                      ? "ring-2 ring-indigo-500 bg-indigo-50/50 border-indigo-300 scale-102 font-bold shadow-sm" 
                      : opt.color
                  }`}
                >
                  <span className="text-xl mb-1">{opt.emoji}</span>
                  <span className="text-[10px] font-semibold">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
              Add personal notes or context (Optional)
            </label>
            <input
              type="text"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="e.g. Backlog is growing, slept poorly, excited to start..."
              className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400"
            />
          </div>

          {/* Smart Workload Analyzer Output */}
          {selectedMood && (
            <div className="mt-4 p-4 rounded-xl border border-indigo-100 bg-indigo-50/20">
              <div className="flex items-start gap-2.5">
                <Brain className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <h5 className="text-[11px] font-bold text-indigo-900 tracking-wide uppercase">Smart Workload Analyzer</h5>
                  {isGeneratingAdvice ? (
                    <div className="flex items-center gap-1.5 mt-1.5 text-xs text-indigo-600/80">
                      <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
                      Aether is analyzing mental workload balance...
                    </div>
                  ) : (
                    <p className="text-xs text-indigo-950 leading-relaxed mt-1">{aiAdvice}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: Flash Cards & Smart Notepad Split Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* FLASH CARDS */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between min-h-[310px]">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <h4 className="font-display text-xs font-bold text-slate-800">Mindfulness & Focus Flashcards</h4>
              </div>
              <button
                onClick={() => setShowAddCard(!showAddCard)}
                className="text-[10px] text-indigo-600 font-bold hover:underline flex items-center gap-0.5"
              >
                <Plus className="h-3 w-3" /> Add Custom
              </button>
            </div>

            {showAddCard ? (
              <form onSubmit={handleAddCustomFlashcard} className="mt-4 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[8px] font-bold text-slate-400 uppercase">Category</label>
                    <select
                      value={newCardCat}
                      onChange={(e) => setNewCardCat(e.target.value)}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none"
                    >
                      <option value="Mindfulness">Mindfulness</option>
                      <option value="Focus Strategy">Focus Strategy</option>
                      <option value="Energy">Energy</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-indigo-600 text-white rounded py-1.5 text-xs font-bold hover:bg-indigo-700 transition-colors"
                    >
                      Save Card
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[8px] font-bold text-slate-400 uppercase">Front Question/Stress Trigger</label>
                  <input
                    type="text"
                    required
                    value={newCardFront}
                    onChange={(e) => setNewCardFront(e.target.value)}
                    placeholder="e.g. Overwhelmed by tasks?"
                    className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-bold text-slate-400 uppercase">Back supportive Advice</label>
                  <textarea
                    required
                    rows={2}
                    value={newCardBack}
                    onChange={(e) => setNewCardBack(e.target.value)}
                    placeholder="e.g. Try timeblocking or drink water..."
                    className="w-full text-xs p-1.5 border border-slate-200 rounded focus:outline-none"
                  />
                </div>
              </form>
            ) : (
              <div className="mt-4">
                {/* Visual Flipping Card Container */}
                <div 
                  onClick={() => setIsFlipped(!isFlipped)}
                  className={`relative w-full h-36 rounded-xl border border-slate-150 p-4 shadow-sm cursor-pointer transition-all duration-300 flex flex-col justify-between ${
                    isFlipped 
                      ? "bg-slate-900 border-slate-800 text-slate-100" 
                      : "bg-gradient-to-br from-indigo-50/20 to-slate-50/40 hover:border-slate-300 text-slate-800"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-mono font-bold tracking-wider px-2 py-0.5 rounded-full uppercase bg-slate-100 text-slate-500 border border-slate-200 max-w-max">
                      {currentCard?.category}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400">
                      {isFlipped ? "Answer / Back" : "Click to Flip"}
                    </span>
                  </div>

                  <div className="flex-1 flex items-center justify-center text-center px-2 py-3">
                    <p className={`text-xs ${isFlipped ? "leading-relaxed italic" : "font-bold tracking-tight text-slate-800"}`}>
                      {isFlipped ? currentCard?.back : currentCard?.front}
                    </p>
                  </div>

                  <div className="flex justify-between items-center text-[9px] text-slate-400">
                    <span>Card {currentCardIndex + 1} of {allFlashcards.length}</span>
                    {currentCardIndex >= PRESET_FLASHCARDS.length && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCustomCard(currentCard.id, currentCardIndex);
                        }}
                        className="text-rose-500 hover:text-rose-600 hover:underline flex items-center gap-0.5"
                      >
                        <Trash2 className="h-3 w-3" /> Delete Card
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {!showAddCard && (
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  setCurrentCardIndex(prev => (prev === 0 ? allFlashcards.length - 1 : prev - 1));
                  setIsFlipped(false);
                }}
                className="p-1.5 rounded bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                Flash Deck
              </span>
              <button
                onClick={() => {
                  setCurrentCardIndex(prev => (prev === allFlashcards.length - 1 ? 0 : prev + 1));
                  setIsFlipped(false);
                }}
                className="p-1.5 rounded bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* SMART NOTEPAD */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between min-h-[310px]">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-500" />
                <h4 className="font-display text-xs font-bold text-slate-800">Smart Thought-Dump Notepad</h4>
              </div>
              <span className="text-[9px] text-slate-400 font-mono">Real-time action extraction</span>
            </div>

            <textarea
              value={notepadContent}
              onChange={(e) => setNotepadContent(e.target.value)}
              rows={4}
              placeholder="Dump your stress, thoughts or wild ideas here. e.g.: I must write proposal outlines, finish marketing deck, and schedule breathing focus loops tomorrow..."
              className="w-full text-xs p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 bg-slate-50/30 placeholder:text-slate-400/80 resize-none"
            />

            <button
              onClick={handleExtractTasks}
              className="w-full flex items-center justify-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-150 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-100/70 transition-all"
            >
              <Brain className="h-3.5 w-3.5" />
              Analyze & Extract Action Items
            </button>
          </div>

          {/* Extracted Tasks Action Panel */}
          {extractedTasks.length > 0 && (
            <div className="mt-3.5 p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20">
              <p className="text-[9px] font-bold text-emerald-800 uppercase tracking-wider mb-2">
                Extracted Productivity Loop Items:
              </p>
              <div className="space-y-1.5 max-h-[110px] overflow-y-auto">
                {extractedTasks.map((title, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 p-1.5 rounded bg-white border border-slate-100 text-xs">
                    <span className="truncate text-slate-700 font-medium">{title}</span>
                    <button
                      onClick={() => handleCreateExtractedTask(title)}
                      className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2 py-0.5 rounded-full shrink-0 flex items-center gap-0.5"
                    >
                      <Plus className="h-3 w-3" /> Add Loop
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* PAST MOOD CALENDAR LOG */}
      {moodLogs.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Calendar className="h-4 w-4 text-slate-500" />
            <h4 className="font-display text-xs font-bold text-slate-800">Your Emotional Baseline & Workload Trend</h4>
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {moodLogs.slice(0, 10).map((log) => (
              <div 
                key={log.id} 
                className="flex flex-col items-center p-3 rounded-xl border border-slate-100 bg-slate-50/50 min-w-[100px] text-center shrink-0"
              >
                <span className="text-xl mb-1">{log.emoji}</span>
                <span className="text-[10px] font-bold text-slate-600 capitalize">{log.mood}</span>
                <span className="text-[8px] text-slate-400 font-mono mt-0.5">{log.date}</span>
                {log.note && (
                  <p className="text-[8px] text-slate-500 truncate w-full max-w-[85px] mt-1 hover:text-indigo-600 cursor-help" title={log.note}>
                    "{log.note}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
