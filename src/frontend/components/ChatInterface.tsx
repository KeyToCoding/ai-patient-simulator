"use client";

import { detectLanguage } from "@/backend/language";
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import { Send, Mic, Volume2, VolumeX, AlertCircle, PlayCircle, Loader2 } from "lucide-react";
import { Message } from "@/frontend/types";

interface ChatInterfaceProps {
  messages: Message[];
  awaitingRetry?: boolean;
  onSendMessage: (text: string) => Promise<boolean>;
  isTyping: boolean;
  onCompleteSimulation: () => void;
  voiceEnabled: boolean;
  setVoiceEnabled: (enabled: boolean) => void;
  patientName: string;
  patientGender: string;
  speechLang: "en-IN" | "hi-IN";
  setSpeechLang: (lang: "en-IN" | "hi-IN") => void;
  selectedVoiceName: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionAlternativeLike>>;
}

interface SpeechRecognitionErrorLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

const subscribeToSpeechPlayback = () => () => {};
const getSpeechPlaybackSupport = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

export default function ChatInterface({
  messages,
  awaitingRetry,
  onSendMessage,
  isTyping,
  onCompleteSimulation,
  voiceEnabled,
  setVoiceEnabled,
  patientName,
  patientGender,
  speechLang,
  setSpeechLang,
  selectedVoiceName,
}: ChatInterfaceProps) {
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const speechPlaybackSupported = useSyncExternalStore(
    subscribeToSpeechPlayback,
    getSpeechPlaybackSupport,
    () => false,
  );
  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recordingRequestedRef = useRef(false);
  const lastTranscriptRef = useRef("");

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Set up SpeechRecognition Web API - runs/recreates when speechLang changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const SpeechRecognition =
          (window as SpeechRecognitionWindow).SpeechRecognition ||
          (window as SpeechRecognitionWindow).webkitSpeechRecognition;
        
        if (SpeechRecognition) {
          const rec = new SpeechRecognition();
          rec.continuous = false;
          rec.interimResults = false;
          rec.lang = speechLang; // Dynamically set English (India) or Hindi (India)

          rec.onstart = () => {
            recordingRequestedRef.current = true;
            setIsRecording(true);
            setRecordingError(null);
            lastTranscriptRef.current = "";
          };

          rec.onresult = (event: SpeechRecognitionEventLike) => {
            const transcript = event.results[0]?.[0]?.transcript.trim();
            if (transcript && transcript !== lastTranscriptRef.current) {
              lastTranscriptRef.current = transcript;
              setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
            }
          };

          rec.onerror = (event) => {
            const message =
              event.error === "not-allowed" || event.error === "service-not-allowed"
                ? "Microphone permission was denied. You can continue by typing."
                : event.error === "no-speech"
                  ? "No speech was detected. Try again or type your message."
                  : "Speech recognition failed. You can continue by typing.";
            recordingRequestedRef.current = false;
            setRecordingError(message);
            setIsRecording(false);
          };

          rec.onend = () => {
            recordingRequestedRef.current = false;
            setIsRecording(false);
          };

          recognitionRef.current = rec;
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? `Speech recognition could not be initialized: ${error.message}`
            : "Speech recognition could not be initialized. You can continue by typing.";
        window.setTimeout(() => setRecordingError(message), 0);
      }
    }

    return () => {
      recordingRequestedRef.current = false;
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, [speechLang]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    if (!voiceEnabled && typeof window !== "undefined") {
      window.speechSynthesis?.cancel();
    }
  }, [voiceEnabled]);

  const handleStartRecording = () => {
    if (!recognitionRef.current) {
      setRecordingError(
        "Speech recognition is not supported in this browser. You can continue by typing.",
      );
      return;
    }
    if (recordingRequestedRef.current) return;
    try {
      recordingRequestedRef.current = true;
      recognitionRef.current.start();
    } catch {
      recordingRequestedRef.current = false;
      setRecordingError("Unable to start speech recognition. Please try again.");
    }
  };

  const handleStopRecording = () => {
    if (recognitionRef.current && recordingRequestedRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        recordingRequestedRef.current = false;
        setRecordingError("Unable to stop speech recognition.");
      }
    }
  };

  const handleRecordingToggle = () => {
    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    if (awaitingRetry || isTyping) return;
    const text = inputText.trim();
    setInputText("");
    await onSendMessage(text);
  };

  const speakText = useCallback((text: string): boolean => {
    try {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Prefer the Hindi locale for both Hindi scripts and Roman Hindi.
        const isHindiText = detectLanguage(text) !== "english";
        utterance.lang = isHindiText ? "hi-IN" : "en-IN";

        const isMale = patientGender.toLowerCase() === "male";
        const voices = window.speechSynthesis.getVoices();

        let chosenVoice: SpeechSynthesisVoice | undefined;

        // 1. Try to find the user's explicitly selected voice first
        if (selectedVoiceName) {
          chosenVoice = voices.find((v) => v.name === selectedVoiceName);
        }

        // 2. If no voice selected, try matching dynamic accents (en-IN / hi-IN) + Gender
        if (!chosenVoice) {
          chosenVoice = voices.find((voice) => {
            const name = voice.name.toLowerCase();
            const lang = voice.lang.toLowerCase();
            
            const langMatch = isHindiText 
              ? (lang.startsWith("hi") || name.includes("hindi"))
              : (lang.startsWith("en-in") || name.includes("india"));
              
            if (!langMatch) return false;

            if (isMale) {
              return name.includes("male") || name.includes("ravi") || name.includes("hemant") || name.includes("rishi") || name.includes("david") || name.includes("george");
            } else {
              return name.includes("female") || name.includes("heera") || name.includes("kalpana") || name.includes("zira") || name.includes("samantha") || name.includes("isha") || name.includes("lekha");
            }
          });
        }

        // 3. Fallback to language matching only
        if (!chosenVoice) {
          chosenVoice = voices.find((voice) => {
            const name = voice.name.toLowerCase();
            const lang = voice.lang.toLowerCase();
            return isHindiText 
              ? (lang.startsWith("hi") || name.includes("hindi"))
              : (lang.startsWith("en-in") || name.includes("india"));
          });
        }

        // 4. Generic gender matching
        if (!chosenVoice) {
          chosenVoice = voices.find((voice) => {
            const name = voice.name.toLowerCase();
            if (isMale) {
              return name.includes("male") || name.includes("david") || name.includes("google uk english male");
            } else {
              return name.includes("female") || name.includes("zira") || name.includes("samantha") || name.includes("google us english");
            }
          });
        }

        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }

        utterance.pitch = isMale ? 0.82 : 1.0; // Deeper pitch for male patients
        utterance.rate = 0.92; // Slightly slower speed for older patients
        
        window.speechSynthesis.speak(utterance);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, [patientGender, selectedVoiceName]);

  const handleSpeakText = (text: string) => {
    if (!speakText(text)) {
      setRecordingError("Speech playback failed. You can continue by reading the text.");
    }
  };

  // Speaks out the last message if it's from the patient and voice is enabled
  useEffect(() => {
    if (messages.length > 0 && voiceEnabled) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.sender === "patient") {
        const timer = window.setTimeout(() => {
          if (!speakText(lastMessage.text)) {
            setRecordingError("Speech playback failed. You can continue by reading the text.");
          }
        }, 0);
        return () => window.clearTimeout(timer);
      }
    }
  }, [messages, voiceEnabled, speakText]);

  const firstName = patientName.split(" ")[0];

  return (
    <section aria-label={`Consultation with ${patientName}`} className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <header className="flex shrink-0 flex-col gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0 sm:flex-1">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-40 motion-reduce:animate-none"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-teal-700 dark:bg-teal-400"></span>
            </span>
            Consultation workspace
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Text or speak with {firstName}. English and Hindi/Hinglish are supported.
          </p>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            aria-pressed={voiceEnabled}
            aria-label={
              !speechPlaybackSupported
                ? "Speech playback is unavailable in this browser"
                : voiceEnabled
                  ? "Turn off spoken patient replies"
                  : "Turn on spoken patient replies"
            }
            disabled={!speechPlaybackSupported}
            className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
              voiceEnabled
                ? "border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
                : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {!speechPlaybackSupported ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : voiceEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {!speechPlaybackSupported
                ? "Voice unavailable"
                : voiceEnabled
                  ? "Voice replies on"
                  : "Voice replies off"}
            </span>
            <span className="sm:hidden">
              {!speechPlaybackSupported
                ? "Unavailable"
                : voiceEnabled
                  ? "Voice on"
                  : "Voice off"}
            </span>
          </button>
          <button
            type="button"
            onClick={onCompleteSimulation}
            disabled={isTyping}
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-200"
          >
            Complete consultation
          </button>
        </div>
      </header>

      <div
        className="flex-1 space-y-4 overflow-y-auto bg-slate-50/80 p-3 dark:bg-slate-950/40 sm:space-y-5 sm:p-5"
        role="log"
        aria-label="Consultation messages"
        aria-relevant="additions text"
      >
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 py-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200">
              <Volume2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">Start the consultation</h4>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Ask {firstName} about their symptoms, or start with a greeting. You can type in English, Hindi, or Hinglish.
            </p>
            <button
              type="button"
              onClick={() => onSendMessage(`Hello Mr${patientGender === "Male" ? "" : "s"}. ${firstName}, I'm your doctor today. What brings you in?`)}
              className="mt-4 min-h-10 rounded-lg bg-teal-800 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-900 dark:bg-teal-700 dark:hover:bg-teal-600"
            >
              Send standard greeting
            </button>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === "doctor" ? "justify-end" : "justify-start"}`}
            >
              <article
                className={`w-fit max-w-[92%] break-words rounded-2xl px-3.5 py-3 shadow-sm sm:max-w-[82%] sm:px-4 ${
                  msg.sender === "doctor"
                    ? "rounded-tr-md bg-teal-800 text-white dark:bg-teal-700"
                    : "rounded-tl-md border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                }`}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <span className={`text-[10px] font-bold uppercase tracking-wide ${
                    msg.sender === "doctor" ? "text-teal-100" : "text-slate-600 dark:text-slate-300"
                  }`}>
                    {msg.sender === "doctor"
                      ? "Doctor · Dr. Card"
                      : `${msg.isMock ? "Mock patient" : "Patient"} · ${firstName}`}
                  </span>
                  <time
                    className={`text-[10px] tabular-nums ${
                      msg.sender === "doctor" ? "text-teal-100/90" : "text-slate-500 dark:text-slate-400"
                    }`}
                    dateTime={new Date(msg.timestamp).toISOString()}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed [overflow-wrap:anywhere]">{msg.text}</p>
                {msg.sender === "patient" && (
                  <button
                    type="button"
                    onClick={() => handleSpeakText(msg.text)}
                    disabled={!speechPlaybackSupported}
                    className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-[10px] font-semibold text-teal-800 transition-colors hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-slate-700"
                    aria-label={
                      speechPlaybackSupported
                        ? `Play ${firstName}'s reply aloud`
                        : "Speech playback is unavailable in this browser"
                    }
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    {speechPlaybackSupported ? "Play reply" : "Playback unavailable"}
                  </button>
                )}
              </article>
            </div>
          ))
        )}

        {isTyping && (
          <div className="flex justify-start" role="status" aria-live="polite">
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <Loader2 className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-300" aria-hidden="true" />
              <span className="text-xs font-medium">{firstName} is preparing a response</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {recordingError && (
        <div role="alert" className="flex items-center gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{recordingError}</span>
          <button
            type="button"
            onClick={() => setRecordingError(null)}
            className="ml-auto min-h-8 rounded px-2 font-semibold underline underline-offset-2"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="shrink-0 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:p-4">
        <form onSubmit={handleSend} className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleRecordingToggle}
            disabled={isTyping}
            aria-pressed={isRecording}
            aria-label={isRecording ? "Stop microphone input" : `Start microphone input in ${speechLang === "hi-IN" ? "Hindi" : "English"}`}
            aria-describedby="microphone-help"
            title={isRecording ? "Stop microphone input" : "Start microphone input"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              isRecording
                ? "border-rose-600 bg-rose-600 text-white motion-safe:animate-pulse"
                : "border-slate-300 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500 dark:hover:text-teal-300"
            }`}
          >
            {isRecording ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
          </button>

          <div className="flex h-11 shrink-0 items-center rounded-xl border border-slate-300 bg-slate-50 p-1 dark:border-slate-600 dark:bg-slate-800" role="group" aria-label="Microphone language">
            <button
              type="button"
              onClick={() => setSpeechLang("en-IN")}
              aria-pressed={speechLang === "en-IN"}
              className={`h-9 min-w-9 rounded-lg px-2 text-xs font-bold transition-colors ${
                speechLang === "en-IN"
                  ? "bg-teal-800 text-white shadow-sm"
                  : "text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
              title="Microphone language: English"
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setSpeechLang("hi-IN")}
              aria-pressed={speechLang === "hi-IN"}
              className={`h-9 min-w-9 rounded-lg px-2 text-xs font-bold transition-colors ${
                speechLang === "hi-IN"
                  ? "bg-teal-800 text-white shadow-sm"
                  : "text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
              title="Microphone language: Hindi"
            >
              HI
            </button>
          </div>

          <label htmlFor="consultation-message" className="sr-only">Message to {firstName}</label>
          <input
            maxLength={4000}
            id="consultation-message"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isTyping}
            placeholder={
              isRecording
                ? `Listening in ${speechLang === "hi-IN" ? "Hindi" : "English"}...`
                : "Ask a question..."
            }
            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 sm:px-4"
          />

          <button
            type="submit"
            disabled={isTyping || awaitingRetry || !inputText.trim()}
            aria-label="Send message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-800 text-white shadow-sm transition-colors hover:bg-teal-900 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:bg-teal-700 dark:hover:bg-teal-600 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
        <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] leading-relaxed text-slate-600 dark:text-slate-400">
          <span id="microphone-help" className="min-w-0">
            {isRecording
              ? `Listening in ${speechLang === "hi-IN" ? "Hindi" : "English"}… Select the microphone again to stop.`
              : "Microphone may require permission and a secure connection. Text is always available."}
          </span>
          <span className="hidden shrink-0 font-medium sm:inline">
            {firstName} · {patientGender}
          </span>
        </div>
      </div>
    </section>
  );
}
