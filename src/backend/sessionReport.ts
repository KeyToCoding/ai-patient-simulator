import type { Message } from "@/frontend/types";
import type { Patient } from "@/db/patients";
import type { EducationalAssessment } from "./assessment";

export interface SessionReportInput {
  patient: Patient;
  messages: Message[];
  assessment: EducationalAssessment;
  sessionStartedAt: number;
  durationSeconds: number;
  exportedAt?: Date;
}

export interface SessionReport {
  schemaVersion: 1;
  exportedAt: string;
  session: {
    startedAt: string;
    durationSeconds: number;
  };
  patient: Pick<Patient, "id" | "name" | "age" | "gender" | "region" | "complaint"> & {
    dataType: "fictional training case";
  };
  consultation: {
    messageCount: number;
    messages: Array<{
      sender: Message["sender"];
      text: string;
      timestamp: string;
      responseMode?: "mock" | "live";
    }>;
  };
  assessment: EducationalAssessment;
}

export function createSessionReport(input: SessionReportInput): SessionReport {
  return {
    schemaVersion: 1,
    exportedAt: (input.exportedAt ?? new Date()).toISOString(),
    session: {
      startedAt: new Date(input.sessionStartedAt).toISOString(),
      durationSeconds: Math.max(0, Math.floor(input.durationSeconds)),
    },
    patient: {
      id: input.patient.id,
      name: input.patient.name,
      age: input.patient.age,
      gender: input.patient.gender,
      region: input.patient.region,
      complaint: input.patient.complaint,
      dataType: "fictional training case",
    },
    consultation: {
      messageCount: input.messages.length,
      messages: input.messages.map((message) => ({
        sender: message.sender,
        text: message.text,
        timestamp: new Date(message.timestamp).toISOString(),
        ...(message.sender === "patient" && message.isMock !== undefined
          ? { responseMode: message.isMock ? "mock" : "live" }
          : {}),
      })),
    },
    assessment: input.assessment,
  };
}

export function createSessionReportFilename(
  patientId: string,
  exportedAt: Date,
): string {
  const timestamp = exportedAt.toISOString().replace(/[:.]/g, "-");
  return `clinical-simulation-${patientId}-${timestamp}.json`;
}
