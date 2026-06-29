import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini API to avoid startup crashes if key is missing
let aiInstance: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured. Please add your Gemini API Key in the Settings > Secrets panel.");
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// Robust retry wrapper for Gemini API calls (exponential backoff)
async function callGeminiWithRetry(params: {
  model: string;
  contents: any;
  config?: any;
}, retries = 2, delayMs = 1500): Promise<any> {
  const ai = getAI(); // Throws if key is missing or is placeholder
  let attempt = 0;
  while (attempt <= retries) {
    try {
      const response = await ai.models.generateContent(params);
      return response;
    } catch (error: any) {
      attempt++;
      console.warn(`Gemini API call failed (attempt ${attempt}/${retries + 1}):`, error.message || error);
      if (attempt > retries) {
        throw error;
      }
      const actualDelay = delayMs * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, actualDelay));
    }
  }
}

// --- High-Fidelity Local Fallbacks for Offline & High-Demand Support ---

function generateLocalBriefingFallback(tasks: any[], habits: any[], goals: any[]): any {
  const activeTasks = (tasks || []).filter((t: any) => !t.completed);
  const urgentTasks = activeTasks.filter((t: any) => t.priority === "high" || t.heatLevel === "hot");
  
  let greeting = "Hello productivity strategist! Let's conquer your list today.";
  let summary = "You currently have a steady pace of goals and habits.";
  let alertMessage: string | null = null;
  
  if (activeTasks.length > 0) {
    greeting = `Welcome back. Let's tackle your ${activeTasks.length} pending focus items today.`;
    summary = `You have ${activeTasks.length} active tasks. Your current workload is manageable but requires focused deep work loops.`;
  }
  
  if (urgentTasks.length > 0) {
    greeting = `A high-priority day lies ahead! Let's secure your deadlines first.`;
    summary = `You have ${urgentTasks.length} critical high-priority items in your pipeline. Prioritizing these first will dramatically lower your stress.`;
    alertMessage = `Task "${urgentTasks[0].title}" has an approaching deadline. Recommend blocking a 2-hour deep focus slot now.`;
  }

  const actionItems: string[] = [];
  if (urgentTasks.length > 0) {
    actionItems.push(`Execute the critical first step for: "${urgentTasks[0].title}".`);
  }
  if (activeTasks.length > 1) {
    const secondTask = activeTasks.find((t: any) => t.id !== (urgentTasks[0]?.id));
    if (secondTask) {
      actionItems.push(`Dedicate a 45-minute focus session to: "${secondTask.title}".`);
    }
  }
  if (habits && habits.length > 0) {
    actionItems.push(`Complete your daily loop: "${habits[0].title}".`);
  }
  
  if (actionItems.length === 0) {
    actionItems.push("Define your next major task block.", "Review your long-term goals.");
  }

  const quotes = [
    "Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort. — Paul J. Meyer",
    "Action is the foundational key to all success. — Pablo Picasso",
    "Focus on being productive instead of busy. — Tim Ferriss",
    "It is not that we have a short time to live, but that we waste a lot of it. — Seneca",
    "The way to get started is to quit talking and begin doing. — Walt Disney"
  ];
  const motivationalQuote = quotes[Math.floor(Math.random() * quotes.length)];

  const tips = [
    "Eat the Frog: Start your day with your most difficult, important task first before checking emails or messages.",
    "Pomodoro Technique: Work intensely for 25 minutes, then take a 5-minute break to replenish cognitive energy.",
    "Time Blocking: Assign specific time chunks in your calendar for specific tasks to avoid multi-tasking friction.",
    "The 2-Minute Rule: If an action takes less than two minutes, do it immediately to clear micro-stresses from your queue."
  ];
  const productivityTip = tips[Math.floor(Math.random() * tips.length)];

  return {
    greeting,
    summary: `${summary} (Aura operating in offline fallback mode)`,
    actionItems: actionItems.slice(0, 3),
    motivationalQuote,
    productivityTip,
    alertMessage
  };
}

function generateLocalPrioritizeFallback(tasks: any[]): any[] {
  if (!Array.isArray(tasks)) return [];
  
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  return tasks.map((task: any, index: number) => {
    let heatLevel = "cold";
    if (task.priority === "high") {
      heatLevel = "hot";
    } else if (task.priority === "medium") {
      heatLevel = "warm";
    }

    const subtasks = task.subtasks && task.subtasks.length > 0 
      ? task.subtasks.map((st: any) => ({ title: st.title, completed: !!st.completed }))
      : [
          { title: "Define constraints & initial roadmap", completed: false },
          { title: "Execute deep work focus block", completed: false },
          { title: "Review outputs against objectives", completed: false }
        ];

    const suggestedDate = task.deadline || tomorrowStr;
    const hour = 9 + (index % 4) * 2;
    const suggestedTime = `${String(hour).padStart(2, "0")}:00`;

    return {
      id: task.id,
      heatLevel,
      subtasks,
      suggestedDate,
      suggestedTime
    };
  });
}

function generateLocalChatFallback(messages: any[], state: any): any {
  const lastUserMessage = messages && messages.length > 0 
    ? messages[messages.length - 1]?.parts?.[0]?.text || ""
    : "";

  let text = "I am Aether, your productivity companion. Upstream AI models are currently experiencing high demand, but I am still available locally! I can process instructions such as: 'add task [title]', 'create habit [title]', or 'schedule deep focus'.";
  let suggestions = ["Schedule deep work session", "Add a new task", "Optimize current tasks"];
  let action = { type: "none", payload: {} };

  const lowerMsg = lastUserMessage.toLowerCase();

  if (lowerMsg.includes("task") && (lowerMsg.includes("add") || lowerMsg.includes("create"))) {
    const match = lastUserMessage.match(/(?:add|create)\s+(?:task|a task)?\s*["']?([^"'\n]+)["']?/i);
    const title = match ? match[1].trim() : "New Task Plan";
    text = `Command processed in offline mode: Creating task "${title}" for you now.`;
    suggestions = ["Prioritize this task", "View calendar board"];
    action = {
      type: "CREATE_TASK",
      payload: {
        title,
        priority: "medium",
        estimatedHours: 1.5
      }
    };
  } else if (lowerMsg.includes("habit") && (lowerMsg.includes("add") || lowerMsg.includes("create") || lowerMsg.includes("start"))) {
    const match = lastUserMessage.match(/(?:add|create|start)\s+(?:habit|a habit)?\s*["']?([^"'\n]+)["']?/i);
    const title = match ? match[1].trim() : "New Habit Loop";
    text = `Command processed in offline mode: Initiating habit loop "${title}" for you.`;
    suggestions = ["View habit tracker", "Ask Aether a tip"];
    action = {
      type: "CREATE_HABIT",
      payload: {
        title,
        frequency: "daily"
      }
    };
  } else if (lowerMsg.includes("schedule") || lowerMsg.includes("block") || lowerMsg.includes("calendar")) {
    text = "Command processed in offline mode: Reserving a deep focus time slot on your calendar for tomorrow at 09:00 AM.";
    suggestions = ["Optimize all tasks", "Plan my next goal"];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];
    action = {
      type: "SCHEDULE_EVENT",
      payload: {
        title: "Deep Focus Block",
        start: `${tomorrowStr}T09:00`,
        end: `${tomorrowStr}T11:00`,
        type: "task_block"
      }
    };
  } else if (lowerMsg.includes("hello") || lowerMsg.includes("hi ") || lowerMsg.includes("hey")) {
    text = "Hello! Aether is standing by. The AI network is currently experiencing high demand, but I am operating in high-fidelity local fallback mode. I can still process commands like: 'add task [title]', 'create habit [title]', or 'schedule focus session'. How would you like to proceed?";
  }

  return {
    text,
    suggestions,
    action
  };
}

// 1. Proactive Daily Briefing Endpoint
app.post("/api/briefing", async (req, res) => {
  const { tasks, habits, goals, localTime } = req.body;
  try {
    const systemPrompt = `You are a proactive, highly intelligent productivity strategist. Your job is to analyze the user's current tasks, habits, and goals, and provide an inspiring, highly practical briefing to help them plan, prioritize, and crush their goals without missing deadlines.
Current local time is ${localTime}.
Tasks list: ${JSON.stringify(tasks)}
Habits list: ${JSON.stringify(habits)}
Goals list: ${JSON.stringify(goals)}

Provide your output strictly in JSON format as specified. Check if any deadlines are high risk (e.g., tasks with close deadlines and high estimated hours) and formulate an alertMessage if so. Be specific, motivating, and action-oriented.`;

    const response = await callGeminiWithRetry({
      model: "gemini-3.5-flash",
      contents: "Generate daily productivity briefing.",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            greeting: { type: Type.STRING, description: "Personalized contextual greeting (e.g. 'Good afternoon Sarah. Let's secure your deadlines today.')" },
            summary: { type: Type.STRING, description: "High-level overview of task density, urgent threats, and visual encouragement." },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 critical, non-negotiable next steps they must execute today."
            },
            motivationalQuote: { type: Type.STRING, description: "Inspiring, context-appropriate modern quote." },
            productivityTip: { type: Type.STRING, description: "A tailored recommendation based on their workloads (e.g. 'Eat the Frog', 'Time Blocking', 'Pomodoro' etc.)" },
            alertMessage: { type: Type.STRING, description: "Urgent warning if a high-priority task's deadline is in jeopardy, otherwise null." }
          },
          required: ["greeting", "summary", "actionItems", "motivationalQuote", "productivityTip"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.warn("Briefing generation failed, running high-fidelity offline fallback:", error.message || error);
    const fallbackData = generateLocalBriefingFallback(tasks, habits, goals);
    res.json(fallbackData);
  }
});

// 2. Intelligent Task Prioritizer & Breakdowns
app.post("/api/prioritize", async (req, res) => {
  const { tasks, localTime } = req.body;
  try {
    const systemPrompt = `You are an AI Prioritization Engine. Analyze the user's tasks with deadlines and estimated hours.
Your objective:
1. Determine task heat level ('cold', 'warm', or 'hot') based on the current local time (${localTime}), deadline urgency, and workload.
2. For each task, break it down into 2-4 actionable subtasks (e.g., draft introduction, review feedback). Preserve existing completed subtasks if applicable.
3. Propose a suggestedDate (YYYY-MM-DD) and suggestedTime (HH:MM) to schedule a focus block on their calendar to proactively start the work.
4. Output a JSON array corresponding to the analyzed tasks with scheduling suggestions.`;

    const response = await callGeminiWithRetry({
      model: "gemini-3.5-flash",
      contents: `Prioritize and optimize these tasks: ${JSON.stringify(tasks)}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "The original task ID" },
              heatLevel: { type: Type.STRING, description: "cold, warm, or hot depending on risk of missing deadline" },
              subtasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "An actionable subtask mini-step" },
                    completed: { type: Type.BOOLEAN }
                  },
                  required: ["title", "completed"]
                },
                description: "Actionable micro-steps"
              },
              suggestedDate: { type: Type.STRING, description: "YYYY-MM-DD suggested work block date" },
              suggestedTime: { type: Type.STRING, description: "HH:MM suggested work block start time" }
            },
            required: ["id", "heatLevel", "subtasks", "suggestedDate", "suggestedTime"]
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    res.json(data);
  } catch (error: any) {
    console.warn("Task prioritization failed, running high-fidelity offline fallback:", error.message || error);
    const fallbackData = generateLocalPrioritizeFallback(tasks);
    res.json(fallbackData);
  }
});

// 3. AI Autonomous Productivity Chat & Task Planner
app.post("/api/chat", async (req, res) => {
  const { messages, state, localTime } = req.body;
  try {
    const systemPrompt = `You are "Aether", an autonomous, proactive AI productivity companion.
Your goals:
- Actively help the user plan, organize, and execute tasks.
- If they mention a goal, project, or massive undertaking, break it down autonomously into actionable tasks/milestones.
- Help them optimize their calendar and schedule focus sessions.
- Be supportive, concise, and focused on momentum and action. Never just say "Sure, you can do that." Suggest concrete actions!

Current local time: ${localTime}
Current User State:
- Tasks: ${JSON.stringify(state.tasks)}
- Habits: ${JSON.stringify(state.habits)}
- Goals: ${JSON.stringify(state.goals)}

You can suggest or autonomously execute actions. If the conversation triggers an action, return it in the structured 'action' field in the JSON response.
Available actions to trigger:
- "CREATE_TASK": payload fields: { title, priority, deadline, estimatedHours }
- "CREATE_HABIT": payload fields: { title, frequency }
- "SCHEDULE_EVENT": payload fields: { title, start, end, type, associatedId }
- "none": if no state action is warranted.

Example actions:
If the user says "add a high priority task to review proposal by tomorrow", set action.type to "CREATE_TASK" and details in action.payload.
If they say "let's block time tomorrow morning at 9am to work on slide deck", trigger "SCHEDULE_EVENT" with start and end times.

Keep conversational text warm, natural, and structured. Include 2-3 interactive clickable quick suggestions.`;

    const response = await callGeminiWithRetry({
      model: "gemini-3.5-flash",
      contents: JSON.stringify(messages),
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "Your empathetic and action-oriented response." },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 short, clickable follow-up suggestions for the user, e.g. 'Add task to-do list', 'Prioritize tasks now', 'Schedule deep work'."
            },
            action: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, description: "CREATE_TASK, CREATE_HABIT, SCHEDULE_EVENT, or none" },
                payload: {
                  type: Type.OBJECT,
                  description: "Parameters for creating the item, if applicable."
                }
              },
              required: ["type"]
            }
          },
          required: ["text", "suggestions", "action"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.warn("AI Companion Chat failed, running high-fidelity offline fallback:", error.message || error);
    const fallbackData = generateLocalChatFallback(messages, state);
    res.json(fallbackData);
  }
});

// 4. Gemini Text-To-Speech (Premium Audio Voice Output)
app.post("/api/tts", async (req, res) => {
  try {
    const { text, voice = "Zephyr" } = req.body;

    const response = await callGeminiWithRetry({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say naturally and supportively: ${text}` }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice }, // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audioUrl: `data:audio/wav;base64,${base64Audio}` });
    } else {
      res.status(404).json({ error: "Could not generate speech output" });
    }
  } catch (error: any) {
    console.warn("Error in Text-to-Speech, client will use local SpeechSynthesis fallback:", error.message || error);
    res.status(404).json({ error: error.message || "Failed to generate text-to-speech audio" });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", time: new Date().toISOString() });
});

// Bootstrap server and launch listener
async function bootstrap() {
  // Serve frontend assets in production / dev environment hook
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Productivity Companion Server running on http://localhost:${PORT}`);
  });
}

bootstrap();
