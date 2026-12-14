import { ApiError, apiClient } from "./apiClient";
import { readBuddyStream } from "./buddy/readBuddyStream";

export interface InterviewMessage {
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
}

/** What the leaver confirmed; `probeRef` is the `path:line` the question was about, if it was about one. */
export interface InterviewAnswer {
  id: string;
  probeRef: string | null;
  question: string;
  answer: string;
  confidence: "sure" | "think-so" | "guess";
  link: string | null;
  recordedAt: string;
}

/** The lines the agent was handed to ask about, and how many of them are answered. */
export interface InterviewProgress {
  probes: number;
  answered: number;
  open: number;
}

export interface InterviewSession {
  id: string;
  status: "OPEN" | "ENDED";
  startedAt: string;
  endedAt: string | null;
  messages: InterviewMessage[];
  answers: InterviewAnswer[];
  progress: InterviewProgress;
}

/** The signed-in user's own departure, with its latest session once one was started. */
export interface MyInterview {
  departureId: string;
  projectId: string;
  lastDay: string;
  step: "MARKED" | "INTERVIEW_READY" | "KNOWLEDGE_ADDED" | "COMPLETE";
  session: InterviewSession | null;
}

export interface InterviewStreamHandlers {
  onToken: (text: string) => void;
  /** The words shown so far were not the reply and are to be dropped. */
  onReset: () => void;
  onToolUse: (name: string) => void;
  onError: (message: string) => void;
}

const BASE = "/api/v1/me/interview";

function sessionPath(id: string): string {
  return `${BASE}/sessions/${encodeURIComponent(id)}`;
}

/** The leaver's side of the exit interview. */
export const interviewService = {
  /** Their own departure, or null when nobody has marked them as leaving. */
  async getMine(): Promise<MyInterview | null> {
    try {
      return await apiClient.fetch<MyInterview>(BASE);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  /** Starts the interview, or resumes the open session; the greeting is already in it. */
  startSession(): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(`${BASE}/sessions`, { method: "POST" });
  },

  getSession(id: string): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(sessionPath(id));
  },

  /** Ends the session; what was recorded stays. */
  endSession(id: string): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(`${sessionPath(id)}/end`, { method: "POST" });
  },

  /** Sends one message and streams the agent's reply; resolves when the reply is complete. */
  async sendMessage(
    id: string,
    content: string,
    handlers: InterviewStreamHandlers,
    signal?: AbortSignal,
  ): Promise<void> {
    await readBuddyStream(
      `${sessionPath(id)}/messages`,
      { content },
      (chunk) => {
        if (chunk.type === "token" && chunk.content) handlers.onToken(chunk.content);
        if (chunk.type === "reset") handlers.onReset();
        if (chunk.type === "tool_use" && chunk.name) handlers.onToolUse(chunk.name);
        if (chunk.type === "error") {
          handlers.onError(chunk.message ?? "The interview could not continue.");
          return "stop";
        }
        if (chunk.type === "done") return "stop";
      },
      handlers.onError,
      signal,
    );
  },
};
