"use client";

import { recentConversation } from "@/frontend/recentConversation";
import { PersonalGeminiSession } from "@/frontend/byok";
import PersonalKeySettings from "@/frontend/components/PersonalKeySettings";
import React, { useState, useEffect, useRef } from "react";
import { Settings, RefreshCw, Clock, Stethoscope, AlertCircle, ToggleLeft, ToggleRight, X } from "lucide-react";
import PatientFile from "@/frontend/components/PatientFile";
import ChatInterface from "@/frontend/components/ChatInterface";
import FeedbackDashboard from "@/frontend/components/FeedbackDashboard";
import { Message, WebVoice } from "@/frontend/types";
import { PATIENTS } from "@/db/patients";

const getCurrentTimestamp = () => Date.now();

export default function Home() {
  const [viewMode, setViewMode] = useState<"simulation" | "feedback">("simulation");
  const [mobileTab, setMobileTab] = useState<"file" | "chat">("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState(0);
  const [timerActive, setTimerActive] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [isMockMode, setIsMockMode] = useState(true);
  const [personal] = useState(() => new PersonalGeminiSession());
  const [connectionIssue, setConnectionIssue] = useState("");
  const [keyDraft, setKeyDraft] = useState(false);
  const [personalActive, setPersonalActive] = useState(false);
  const [pilotInvite, setPilotInvite] = useState("");
  const [settingsMockMode, setSettingsMockMode] = useState(true);
  const [liveModeAvailability, setLiveModeAvailability] = useState<
    "checking" | "enabled" | "disabled" | "error"
  >("checking");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  // Dynamic Case Management
  const [activePatientIndex, setActivePatientIndex] = useState<number>(0);
  const [speechLang, setSpeechLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [leftPanelMode, setLeftPanelMode] = useState<"chart" | "list">("chart");

  // Browser voice options lists
  const [availableVoices, setAvailableVoices] = useState<WebVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsDialogRef = useRef<HTMLDivElement>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const requestGenerationRef = useRef(0);
  const requestInFlightRef = useRef(false);
  const messageIdRef = useRef(0);

  const liveModeEnabled = liveModeAvailability === "enabled";

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSessionStartedAt(getCurrentTimestamp()),
      0,
    );
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("gemini_api_key");
      const storedMockMode = localStorage.getItem("mock_mode_active");
      const storedVoice = localStorage.getItem("voice_enabled");
      const storedPatientIndex = localStorage.getItem("active_patient_index");
      let isMounted = true;

      Promise.resolve().then(() => {
        if (!isMounted) return;
        if (storedMockMode === "true") setIsMockMode(true);
        if (storedVoice !== null) setVoiceEnabled(storedVoice === "true");
        if (storedPatientIndex !== null) {
          const idx = parseInt(storedPatientIndex);
          if (idx >= 0 && idx < PATIENTS.length) {
            setActivePatientIndex(idx);
          }
        }
      });

      const loadLiveModeAvailability = async () => {
        try {
          const response = await fetch("/api/chat", {
            method: "GET",
            cache: "no-store",
          });
          if (!response.ok) {
            throw new Error("Could not read the server's live-mode setting.");
          }

          const data: unknown = await response.json();
          if (
            typeof data !== "object" ||
            data === null ||
            !("liveModeEnabled" in data) ||
            typeof data.liveModeEnabled !== "boolean"
          ) {
            throw new Error("The server returned an invalid live-mode setting.");
          }

          if (!isMounted) return;
          setLiveModeAvailability(data.liveModeEnabled ? "enabled" : "disabled");
          if (!data.liveModeEnabled && !personal.connected) {
            setIsMockMode(true);
            localStorage.setItem("mock_mode_active", "true");
          }
        } catch {
          if (!isMounted) return;
          setLiveModeAvailability("error");
          if (!personal.connected) setIsMockMode(true);
          localStorage.setItem("mock_mode_active", "true");
        }
      };

      void loadLiveModeAvailability();
      return () => {
        isMounted = false;
      };
    }
  }, [personal]);

  useEffect(() => {
    return () => {
      requestGenerationRef.current += 1;
      requestControllerRef.current?.abort();
    };
  }, []);

  // Set up and load browser voices dynamically (onvoiceschanged handles async load in Chrome/Edge)
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const synthesis = window.speechSynthesis;
      const loadVoices = () => {
        const voices = synthesis.getVoices();
        
        // Map to serializable format
        const mappedVoices = voices.map((v) => ({
          name: v.name,
          lang: v.lang,
        }));
        setAvailableVoices(mappedVoices);

        // Load stored voice choice or seek default en-IN voice
        const storedVoice = localStorage.getItem("selected_voice_name");
        if (storedVoice && voices.some((v) => v.name === storedVoice)) {
          setSelectedVoiceName(storedVoice);
        } else {
          const defaultIndianVoice = voices.find(
            (v) =>
              v.lang === "en-IN" ||
              v.lang.startsWith("en-IN") ||
              v.name.toLowerCase().includes("india") ||
              v.name.toLowerCase().includes("indian")
          );
          if (defaultIndianVoice) {
            setSelectedVoiceName(defaultIndianVoice.name);
          }
        }
      };

      loadVoices();
      synthesis.onvoiceschanged = loadVoices;
      return () => {
        if (synthesis.onvoiceschanged === loadVoices) {
          synthesis.onvoiceschanged = null;
        }
      };
    }
  }, []);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && viewMode === "simulation") {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerActive, viewMode]);

  useEffect(() => {
    if (!showSettings) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowSettings(false);
        settingsTriggerRef.current?.focus();
        return;
      }
      if (event.key === "Tab") {
        const dialog = settingsDialogRef.current;
        const focusable = dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]',
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [showSettings]);

  const cancelActiveRequest = () => {
    requestGenerationRef.current += 1;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    requestInFlightRef.current = false;
    setIsTyping(false);
  };

  const handleSaveSettings = (useMock: boolean) => {
    setConnectionIssue("");
    const selectedMockMode = useMock || (!liveModeEnabled && !personal.connected);
    if (selectedMockMode) { personal.clear(); setPersonalActive(false); }

    if (selectedMockMode) setPilotInvite("");
    if (selectedMockMode !== isMockMode) cancelActiveRequest();
    setIsMockMode(selectedMockMode);
    localStorage.setItem("mock_mode_active", String(selectedMockMode));
    setShowSettings(false);
    settingsTriggerRef.current?.focus();
    setApiError(null);
  };

  const handlePatientChange = (idx: number) => {
    cancelActiveRequest();
    setActivePatientIndex(idx);
    localStorage.setItem("active_patient_index", String(idx));
    setMessages([]);
    setElapsedTime(0);
    setTimerActive(true);
    setSessionStartedAt(getCurrentTimestamp());
    setViewMode("simulation");
    setApiError(null);
  };

  const handleVoiceToggle = (enabled: boolean) => {
    setVoiceEnabled(enabled);
    localStorage.setItem("voice_enabled", String(enabled));
  };

  // Format elapsed time to MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSendMessage = async (text: string, retry = false): Promise<boolean> => {
    const trimmedText = text.trim();
    if (!trimmedText || requestInFlightRef.current || (!retry && messages.at(-1)?.sender === "doctor")) return false;

    requestInFlightRef.current = true;
    const generation = ++requestGenerationRef.current;
    const controller = new AbortController();
    requestControllerRef.current = controller;
    const docMessage: Message = {
      id: `doc_${Date.now()}_${++messageIdRef.current}`,
      sender: "doctor",
      text: trimmedText,
      timestamp: new Date(),
    };
    const updatedMessages = retry ? messages : [...messages, docMessage];
    setMessages(updatedMessages);
    const context = recentConversation(updatedMessages);
    const deadline = window.setTimeout(() => controller.abort("timeout"), 55_000);
    setIsTyping(true);
    setApiError(null);
    const currentPatient = PATIENTS[activePatientIndex];

    try {
      if (connectionIssue) throw new Error(connectionIssue);
      let data: unknown;
      if (personalActive && !isMockMode) {
        data = await personal.reply(currentPatient, context, controller.signal);
      } else {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(!isMockMode && pilotInvite ? { Authorization: "Bearer " + pilotInvite } : {}),
          },
          signal: controller.signal,
          body: JSON.stringify({
            mode: isMockMode ? "mock" : "live",
            patientId: currentPatient.id,
            messages: context.map((m) => ({
              sender: m.sender,
              text: m.text,
            })),
          }),
        });

        data = await response.json();
        if (!response.ok) {
          const message =
            typeof data === "object" &&
            data !== null &&
            "error" in data &&
            typeof data.error === "string"
              ? data.error
              : "The consultation could not be completed. Try again later.";
          throw new Error(message);
        }
      }

      if (
        typeof data !== "object" ||
        data === null ||
        !("text" in data) ||
        typeof data.text !== "string" || !data.text.trim() ||
        !("isMock" in data) ||
        typeof data.isMock !== "boolean"
      ) {
        throw new Error("The consultation service returned an invalid response.");
      }
      if (data.isMock !== isMockMode) {
        throw new Error("The response mode did not match the selected mode. Try again.");
      }
      if (requestGenerationRef.current !== generation) return false;
      controller.signal.throwIfAborted();

      const patientMessage: Message = {
        id: `pat_${Date.now()}_${++messageIdRef.current}`,
        sender: "patient",
        text: data.text,
        isMock: data.isMock,
        timestamp: new Date(),
      };
      setMessages([...updatedMessages, patientMessage]);
      return true;
    } catch (error) {
      if (requestGenerationRef.current !== generation) return false;

      let reason = error instanceof Error ? error.message : "The consultation could not be completed.";
      if (controller.signal.aborted) reason = "The response timed out. Your message is saved.";
      else if (error instanceof TypeError) reason = "Connection interrupted. Reconnect and retry your message.";
      setApiError(reason);
      return false;
    } finally {
      window.clearTimeout(deadline);
      if (requestGenerationRef.current === generation) {
        requestInFlightRef.current = false;
        requestControllerRef.current = null;
        setIsTyping(false);
      }
    }
  };

  const handleRestart = () => {
    cancelActiveRequest();
    setMessages([]);
    setElapsedTime(0);
    setTimerActive(true);
    setSessionStartedAt(getCurrentTimestamp());
    setViewMode("simulation");
    setMobileTab("chat");
    setApiError(null);
  };

  const handleCompleteSimulation = () => {
    setTimerActive(false);
    setViewMode("feedback");
  };

  const activeProfile = PATIENTS[activePatientIndex];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f3f6f9] font-sans text-slate-800 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Clinical Dashboard Navigation */}
      <header className="sticky top-0 z-10 shrink-0 border-b border-slate-200/80 bg-white/95 px-3 py-3 shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 sm:px-5 sm:py-4">
        <div className="mx-auto flex w-full max-w-[1580px] flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="shrink-0 rounded-xl bg-teal-700 p-2.5 text-white shadow-md shadow-teal-900/15">
              <Stethoscope className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                Clinical Simulation Suite
              </h1>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50 motion-reduce:animate-none"></span>
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600"></span>
                </span>
                <span className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-xs">
                  {activeProfile.name} · <span className="sm:hidden">{connectionIssue ? "Disconnected" : isMockMode ? "Demo" : "Gemini"}</span><span className="hidden sm:inline">{activeProfile.region}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Active stats & Controls */}
          <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
            <span
              role="status"
              aria-label={`Simulation mode: ${isMockMode ? "local mock" : "Gemini"}`}
              className="inline-flex h-2.5 w-2.5 items-center justify-center rounded-full bg-teal-700 ring-2 ring-teal-100 dark:bg-teal-400 dark:ring-teal-950 sm:h-auto sm:w-auto sm:rounded-full sm:border sm:border-teal-200 sm:bg-teal-50 sm:px-2.5 sm:py-1 sm:text-[10px] sm:font-semibold sm:text-teal-800 sm:ring-0 dark:sm:border-teal-900 dark:sm:bg-teal-950/50 dark:sm:text-teal-300"
            >
              <span className="sr-only sm:not-sr-only">{connectionIssue ? "Gemini disconnected" : isMockMode ? "Scripted demo" : personalActive ? "Personal Gemini · " + personal.model : "Gemini pilot"}</span>
            </span>
            {/* Session Timer */}
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:gap-2 sm:px-3.5">
              <Clock className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span className="hidden sm:inline">Session</span>
              <span aria-label={`Session duration ${formatTime(elapsedTime)}`}>{formatTime(elapsedTime)}</span>
            </div>

            {/* Reset Button */}
            <button
              onClick={handleRestart}
              className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              title="Reset case simulation"
              aria-label="Reset case simulation"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Settings Trigger */}
            <button
              ref={settingsTriggerRef}
              onClick={() => {
                setSettingsMockMode(isMockMode);
                setKeyDraft(false); setShowSettings(true);
              }}
              className="relative inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-2.5 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              title="Simulator settings"
              aria-label="Open simulator settings"
              aria-haspopup="dialog"
            >
              <Settings className="h-4 w-4" aria-hidden="true" /> Settings
              {(isMockMode || activePatientIndex !== 0) && (
                <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-500 dark:border-slate-900" aria-hidden="true"></span>
              )}
            </button>
          </div>
        </div>
      </header>

      {connectionIssue && !showSettings && <p role="alert" className="px-3 text-sm">{connectionIssue} <button type="button" className="underline" onClick={() => handleSaveSettings(true)}>Use scripted demo</button></p>}
      {personalActive && <p role="status" className="px-3 text-sm font-semibold text-teal-700">Personal Gemini · {personal.model}</p>}
      {/* Main Content Workspace */}
      <main className={`mx-auto flex min-h-0 w-full max-w-[1580px] flex-1 flex-col px-3 py-3 sm:px-5 sm:py-5 ${viewMode === "simulation" ? "overflow-hidden" : "overflow-y-auto"}`}>
        {offline && <p role="status">Offline. Your consultation is saved in this tab. Reconnect to send or retry.</p>}
        {isTyping && <button type="button" className="self-end rounded-lg border px-3 py-2" onClick={() => { cancelActiveRequest(); setApiError("Response canceled. Your message is saved."); }}>Cancel pending response</button>}
        {!isTyping && messages.at(-1)?.sender === "doctor" && viewMode === "simulation" && <button type="button" disabled={offline} className="self-end rounded-lg border px-3 py-2" onClick={() => void handleSendMessage(messages[messages.length - 1].text, true)}>Retry last message</button>}
        {apiError && (
          <div role="alert" className="mb-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200 sm:mb-4 sm:p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <span className="block font-semibold">Consultation could not continue</span>
              <p className="mt-0.5">{apiError}</p>
              {(!isMockMode || connectionIssue) && (
                <button
                  onClick={() => {setSettingsMockMode(isMockMode); setKeyDraft(false); setShowSettings(true);}}
                  className="mt-2 text-xs font-semibold text-rose-750 underline"
                >
                  Change key or switch to demo
                </button>
              )}
            </div>
          </div>
        )}

        {viewMode === "simulation" ? (
          <>
            {/* Mobile View Toggle Tabs */}
            <div role="tablist" aria-label="Consultation workspace" className="mb-3 flex shrink-0 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 xl:hidden">
              <button
                type="button"
                role="tab"
                id="patient-chart-tab"
                aria-controls="patient-panel"
                aria-selected={mobileTab === "file"}
                onClick={() => setMobileTab("file")}
                className={`min-h-10 flex-1 rounded-lg px-3 text-center text-xs font-semibold transition-colors ${
                  mobileTab === "file"
                    ? "bg-teal-800 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                Patient chart
              </button>
              <button
                type="button"
                role="tab"
                id="consultation-tab"
                aria-controls="consultation-panel"
                aria-selected={mobileTab === "chat"}
                onClick={() => setMobileTab("chat")}
                className={`min-h-10 flex-1 rounded-lg px-3 text-center text-xs font-semibold transition-colors ${
                  mobileTab === "chat"
                    ? "bg-teal-800 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                Consultation
              </button>
            </div>

            {/* Split Screen Workspace Grid */}
            <div className="grid min-h-0 flex-1 grid-cols-12 gap-3 lg:gap-4">
              {/* Left Column: Patient File Card or Dynamic Cases Database */}
              <div
                className={`${
                  mobileTab === "file" ? "flex" : "hidden"
                } col-span-12 min-h-0 flex-col gap-3 xl:col-span-5 xl:flex`}
                id="patient-panel"
                role="tabpanel"
                aria-labelledby="patient-chart-tab"
              >
                {/* Visual Panels Switcher */}
                <div className="flex shrink-0 gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setLeftPanelMode("chart")}
                    aria-pressed={leftPanelMode === "chart"}
                    className={`min-h-9 flex-1 rounded-lg px-2 text-center transition-colors ${
                      leftPanelMode === "chart"
                        ? "bg-teal-800 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    Active Chart
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeftPanelMode("list")}
                    aria-pressed={leftPanelMode === "list"}
                    className={`min-h-9 flex-1 rounded-lg px-2 text-center transition-colors ${
                      leftPanelMode === "list"
                        ? "bg-teal-800 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    Case directory <span className="text-[10px] opacity-80">({PATIENTS.length})</span>
                  </button>
                </div>

                {/* Left Panel Workspace */}
                <div className="min-h-0 flex-1">
                  {leftPanelMode === "chart" ? (
                    <PatientFile
                      name={activeProfile.name}
                      age={activeProfile.age}
                      gender={activeProfile.gender}
                      complaint={activeProfile.complaint}
                      history={activeProfile.history}
                      medications={activeProfile.medications}
                      allergies={activeProfile.allergies}
                      region={activeProfile.region}
                      stgGuideline={activeProfile.stgGuideline}
                      differentials={activeProfile.differentials}
                    />
                  ) : (
                    /* Visual Grid of Multiple Patient Cards */
                    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                      <div className="mb-3">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          Fictional case library
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          Choose a case to begin a fresh educational simulation.
                        </p>
                      </div>

                      <div className="flex-1 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                        {PATIENTS.map((p, idx) => (
                          <button
                            type="button"
                            key={p.id}
                            aria-pressed={activePatientIndex === idx}
                            onClick={() => {
                              handlePatientChange(idx);
                              setLeftPanelMode("chart");
                            }}
                            className={`w-full rounded-xl border p-3 text-left transition-colors ${
                              activePatientIndex === idx
                                ? "border-teal-600 bg-teal-50 dark:border-teal-500 dark:bg-teal-950/30"
                                : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                            }`}
                          >
                            <span className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                {p.name}
                              </span>
                              <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[9px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                {p.region}
                              </span>
                            </span>
                            <span className="mt-1.5 block text-[11px] text-slate-600 dark:text-slate-400">
                              {p.gender} · Age {p.age} · {p.complaint.split(" (")[0]}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Active Simulation Chat */}
              <div
                className={`${
                  mobileTab === "chat" ? "flex" : "hidden"
                } col-span-12 min-h-0 flex-col xl:col-span-7 xl:flex`}
                id="consultation-panel"
                role="tabpanel"
                aria-labelledby="consultation-tab"
              >
                <ChatInterface
                  key={activeProfile.id}
                  messages={messages}
                  awaitingRetry={!isTyping && messages.at(-1)?.sender === "doctor"}
                  onSendMessage={handleSendMessage}
                  isTyping={isTyping}
                  onCompleteSimulation={handleCompleteSimulation}
                  voiceEnabled={voiceEnabled}
                  setVoiceEnabled={handleVoiceToggle}
                  patientName={activeProfile.name}
                  patientGender={activeProfile.gender}
                  speechLang={speechLang}
                  setSpeechLang={setSpeechLang}
                  selectedVoiceName={selectedVoiceName}
                />
              </div>
            </div>
          </>
        ) : (
          <FeedbackDashboard 
            messages={messages} 
            onRestart={handleRestart} 
            patient={activeProfile}
            elapsedTime={elapsedTime}
            sessionStartedAt={sessionStartedAt}
          />
        )}
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div
            ref={settingsDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className="my-auto max-h-[min(90dvh,760px)] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="settings-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Simulator settings
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Configure the simulation mode, case, and browser voice.
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  setShowSettings(false);
                  settingsTriggerRef.current?.focus();
                }}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close simulator settings"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <PersonalKeySettings session={personal} patient={activeProfile} onDraft={setKeyDraft} onIssue={setConnectionIssue} onConnect={() => {
                setConnectionIssue(""); cancelActiveRequest(); setPersonalActive(true); setIsMockMode(false);
                setSettingsMockMode(false); setPilotInvite(""); setApiError(null);
              }} onRemove={() => {
                cancelActiveRequest(); personal.clear(); setPersonalActive(false);
                setIsMockMode(true); setSettingsMockMode(true); setApiError(null);
              }} />
              {/* Patient Case Selector */}
              <div className="space-y-1.5">
                <label htmlFor="settings-patient" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Select patient case
                </label>
                <select
                  id="settings-patient"
                  value={activePatientIndex}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value);
                    handlePatientChange(idx);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 transition focus:border-teal-700 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                >
                  {PATIENTS.map((p, idx) => (
                    <option key={p.id} value={idx}>
                      {p.name} ({p.gender === "Male" ? "M" : "F"}, Age {p.age}) • {p.region}
                    </option>
                  ))}
                </select>
              </div>

              {/* Voice Selector */}
              <div className="space-y-1.5">
                <label htmlFor="settings-voice" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Browser text-to-speech voice
                </label>
                <select
                  id="settings-voice"
                  value={selectedVoiceName}
                  onChange={(e) => {
                    setSelectedVoiceName(e.target.value);
                    localStorage.setItem("selected_voice_name", e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 transition focus:border-teal-700 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Auto Accent Selector</option>
                  {availableVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <span className="block text-[10px] text-slate-400 dark:text-slate-500 leading-normal">
                  Note: Select a voice containing &quot;India&quot; or &quot;en-IN&quot; / &quot;hi-IN&quot; for the Indian accent. If none are listed, you may need to add English (India) speech to your OS system settings.
                </span>
              </div>

              {/* API Mode Toggle */}
              <div className="space-y-1.5">
                <div role="group" aria-label="Simulation mode" className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSettingsMockMode(true)}
                    aria-pressed={settingsMockMode}
                    className={`min-h-14 rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors ${
                      settingsMockMode
                        ? "bg-teal-50 dark:bg-teal-950/20 border-teal-500 text-teal-700 dark:text-teal-400"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 text-slate-500 hover:border-slate-300"
                    }`}
                  >
                    Local Mock Simulator
                    <span className="block text-[9px] font-normal text-slate-400 dark:text-slate-500 mt-0.5 font-sans">
                      Scripted demo · no AI generation
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsMockMode(false)}
                    disabled={!liveModeEnabled || personalActive}
                    aria-pressed={!settingsMockMode}
                    className={`min-h-14 rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      !settingsMockMode
                        ? "bg-teal-50 dark:bg-teal-950/20 border-teal-500 text-teal-700 dark:text-teal-400"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 text-slate-500 enabled:hover:border-slate-300"
                    }`}
                  >
                    Shared Gemini pilot
                    <span className="block text-[9px] font-normal text-slate-400 dark:text-slate-500 mt-0.5 font-sans">
                      Invitation required
                    </span>
                  </button>
                </div>
              </div>

              {liveModeAvailability === "checking" && (
                <p role="status" className="text-xs text-slate-600 dark:text-slate-400">
                  Checking server live-mode availability...
                </p>
              )}
              {liveModeAvailability === "disabled" && (
                <p role="status" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  The shared Gemini pilot is disabled. You can use your own key or the scripted demo.
                </p>
              )}
              {liveModeAvailability === "error" && (
                <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  Could not verify server live-mode availability. The simulator will remain in local mock mode.
                </p>
              )}

              {!settingsMockMode && !personalActive && liveModeEnabled && (
                <label className="block text-sm">Pilot invitation
                  <input type="password" autoComplete="off" maxLength={128} value={pilotInvite}
                    onChange={event => setPilotInvite(event.target.value.trim())}
                    className="block w-full rounded border p-2" />
                </label>
              )}
              {!settingsMockMode && !personalActive && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  Live mode uses GEMINI_API_KEY configured on the server. No API key is stored in this browser. Live requests may incur provider usage or charges.
                </p>
              )}

              {/* Voice toggle in settings */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Text-to-Speech Narration
                  </span>
                  <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                    Speak {activeProfile.name.split(" ")[0]}&apos;s responses.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleVoiceToggle(!voiceEnabled)}
                  className="rounded-lg text-slate-600 transition-colors hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-300"
                  aria-label={voiceEnabled ? "Disable text-to-speech narration" : "Enable text-to-speech narration"}
                  aria-pressed={voiceEnabled}
                >
                  {voiceEnabled ? (
                    <ToggleRight className="w-10 h-10 text-teal-600" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-slate-400" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row">
              <button
                onClick={() => {
                  setShowSettings(false);
                  settingsTriggerRef.current?.focus();
                }}
                className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type={keyDraft ? "submit" : "button"}
                form={keyDraft ? "personal-connect" : undefined}
                disabled={!keyDraft && !settingsMockMode && !personalActive && !pilotInvite}
                onClick={keyDraft ? undefined : () => handleSaveSettings(settingsMockMode)}
                className="flex-1 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-teal-500/10"
              >
                {keyDraft ? "Connect personal key" : "Apply Settings"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
