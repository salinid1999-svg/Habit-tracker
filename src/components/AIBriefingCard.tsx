import React, { useState } from "react";
import { Sparkles, AlertTriangle, Play, Pause, RefreshCw, Bookmark, ChevronRight } from "lucide-react";
import { AIBriefing } from "../types";

interface AIBriefingCardProps {
  briefing: AIBriefing | null;
  isLoading: boolean;
  onRefresh: () => void;
}

export default function AIBriefingCard({ briefing, isLoading, onRefresh }: AIBriefingCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speechSynthesisUtterance, setSpeechSynthesisUtterance] = useState<SpeechSynthesisUtterance | null>(null);

  const toggleSpeech = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      if (!briefing) return;
      const textToSpeak = `Here is your productivity brief. ${briefing.greeting}. ${briefing.summary}. Today's key actions are: ${briefing.actionItems.join(", ")}. Productivity recommendation: ${briefing.productivityTip}. Remember, ${briefing.motivationalQuote}`;
      
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      
      setSpeechSynthesisUtterance(utterance);
      setIsPlaying(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div id="ai-briefing-card" className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      {/* Background glow effects */}
      <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-indigo-50 blur-3xl opacity-60" />
      <div className="absolute -bottom-12 -left-12 h-32 w-32 rounded-full bg-emerald-50 blur-3xl opacity-40" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-150 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Sparkles className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">Proactive AI Briefing</h2>
            <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Aura Intelligence Engine</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {briefing && (
            <button
              onClick={toggleSpeech}
              title={isPlaying ? "Mute briefing" : "Listen to briefing"}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-200 ${
                isPlaying
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
            </button>
          )}
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-200 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin text-indigo-600" : ""}`} />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-600 font-medium">Analyzing schedules & deadlines...</p>
          <span className="text-xs text-slate-400 animate-pulse font-mono uppercase tracking-wider">Running heuristic path optimization</span>
        </div>
      ) : briefing ? (
        <div className="mt-5 space-y-5">
          {/* Alert Warnings */}
          {briefing.alertMessage && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-100 bg-rose-50 p-4 shadow-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h4 className="font-display text-sm font-bold text-rose-800">Urgent Deadline Warning</h4>
                <p className="mt-1 text-xs text-rose-700 leading-relaxed">{briefing.alertMessage}</p>
              </div>
            </div>
          )}

          {/* Welcome Greeting & Summary */}
          <div className="space-y-1.5">
            <h3 className="font-display text-base font-bold text-indigo-900">{briefing.greeting}</h3>
            <p className="text-sm leading-relaxed text-slate-700">{briefing.summary}</p>
          </div>

          {/* Action Items List */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 font-mono">Suggested Action Items</h4>
            <div className="grid gap-2">
              {briefing.actionItems.map((item, idx) => (
                <div
                  key={idx}
                  className="group flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-3 transition-colors hover:bg-slate-100"
                >
                  <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <ChevronRight className="h-3 w-3" />
                  </div>
                  <p className="text-xs font-medium text-slate-700 group-hover:text-slate-900 leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Productivity Tip */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-indigo-600">
              <Bookmark className="h-4 w-4" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider">Productivity Recommendation</span>
            </div>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed italic">{briefing.productivityTip}</p>
          </div>

          {/* Inspirational Quote Footer */}
          <div className="border-t border-slate-100 pt-4 text-center">
            <p className="text-xs italic text-slate-500 font-medium">"{briefing.motivationalQuote}"</p>
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-slate-500 space-y-3">
          <p className="text-sm">No active briefing found.</p>
          <button
            onClick={onRefresh}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow transition-all"
          >
            Create First Daily Briefing
          </button>
        </div>
      )}
    </div>
  );
}
