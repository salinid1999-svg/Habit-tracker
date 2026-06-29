import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, Mic, MicOff, Volume2, VolumeX, MessageSquareCode, CheckSquare, RefreshCw } from "lucide-react";
import { ChatMessage } from "../types";

interface AICompanionChatProps {
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => void;
  isGenerating: boolean;
  onClearHistory: () => void;
}

export default function AICompanionChat({
  chatHistory,
  onSendMessage,
  isGenerating,
  onClearHistory
}: AICompanionChatProps) {
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voicePlaybackEnabled, setVoicePlaybackEnabled] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [activeAudio, setActiveAudio] = useState<HTMLAudioElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, isGenerating]);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        if (transcript) {
          setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      rec.onerror = (e: any) => {
        console.error("Speech recognition error:", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice speech dictation is not supported in this browser. Please use Google Chrome, Microsoft Edge, or another compatible modern browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isGenerating) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const handleSuggestionClick = (prompt: string) => {
    if (isGenerating) return;
    onSendMessage(prompt);
  };

  // Play natural speech feedback
  const playSpeech = async (textToSpeak: string) => {
    if (activeAudio) {
      activeAudio.pause();
      setActiveAudio(null);
    }

    setIsPlayingAudio(true);
    try {
      // Fetch TTS stream from our backend Express API
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak }),
      });
      
      const data = await res.json();
      if (data.audioUrl) {
        const audio = new Audio(data.audioUrl);
        audio.onended = () => setIsPlayingAudio(false);
        audio.onerror = () => {
          setIsPlayingAudio(false);
          // Fallback to local offline speechSynthesis
          fallbackSpeech(textToSpeak);
        };
        setActiveAudio(audio);
        audio.play();
      } else {
        fallbackSpeech(textToSpeak);
      }
    } catch (e) {
      console.error("Error generating premium voice:", e);
      fallbackSpeech(textToSpeak);
    }
  };

  const fallbackSpeech = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onend = () => setIsPlayingAudio(false);
    utterance.onerror = () => setIsPlayingAudio(false);
    window.speechSynthesis.speak(utterance);
  };

  // Listen to the last AI response if voice mode changes or last message updates
  useEffect(() => {
    if (voicePlaybackEnabled && chatHistory.length > 0) {
      const lastMsg = chatHistory[chatHistory.length - 1];
      if (lastMsg.sender === "ai") {
        // Strip out code symbols for natural speaking
        const cleanedText = lastMsg.text
          .replace(/[*#`_-]/g, "")
          .substring(0, 200); // speak first 200 characters to keep it brief and natural
        playSpeech(cleanedText);
      }
    }
  }, [chatHistory]);

  const toggleVoicePlayback = () => {
    if (voicePlaybackEnabled) {
      if (activeAudio) {
        activeAudio.pause();
        setActiveAudio(null);
      }
      window.speechSynthesis.cancel();
      setIsPlayingAudio(false);
    }
    setVoicePlaybackEnabled(!voicePlaybackEnabled);
  };

  return (
    <div id="ai-companion-chat" className="flex flex-col h-[520px] rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-150 bg-slate-50/50 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <MessageSquareCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-sm font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
              Aura Chat Companion
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            </h2>
            <p className="font-mono text-[9px] text-emerald-700 uppercase tracking-widest font-semibold">Active Planning Companion</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mute/Unmute voice playback */}
          <button
            onClick={toggleVoicePlayback}
            title={voicePlaybackEnabled ? "Mute Voice Companion" : "Enable Voice Companion"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all duration-200 ${
              voicePlaybackEnabled
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-700 hover:bg-slate-100"
            }`}
          >
            {voicePlaybackEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            onClick={onClearHistory}
            className="text-xs font-mono border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-950 hover:bg-slate-100 px-2.5 py-1.5 rounded-lg font-semibold"
          >
            Clear History
          </button>
        </div>
      </div>

      {/* Messages Window */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-slate-50/30">
        {chatHistory.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-sm font-bold text-slate-900">Meet Aura, Your Productivity Partner</h3>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                Aura doesn't just remind you. Tell Aura about an upcoming deadline or a massive goal, and watch as Aura schedules focus blocks and breaks down tasks autonomously.
              </p>
            </div>
            {/* Quick Actions Intro */}
            <div className="flex flex-col gap-2 w-full max-w-xs pt-2">
              <button
                onClick={() => handleSuggestionClick("Break down my goal to build a mobile app in 2 weeks")}
                className="text-xs text-left bg-white border border-slate-200 p-2.5 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all shadow-sm"
              >
                "Break down my goal to build a mobile app..."
              </button>
              <button
                onClick={() => handleSuggestionClick("Let's plan working blocks for a history exam next Monday")}
                className="text-xs text-left bg-white border border-slate-200 p-2.5 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all shadow-sm"
              >
                "Let's plan working blocks for an exam..."
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {chatHistory.map((msg) => {
              const isUser = msg.sender === "user";
              return (
                <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed border ${
                    isUser
                      ? "bg-white border-slate-200 text-slate-800 rounded-tr-none shadow-sm"
                      : "bg-indigo-50/65 border-indigo-100 text-slate-800 rounded-tl-none"
                  }`}>
                    <div className="flex items-center gap-1.5 mb-1.5 font-mono text-[9px] font-semibold text-slate-400">
                      <span>{isUser ? "You" : "Aura Companion"}</span>
                      <span>•</span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <div className="whitespace-pre-line font-sans">{msg.text}</div>

                    {/* Suggestions (nested in the chat message) */}
                    {!isUser && msg.suggestions && msg.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t border-indigo-100">
                        {msg.suggestions.map((sug, i) => (
                          <button
                            key={i}
                            onClick={() => handleSuggestionClick(sug)}
                            className="text-[10px] font-semibold bg-white hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 rounded-lg px-2.5 py-1 transition-all shadow-sm"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {isGenerating && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl p-4 bg-indigo-50/40 border border-indigo-100 rounded-tl-none space-y-1">
              <div className="flex items-center gap-2 text-indigo-600 text-xs">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest animate-pulse">Aura is calculating plans...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-4 border-t border-slate-200 bg-white flex gap-2">
        <button
          type="button"
          onClick={toggleListening}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all ${
            isListening
              ? "bg-rose-50 border-rose-400 text-rose-600 shadow-sm"
              : "bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          }`}
          title={isListening ? "Stop listening" : "Start speaking (Voice-enabled companion)"}
        >
          {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={isListening ? "Listening closely..." : "Ask Aura to schedule blocks, create tasks, break down goals..."}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isGenerating}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
