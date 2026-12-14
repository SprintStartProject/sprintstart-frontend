import type { InterviewSession, MyInterview } from "../../../../src/services/interviewService";

export function session(patch: Partial<InterviewSession> = {}): InterviewSession {
  return {
    id: "s1",
    status: "OPEN",
    startedAt: "2026-12-14T09:00:00Z",
    endedAt: null,
    messages: [{ role: "ASSISTANT", content: "Hello", createdAt: "2026-12-14T09:00:00Z" }],
    answers: [],
    progress: { probes: 0, answered: 0, open: 0 },
    ...patch,
  };
}

export function mine(patch: Partial<MyInterview> = {}): MyInterview {
  return {
    departureId: "d1",
    projectId: "p1",
    lastDay: "2026-12-31",
    step: "MARKED",
    session: null,
    ...patch,
  };
}
