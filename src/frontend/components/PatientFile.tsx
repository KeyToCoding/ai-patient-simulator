"use client";

import React, { useState, useEffect } from "react";
import { Heart, Activity, AlertCircle, FileText, User, HelpCircle, ShieldCheck } from "lucide-react";

interface PatientFileProps {
  name: string;
  age: number;
  gender: string;
  complaint: string;
  history: string;
  medications?: string;
  allergies?: string;
  region?: string;
  stgGuideline?: string;
  differentials?: string[];
}

export default function PatientFile({
  name = "Jane Cohen",
  age = 65,
  gender = "Female",
  complaint = "Visible Hematuria",
  history = "Noticed bright red urine this morning. No dysuria, no fever, no flank pain. Patient is anxious but polite.",
  medications = "Lisinopril 10mg daily",
  allergies = "Penicillin (Mild rash)",
  region = "General",
  stgGuideline = "First line: Urine microscopy, USG KUB. Rule out malignancy in elderly patients. Referral to Urology for cystoscopy.",
  differentials = [
    "Urinary Tract Infection (UTI / पेशाब की नली में इन्फेक्शन)",
    "Nephrolithiasis (Kidney stones / गुर्दे की पथरी)",
    "Urothelial Carcinoma (Bladder cancer / मूत्राशय का कैंसर)",
    "Glomerulonephritis (Kidney filter की सूजन)"
  ]
}: PatientFileProps) {
  // Live vitals states for premium aesthetic
  const [pulse, setPulse] = useState(74);
  const [systolic, setSystolic] = useState(132);
  const [diastolic, setDiastolic] = useState(84);
  const [respRate, setRespRate] = useState(16);
  const [temp, setTemp] = useState(98.4);
  
  // Historical trends for dynamic graphing
  const [pulseHistory, setPulseHistory] = useState<number[]>([74, 76, 75, 73, 75, 76, 74, 73, 75, 74, 75, 74]);
  const [bpHistory, setBpHistory] = useState<number[]>([130, 132, 131, 128, 132, 133, 131, 130, 133, 132, 131, 132]);

  // Fluctuating vitals effect to look "live"
  useEffect(() => {
    const interval = setInterval(() => {
      // Calculate next pulse
      const pulseDiff = (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 2);
      setPulse((prev) => {
        const next = prev + pulseDiff;
        const finalVal = next >= 60 && next <= 95 ? next : 74;
        setPulseHistory((history) => [...history.slice(1), finalVal]);
        return finalVal;
      });
      
      // Calculate next systolic BP
      const bpDiff = (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 2);
      setSystolic((prev) => {
        const next = prev + bpDiff;
        const finalVal = next >= 115 && next <= 140 ? next : 130;
        setBpHistory((history) => [...history.slice(1), finalVal]);
        return finalVal;
      });
      
      setDiastolic((prev) => {
        const diff = (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 2);
        return prev + diff >= 70 && prev + diff <= 90 ? prev + diff : 84;
      });
      
      setRespRate((prev) => {
        const diff = Math.random() > 0.5 ? 1 : -1;
        return prev + diff >= 14 && prev + diff <= 18 ? prev + diff : prev;
      });
      
      setTemp((prev) => {
        const diff = (Math.random() > 0.5 ? 0.1 : -0.1) * (Math.random() > 0.5 ? 1 : 0);
        const next = prev + diff;
        return next >= 97.8 && next <= 99.1 ? next : 98.4;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Helper to map values to SVG height (range: 50-110 for Pulse, 90-160 for Systolic BP)
  const getPulseY = (val: number) => 70 - ((val - 50) / 60) * 55;
  const getBpY = (val: number) => 70 - ((val - 90) / 70) * 55;

  const pulsePoints = pulseHistory.map((val, idx) => {
    const x = (idx * 300) / (pulseHistory.length - 1);
    const y = getPulseY(val);
    return `${x},${y}`;
  });
  const pulseLinePath = `M ${pulsePoints.join(" L ")}`;
  const pulseAreaPath = `M 0,80 L ${pulsePoints.join(" L ")} L 300,80 Z`;

  const bpPoints = bpHistory.map((val, idx) => {
    const x = (idx * 300) / (bpHistory.length - 1);
    const y = getBpY(val);
    return `${x},${y}`;
  });
  const bpLinePath = `M ${bpPoints.join(" L ")}`;
  const bpAreaPath = `M 0,80 L ${bpPoints.join(" L ")} L 300,80 Z`;

  return (
    <section aria-label={`Patient chart for ${name}`} className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {/* Patient Header */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-4 text-white sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-teal-700 text-white sm:h-14 sm:w-14">
            <User className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight sm:text-lg">{name}</h2>
              <span className="rounded-full border border-teal-300/30 bg-teal-500/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-teal-100">
                Active case
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-200">
              {gender === "Male" ? "Male (Purush / पुरुष)" : "Female (Mahila / महिला)"}, Age {age} • {region}
            </p>
          </div>
        </div>
      </div>

      {/* Patient Record Content */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-5">
        {/* Vitals Panel */}
        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <Activity className="mr-1.5 h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              Simulated vitals (शारीरिक जांच)
            </h3>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
              Practice data
            </span>
          </div>
          <p className="mb-2.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Illustrative values that fluctuate for the simulation. These are not measurements.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {/* Heart Rate */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                  Pulse (धड़कन)
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {pulse} <span className="text-xs font-normal text-slate-600 dark:text-slate-400">BPM</span>
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 dark:bg-rose-950/40">
                <Heart className="h-4 w-4 text-rose-600 motion-safe:animate-pulse" aria-hidden="true" />
              </div>
            </div>

            {/* Blood Pressure */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                  B.P. (ब्लड प्रेशर)
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {systolic}/{diastolic} <span className="text-[10px] font-normal text-slate-600 dark:text-slate-400">mmHg</span>
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-950/40">
                <Activity className="h-4 w-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
              </div>
            </div>

            {/* Respiration */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                  Respiration (सांस)
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {respRate} <span className="text-xs font-normal text-slate-600 dark:text-slate-400">/min</span>
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-50 dark:bg-cyan-950/40">
                <Activity className="h-4 w-4 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
              </div>
            </div>

            {/* Temperature */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase text-slate-600 dark:text-slate-300">
                  Temp (तापमान)
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {temp.toFixed(1)} <span className="text-xs font-normal text-slate-600 dark:text-slate-400">°F</span>
                </span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/40">
                <Activity className="h-4 w-4 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              </div>
            </div>
          </div>
          
          {/* Vitals Real-time Trend Graph */}
          <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                Simulated trend (illustrative)
              </span>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[9px] font-bold">
                <span className="flex items-center text-rose-700 dark:text-rose-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1"></span>
                  HR (BPM): {pulse}
                </span>
                <span className="flex items-center text-teal-800 dark:text-teal-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mr-1"></span>
                  SYS BP (mmHg): {systolic}
                </span>
              </div>
            </div>
            <div className="relative h-16 w-full overflow-hidden">
              <svg className="h-full w-full" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="Illustrative trend of simulated pulse and systolic blood pressure">
                <defs>
                  <linearGradient id="pulseGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#f43f5e" />
                    <stop offset="100%" stopColor="#fda4af" />
                  </linearGradient>
                  <linearGradient id="pulseAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#f43f5e" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="bpGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="100%" stopColor="#06b6d4" />
                  </linearGradient>
                  <linearGradient id="bpAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0d9488" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Horizontal reference lines */}
                <line x1="0" y1={getPulseY(100)} x2="300" y2={getPulseY(100)} stroke="#f43f5e" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.3" />
                <line x1="0" y1={getPulseY(80)} x2="300" y2={getPulseY(80)} stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.25" />
                <line x1="0" y1={getPulseY(60)} x2="300" y2={getPulseY(60)} stroke="#0d9488" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.2" />
                
                {/* BP Area & Line */}
                <path d={bpAreaPath} fill="url(#bpAreaGradient)" />
                <path d={bpLinePath} fill="none" stroke="url(#bpGradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                
                {/* Pulse Area & Line */}
                <path d={pulseAreaPath} fill="url(#pulseAreaGradient)" />
                <path d={pulseLinePath} fill="none" stroke="url(#pulseGradient)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                
                {/* End Point Markers */}
                <circle cx="300" cy={getPulseY(pulseHistory[pulseHistory.length - 1])} r="2.5" fill="#f43f5e" />
                <circle cx="300" cy={getBpY(bpHistory[bpHistory.length - 1])} r="2.5" fill="#06b6d4" />
              </svg>
            </div>
            <div className="mt-1 flex justify-between text-[9px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              <span>-40 seconds</span>
              <span>Illustrative only</span>
              <span>Now (अब)</span>
            </div>
          </div>
        </div>

        <hr className="border-slate-100 dark:border-slate-800" />

        {/* Chief Complaint */}
        <div className="space-y-1.5">
          <h3 className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            <AlertCircle className="mr-1.5 h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            Chief Complaint (मुख्य शिकायत)
          </h3>
          <div className="p-3 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-100/50 dark:border-rose-900/20 rounded-xl">
            <p className="text-sm font-semibold leading-relaxed text-rose-900 dark:text-rose-200">
              {complaint}
            </p>
          </div>
        </div>

        {/* History of Present Illness */}
        <div className="space-y-1.5">
          <h3 className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            <FileText className="mr-1.5 h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            Clinical Notes (मरीज का इतिहास)
          </h3>
          <div className="bg-slate-50 dark:bg-slate-800 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-2.5">
            <p className="text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-300">
              {history}
            </p>
            {differentials && differentials.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <span className="mb-1 block font-bold text-slate-900 dark:text-slate-100">
                  Differential Diagnoses (संभावित रोग):
                </span>
                <ul className="list-disc pl-3.5 space-y-0.5 font-medium">
                  {differentials.map((diff, idx) => (
                    <li key={idx}>{diff}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* STG & ICMR Treatment Guideline */}
        {stgGuideline && (
          <div className="space-y-1.5">
            <h3 className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <ShieldCheck className="mr-1.5 h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              STG & ICMR Guidelines (मानक नैदानिक ​​निर्देश)
            </h3>
            <div className="p-3.5 bg-teal-50/50 dark:bg-teal-950/10 border border-teal-100 dark:border-teal-900/30 rounded-xl">
              <p className="text-sm font-medium leading-relaxed text-teal-950 dark:text-teal-200">
                {stgGuideline}
              </p>
            </div>
          </div>
        )}

        {/* Allergies / Meds */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">
              Allergies (एलर्जी)
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
              allergies.toLowerCase().includes("none")
                ? "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                : "bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-450 border-amber-200 dark:border-amber-900/30"
            }`}>
              {allergies}
            </span>
          </div>
          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300">
              Medications (दवाइयां)
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-900/20 dark:text-teal-400 border border-teal-200 dark:border-teal-900/30">
              {medications}
            </span>
          </div>
        </div>

        {/* Bilingual Medical Glossary */}
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
          <h4 className="flex items-center text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
            <HelpCircle className="mr-1.5 h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            Medical Glossary (शब्दावली)
          </h4>
          <div className="grid grid-cols-1 gap-x-3 gap-y-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 sm:grid-cols-2">
            <div>• <span className="font-bold text-slate-700 dark:text-slate-300">Hematuria:</span> Peshab me khoon</div>
            <div>• <span className="font-bold text-slate-700 dark:text-slate-300">Dysuria:</span> Peshab me jalan/dard</div>
            <div>• <span className="font-bold text-slate-700 dark:text-slate-300">Flank Pain:</span> Peeth/Kamar dard</div>
            <div>• <span className="font-bold text-slate-700 dark:text-slate-300">Hypertension:</span> High blood pressure</div>
          </div>
        </div>
      </div>

      {/* Patient Footer */}
      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-center text-[10px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
        EDUCATIONAL SIMULATION · NOT A REAL PATIENT RECORD
      </div>
    </section>
  );
}
