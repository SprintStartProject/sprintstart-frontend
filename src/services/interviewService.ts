import { apiClient } from "./apiClient";
import { readBuddyStream } from "./buddy/readBuddyStream";

export interface InterviewMessage {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
}

export interface InterviewAnswer {
  id: string;
  /** File and line the question was about, e.g. `ExportJob.java:88`. */
  probeRef: string;
  question: string;
  answer: string;
  confidence: "CONFIRMED" | "STATED";
}

export interface InterviewProgress {
  asked: number;
  answered: number;
  open: number;
}

export interface InterviewSession {
  id: string;
  status: "OPEN" | "ENDED";
  messages: InterviewMessage[];
  answers: InterviewAnswer[];
  progress: InterviewProgress;
}

/** The signed-in user's own departure, with its session once one was started. */
export interface MyInterview {
  departureId: string;
  lastDay: string;
  session: InterviewSession | null;
}

export interface InterviewStreamHandlers {
  onToken: (text: string) => void;
  onToolUse: (name: string) => void;
  onError: (message: string) => void;
}

const BASE = "/api/v1/me/interview";

/** The leaver's side of the exit interview (ADR-023). */
export const interviewService = {
  /** Their open departure, or null when nobody has marked them as leaving. */
  async getMine(): Promise<MyInterview | null> {
    try {
      return await apiClient.fetch<MyInterview>(BASE);
    } catch (error) {
      if (error instanceof Error && "status" in error && error.status === 404) return null;
      throw error;
    }
  },

  /** Starts the interview, or resumes the open one; the opening message is already in it. */
  startSession(): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(`${BASE}/sessions`, { method: "POST" });
  },

  getSession(id: string): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(`${BASE}/sessions/${encodeURIComponent(id)}`);
  },

  /** Ends the interview; what was recorded stays. */
  endSession(id: string): Promise<InterviewSession> {
    return apiClient.fetch<InterviewSession>(`${BASE}/sessions/${encodeURIComponent(id)}/end`, {
      method: "POST",
    });
  },

  /** Sends one message and streams the agent's reply; resolves when the reply is complete. */
  async sendMessage(
    id: string,
    content: string,
    handlers: InterviewStreamHandlers,
    signal?: AbortSignal,
  ): Promise<void> {
    await readBuddyStream(
      `${BASE}/sessions/${encodeURIComponent(id)}/messages`,
      { content },
      (chunk) => {
        if (chunk.type === "token" && chunk.content) handlers.onToken(chunk.content);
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
