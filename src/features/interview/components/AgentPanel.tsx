import { useState } from "react";
import { Bot } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { InfoHint } from "../../../components/ui/InfoHint";
import { Input } from "../../../components/ui/Input";
import { Spinner } from "../../../components/ui/Spinner";
import type { AgentRun } from "../../../services/interviewService";

type Props = {
  run: AgentRun | null;
  error: string | null;
  onStart: (url: string, token: string) => void;
};

/** The place to name the leaver's own agent, so the interview can put its questions to it. */
export function AgentPanel({ run, error, onStart }: Props) {
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const running = run?.running === true;

  return (
    <section className="space-y-3 rounded-2xl border border-app-border bg-app-surface p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-app-text">
        <Bot className="h-4 w-4 text-app-brand-text" aria-hidden />
        Ask my agent
        <InfoHint
          label="What this does"
          text="The interview puts its questions to your own AI agent over MCP. What it answers is only proposed; it counts once you confirm it."
        />
      </h2>
      <Input
        aria-label="Agent address"
        placeholder="https://… /mcp"
        value={url}
        disabled={running}
        onChange={(e) => setUrl(e.target.value)}
      />
      <Input
        aria-label="Agent token"
        type="password"
        placeholder="Token (optional)"
        value={token}
        disabled={running}
        onChange={(e) => setToken(e.target.value)}
      />
      {running ? (
        <p role="status" className="flex items-center gap-2 text-sm text-app-text-muted">
          <Spinner size="sm" />
          Your agent is answering
        </p>
      ) : (
        <Button
          fullWidth
          disabled={url.trim() === ""}
          onClick={() => onStart(url.trim(), token.trim())}
        >
          Ask my agent
        </Button>
      )}
      {(error ?? run?.failure) && (
        <p role="alert" className="text-sm text-app-danger-text">
          {error ?? run?.failure}
        </p>
      )}
    </section>
  );
}
