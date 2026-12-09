import type { InterviewAnswer, InterviewSession } from "../services/interviewService";

/** One scripted reply of the demo interviewer, with what it "does" before writing. */
interface Turn {
  tools: string[];
  text: string;
  /** An answer this turn saves, as record_answer would. */
  saves?: Omit<InterviewAnswer, "id">;
}

const OPENING: Turn = {
  tools: ["departure_risk", "knowledge_probes", "check_records"],
  text:
    "Hi Hiro. I will ask about things only you know, one at a time. First: in ExportJob.java, line 88, maxBatch is 640. The records do not say why. Why 640, and what happens above it?",
};

const SCRIPT: Turn[] = [
  {
    tools: [],
    text:
      "So the Nordbank file import times out above 640 rows, and a larger batch needs the bank to raise its limit. Is that right?",
  },
  {
    tools: ["record_answer", "interview_progress"],
    saves: {
      probeRef: "ExportJob.java:88",
      question: "Why is maxBatch 640?",
      answer: "Nordbank's import times out above 640 rows; raising it needs the bank to lift its limit.",
      confidence: "CONFIRMED",
    },
    text:
      "Saved. Next: the nightly reconciliation job is skipped on the last banking day of the month, and nothing in the code says why. What happens then?",
  },
  {
    tools: [],
    text:
      "You run it by hand after Finance closes the books, around noon. Did I get that right?",
  },
  {
    tools: ["record_answer", "interview_progress"],
    saves: {
      probeRef: "ReconciliationJob.kt:41",
      question: "Why is month-end reconciliation skipped?",
      answer: "Finance closes the books around noon; Hiro runs the job by hand afterwards.",
      confidence: "CONFIRMED",
    },
    text:
      "Saved. Last topic: is there somebody outside the team you call when a payout is wrong, and when?",
  },
  {
    tools: [],
    text:
      "A. Becker at Nordbank, for mismatches over a day old. I will note that as a contact. That covers what I have open. Thank you, Hiro; your successors will find these answers under your name.",
    saves: {
      probeRef: "contact",
      question: "Who is called when a payout is wrong?",
      answer: "A. Becker at Nordbank, for mismatches older than a day.",
      confidence: "STATED",
    },
  },
];

let session: InterviewSession | null = null;
let userTurns = 0;

function snapshot(s: InterviewSession): InterviewSession {
  return { ...s, messages: [...s.messages], answers: [...s.answers] };
}

function progressOf(s: InterviewSession) {
  return { asked: s.messages.filter((m) => m.role === "ASSISTANT").length, answered: s.answers.length, open: Math.max(5 - s.answers.length, 0) };
}

/** Starts (or resumes) the one demo session; its opening message is already in it. */
export function demoStart(): InterviewSession {
  if (!session) {
    session = {
      id: "demo-session",
      status: "OPEN",
      messages: [{ id: "m0", role: "ASSISTANT", content: OPENING.text }],
      answers: [],
      progress: { asked: 1, answered: 0, open: 5 },
    };
  }
  return snapshot(session);
}

export const demoSession = (): InterviewSession => snapshot(session ?? demoStart());

export function demoEnd(): InterviewSession {
  const s = session ?? demoStart();
  session = { ...s, status: "ENDED", progress: progressOf(s) };
  return snapshot(session);
}

/** Records the user's message and returns the scripted reply for it. */
export function demoReply(content: string): Turn {
  const s = session ?? demoStart();
  const turn = SCRIPT[Math.min(userTurns, SCRIPT.length - 1)] as Turn;
  userTurns += 1;
  const answers = turn.saves
    ? [...s.answers, { ...turn.saves, id: `a${s.answers.length}` }]
    : s.answers;
  const messages = [
    ...s.messages,
    { id: `u${userTurns}`, role: "USER" as const, content },
    { id: `m${userTurns}`, role: "ASSISTANT" as const, content: turn.text },
  ];
  session = { ...s, messages, answers };
  session = { ...session, progress: progressOf(session) };
  return turn;
}
