export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  deadline: string; // YYYY-MM-DD
  estimatedHours: number;
  completed: boolean;
  heatLevel: 'cold' | 'warm' | 'hot'; // calculated/AI-assisted risk rating
  subtasks: SubTask[];
  scheduledDate?: string; // YYYY-MM-DD for calendar block
  scheduledTime?: string; // HH:MM
}

export interface Habit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  completedDates: string[]; // List of 'YYYY-MM-DD'
  streak: number;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  targetDate: string; // YYYY-MM-DD
  progress: number; // percentage 0 - 100
  milestones: { id: string; title: string; completed: boolean }[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // YYYY-MM-DDTHH:MM
  end: string;   // YYYY-MM-DDTHH:MM
  type: 'task_block' | 'habit_block' | 'manual';
  associatedId?: string; // reference to task or habit
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  audioUrl?: string; // Audio URL for voice responses
  suggestions?: string[]; // Quick action suggestions
}

export interface AIBriefing {
  greeting: string;
  summary: string;
  actionItems: string[];
  motivationalQuote: string;
  productivityTip: string;
  alertMessage: string | null;
}

export interface MoodLog {
  id: string;
  date: string; // YYYY-MM-DD
  mood: 'great' | 'good' | 'neutral' | 'stressed' | 'overwhelmed';
  emoji: string;
  note?: string;
  timestamp: string;
}

export interface FlashCard {
  id: string;
  front: string;
  back: string;
  category: string;
}

