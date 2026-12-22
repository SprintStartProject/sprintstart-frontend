import keycloak from "../config/keycloak";
import { demoRoute } from "./demoApi";
import { demoReply } from "./demoInterview";

type Stubbed = {
  init: () => Promise<boolean>;
  updateToken: () => Promise<boolean>;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  authenticated: boolean;
  token: string;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function isApiCall(url: string): boolean {
  return url.startsWith("/api/") || url.startsWith("/v1/");
}

const MESSAGES = /^\/api\/v1\/me\/interview\/sessions\/[^/]+\/messages$/;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The scripted interviewer's reply as a server-sent-event stream, word by word. */
function interviewStream(body: string | null): Response {
  const { content } = JSON.parse(body ?? "{}") as { content?: string };
  const turn = demoReply(content ?? "");
  const encoder = new TextEncoder();
  const line = (event: object) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const name of turn.tools) {
        controller.enqueue(line({ type: "tool_use", name }));
        await pause(500);
      }
      for (const word of turn.text.split(" ")) {
        controller.enqueue(line({ type: "token", content: `${word} ` }));
        await pause(35);
      }
      controller.enqueue(line({ type: "done" }));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream" } });
}

function requestPath(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  return input instanceof URL ? input.pathname : input.url;
}

/** The demo's answer to one `/api` call. */
function answer(url: string, init?: RequestInit): Response {
  const method = (init?.method ?? "GET").toUpperCase();
  // The demo's clients send JSON strings only.
  const body = typeof init?.body === "string" ? init.body : null;
  if (method === "POST" && MESSAGES.test(url)) return interviewStream(body);
  const found = demoRoute(method, url, body);
  if (found !== undefined) return jsonResponse(found);
  console.warn(`[demo] no test data for ${method} ${url}`);
  return jsonResponse({ message: "No demo data" }, 404);
}

/** Replaces sign-in with a fixed project manager and answers `/api` calls from local test data. */
export function installDemo(): void {
  Object.assign(keycloak as unknown as Stubbed, {
    init: () => Promise.resolve(true),
    updateToken: () => Promise.resolve(true),
    login: () => Promise.resolve(),
    logout: () => Promise.resolve(),
    authenticated: true,
    token: "demo-token",
  });

  const realFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = requestPath(input);
    return isApiCall(url) ? Promise.resolve(answer(url, init)) : realFetch(input, init);
  };
}
