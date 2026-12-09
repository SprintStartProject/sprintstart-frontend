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
    const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
    if (!isApiCall(url)) return realFetch(input, init);
    const method = (init?.method ?? "GET").toUpperCase();
    if (method === "POST" && MESSAGES.test(url)) {
      return Promise.resolve(interviewStream(typeof init?.body === "string" ? init.body : null));
    }
    const found = demoRoute(method, url, init?.body ? String(init.body) : null);
    if (found === undefined) {
      console.warn(`[demo] no test data for ${method} ${url}`);
      return Promise.resolve(jsonResponse({ message: "No demo data" }, 404));
    }
    return Promise.resolve(jsonResponse(found));
  };
}
