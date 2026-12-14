import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Textarea } from "../../../components/ui/Textarea";

/** The box the leaver answers in: Enter sends, Shift+Enter breaks the line. */
export function Composer({ busy, onSend }: { busy: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");

  const submit = () => {
    const value = text;
    setText("");
    onSend(value);
  };

  return (
    <form
      className="sticky bottom-4 flex items-end gap-2 rounded-2xl border border-app-border bg-app-surface p-3 shadow-lg"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Textarea
        aria-label="Your answer"
        minRows={1}
        maxRows={6}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Write your answer. Enter sends, Shift+Enter starts a new line."
      />
      <Button
        type="submit"
        disabled={busy || !text.trim()}
        icon={<Send className="h-4 w-4" aria-hidden />}
      >
        Send
      </Button>
    </form>
  );
}
