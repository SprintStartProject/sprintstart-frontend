import keycloak from "../config/keycloak";
import { ApiError, apiClient } from "./apiClient";
import { ensureFreshToken, readBuddyStream } from "./buddy/readBuddyStream";
import { parseSSEStream } from "./sse";

export interface InterviewMessage {
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
}

/**
 * An answer of the interview; `probeRef` is the `path:line` the question was about, if it was about one.
 * What the leaver's agent said is `PROPOSED` until the leaver confirms it.
 */
export interface InterviewAnswer {
  id: string;
  probeRef: string | null;
  question: string;
  answer: string;
  confidence: "sure" | "think-so" | "guess";
  link: string | null;
  recordedAt: string;
  origin: "LEAVER" | "AGENT";
  status: "CONFIRMED" | "PROPOSED" | "REJECTED";
}

/** Whether the interview is putting questions to the leaver's agent, and why the last run stopped early. */
export interface AgentRun {
  running: boolean;
  failure: string | null;
}

export interface AgentConnection {
  url: string;
  token?: string;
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

  /** Lets the interview put its questions to the leaver's own agent, named by its MCP address. */
  startAgentRun(id: string, connection: AgentConnection): Promise<AgentRun> {
    return apiClient.fetch<AgentRun>(`${sessionPath(id)}/agent-run`, {
      method: "POST",
      body: JSON.stringify(connection),
    });
  },

  getAgentRun(id: string): Promise<AgentRun> {
    return apiClient.fetch<AgentRun>(`${sessionPath(id)}/agent-run`);
  },

  /**
   * Follows the run of the leaver's agent: hands over its state when called and after every turn, and resolves
   * when the server ends the stream. Each state only says that something changed; read the session for the words.
   *
   * @throws ApiError when the server refuses, and whatever the connection throws when it drops.
   */
  async followAgentRun(
    id: string,
    onState: (run: AgentRun) => void,
    signal?: AbortSignal,
  ): Promise<void> {
    if (!(await ensureFreshToken())) throw new ApiError(401, "Sign in again to follow the run.");
    const res = await fetch(`${sessionPath(id)}/agent-run/events`, {
      headers: {
        Accept: "text/event-stream",
        ...(keycloak.token ? { Authorization: `Bearer ${keycloak.token}` } : {}),
      },
      signal,
    });
    if (!res.ok || !res.body) throw new ApiError(res.status, "The run could not be followed.");
    for await (const state of parseSSEStream<AgentRun>(res.body)) onState(state);
  },

  /** Confirms an answer the agent gave, as it stands or reworded. */
  confirmAnswer(answerId: string, reworded?: string): Promise<InterviewAnswer> {
    return apiClient.fetch<InterviewAnswer>(
      `${BASE}/answers/${encodeURIComponent(answerId)}/confirm`,
      {
        method: "POST",
        body: JSON.stringify(reworded ? { answer: reworded } : {}),
      },
    );
  },

  rejectAnswer(answerId: string): Promise<InterviewAnswer> {
    return apiClient.fetch<InterviewAnswer>(
      `${BASE}/answers/${encodeURIComponent(answerId)}/reject`,
      {
        method: "POST",
      },
    );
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
