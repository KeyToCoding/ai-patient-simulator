"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Circle,
  Clock,
  Download,
  FileText,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { assessConsultation } from "@/backend/assessment";
import {
  createSessionReport,
  createSessionReportFilename,
} from "@/backend/sessionReport";
import type { Patient } from "@/db/patients";
import { Message } from "@/frontend/types";

interface FeedbackDashboardProps {
  messages: Message[];
  onRestart: () => void;
  patient: Patient;
  elapsedTime: number;
  sessionStartedAt: number;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes.toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
}

interface IndicatorRingProps {
  title: string;
  description: string;
  value: string;
  detail: string;
  progress: number;
  ariaLabel: string;
  colorClass: string;
}

function IndicatorRing({
  title,
  description,
  value,
  detail,
  progress,
  ariaLabel,
  colorClass,
}: IndicatorRingProps) {
  const [animated, setAnimated] = useState(false);
  const circumference = 2 * Math.PI * 52;
  const boundedProgress = Math.min(100, Math.max(0, progress));

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setAnimated(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-1 min-h-10 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {description}
      </p>
      <div
        className="relative mt-3 flex h-36 w-36 items-center justify-center"
        role="img"
        aria-label={ariaLabel}
      >
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="64"
            cy="64"
            r="52"
            fill="none"
            stroke="currentColor"
            strokeWidth="9"
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx="64"
            cy="64"
            r="52"
            fill="none"
            stroke="currentColor"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={
              circumference * (1 - (animated ? boundedProgress : 0) / 100)
            }
            className={`motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-out ${colorClass}`}
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-3xl font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            {value}
          </span>
          <span className="mt-1 max-w-24 text-[10px] leading-tight text-slate-600 dark:text-slate-400">
            {detail}
          </span>
        </div>
      </div>
    </section>
  );
}

export default function FeedbackDashboard({
  messages,
  onRestart,
  patient,
  elapsedTime,
  sessionStartedAt,
}: FeedbackDashboardProps) {
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const assessment = useMemo(
    () => assessConsultation(messages),
    [messages],
  );
  const sessionDate = new Date(sessionStartedAt);
  const doctorMessageCount = messages.filter(
    (message) => message.sender === "doctor",
  ).length;
  const interviewCoverage =
    assessment.totalCriteria === 0
      ? 0
      : Math.round(
          (assessment.observedCriteria / assessment.totalCriteria) * 100,
        );
  const supportiveMessageCoverage =
    doctorMessageCount === 0
      ? 0
      : Math.round(
          (assessment.empathyMessagesObserved / doctorMessageCount) * 100,
        );

  const handleDownloadReport = () => {
    let downloadUrl: string | null = null;
    try {
      const exportedAt = new Date();
      const report = createSessionReport({
        patient,
        messages,
        assessment,
        sessionStartedAt,
        durationSeconds: elapsedTime,
        exportedAt,
      });
      const blob = new Blob([JSON.stringify(report, null, 2)], {
        type: "application/json",
      });
      downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = createSessionReportFilename(patient.id, exportedAt);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setExportMessage("JSON report prepared for download. It was not uploaded or saved online.");
    } catch (error) {
      setExportMessage(
        error instanceof Error
          ? `Could not download the report: ${error.message}`
          : "Could not download the report. Try again.",
      );
    } finally {
      const url = downloadUrl;
      if (url !== null) {
        window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
      }
    }
  };

  const supportiveSummary =
    assessment.empathyMessagesObserved > 0
      ? `Configured markers appeared in ${assessment.empathyMessagesObserved} of ${doctorMessageCount} doctor messages.`
      : `No configured markers were observed in ${doctorMessageCount} doctor messages.`;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-6 sm:space-y-6">
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
              Simulation completed
            </h2>
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Review educational interview indicators, practice observations, and
            your consultation transcript.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {patient.name} · Age {patient.age}
            </span>
            <span className="max-w-full truncate rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {patient.complaint}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatDuration(elapsedTime)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Started {sessionDate.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto lg:shrink-0">
          <button
            type="button"
            onClick={handleDownloadReport}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download JSON report
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-800 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-900 dark:bg-teal-700 dark:hover:bg-teal-600"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Start new case
          </button>
        </div>
      </section>

      <p role="status" aria-live="polite" className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {exportMessage ?? "The report is generated in your browser when downloaded. No session data is uploaded or persisted."}
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <IndicatorRing
          title="Interview Coverage"
          description="Unique rubric areas with at least one matched term; not a measure of clinical completeness."
          value={`${interviewCoverage}%`}
          detail={`${assessment.observedCriteria} of ${assessment.totalCriteria} areas`}
          progress={interviewCoverage}
          ariaLabel={`${assessment.observedCriteria} of ${assessment.totalCriteria} interview areas had at least one matched term`}
          colorClass="text-teal-700 dark:text-teal-400"
        />

        <IndicatorRing
          title="Supportive Communication Indicators"
          description={`${supportiveSummary} This is not an empathy rating.`}
          value={`${assessment.empathyMessagesObserved}/${doctorMessageCount}`}
          detail="doctor messages"
          progress={supportiveMessageCoverage}
          ariaLabel={`${assessment.empathyMessagesObserved} of ${doctorMessageCount} doctor messages contained configured supportive-language markers`}
          colorClass="text-indigo-700 dark:text-indigo-400"
        />

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <CheckCircle className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            Six-criterion history-taking analysis
          </h3>
          <p className="mb-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            A matched word is not proof that the topic was assessed adequately.
          </p>
          <ul className="space-y-2.5">
            {assessment.criteria.map((criterion) => (
              <li key={criterion.id} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                {criterion.observed ? (
                  <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block">{criterion.label}</span>
                  {criterion.matchedTerms.length > 0 && (
                    <span className="mt-0.5 block text-[10px] text-slate-600 dark:text-slate-400">
                      Matched: {criterion.matchedTerms.join(", ")}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                  {criterion.observed ? "Observed" : "Not observed"}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-slate-200 pt-4 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300">
            Rubric: <span className="font-semibold">{assessment.rubric}</span> · Messages:{" "}
            <span className="font-semibold">{messages.length}</span>
          </div>
        </section>
      </div>

      <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        These keyword-based educational indicators do not assess diagnostic
        correctness, clinical accuracy, patient outcomes, or actual empathy. A
        matched term does not show that a topic was explored adequately.
      </p>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <CheckCircle className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            Observed strengths
          </h3>
          <ul className="space-y-3.5">
            {assessment.strengths.length > 0 ? (
              assessment.strengths.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  <span className="mt-0.5 text-teal-800 dark:text-teal-300" aria-hidden="true">✓</span>
                  <span>{point}</span>
                </li>
              ))
            ) : (
              <li className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                No checklist terms were observed in the recorded doctor messages.
              </li>
            )}
            {assessment.empathyTerms.length > 0 && (
              <li className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <span className="mt-0.5 text-teal-800 dark:text-teal-300" aria-hidden="true">✓</span>
                <span>
                  Supportive-language markers matched: {assessment.empathyTerms.join(", ")}.
                </span>
              </li>
            )}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
            <AlertCircle className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            Areas to practice
          </h3>
          <ul className="space-y-3.5">
            {assessment.areasToPractice.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
            {assessment.empathyTerms.length === 0 && (
              <li className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>
                  Consider language that acknowledges the patient&apos;s concerns; this rubric only detects a limited phrase list.
                </span>
              </li>
            )}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
          <FileText className="h-5 w-5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
          Consultation transcript
        </h3>
        <div className="max-h-[min(60vh,520px)] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950/50 sm:p-4">
          {messages.length > 0 ? messages.map((message) => (
            <article key={message.id} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className={`text-[10px] font-bold uppercase tracking-wide ${
                  message.sender === "doctor" ? "text-teal-800 dark:text-teal-300" : "text-indigo-800 dark:text-indigo-300"
                }`}>
                  {message.sender === "doctor"
                    ? "Doctor"
                    : `${message.isMock ? "Mock patient" : "Patient"} · ${patient.name}`}
                </span>
                <time className="text-[10px] text-slate-600 dark:text-slate-400" dateTime={new Date(message.timestamp).toISOString()}>
                  {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </time>
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 [overflow-wrap:anywhere] dark:text-slate-200">
                {message.text}
              </p>
            </article>
          )) : (
            <p className="py-6 text-center text-sm text-slate-600 dark:text-slate-400">
              No messages in this consultation.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
