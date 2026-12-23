import { REFUND_CONSENT_TEXT } from "@mono/commerce";

/** `**bold**` runs inside a line. */
function Inline({ text }: { text: string }) {
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => (i % 2 === 1 ? <strong key={`${i}-${part}`}>{part}</strong> : part));
}

type Block = { kind: "p"; text: string } | { kind: "ol"; items: string[] };

/** Blank lines separate blocks; a block whose lines all start "1. ", "2. " … is a numbered list. */
function blocks(markdown: string): Block[] {
  return markdown.split(/\n{2,}/).flatMap((chunk): Block[] => {
    const lines = chunk.split("\n");
    const first = lines.findIndex((l) => /^\d+\.\s/.test(l));
    if (first === -1) return [{ kind: "p", text: chunk }];
    const lead = lines.slice(0, first).join(" ");
    const items = lines.slice(first).map((l) => l.replace(/^\d+\.\s/, ""));
    return [...(lead ? [{ kind: "p" as const, text: lead }] : []), { kind: "ol", items }];
  });
}

/** The versioned refund-consent text from `@mono/commerce`, rendered from its markdown. */
export function ConsentText() {
  return (
    <div data-testid="consent-text" className="min-w-0 space-y-3 text-sm break-words">
      {blocks(REFUND_CONSENT_TEXT).map((b) =>
        b.kind === "p" ? (
          <p key={b.text}>
            <Inline text={b.text} />
          </p>
        ) : (
          <ol key={b.items[0]} className="list-decimal space-y-1 pl-5">
            {b.items.map((item) => (
              <li key={item}>
                <Inline text={item} />
              </li>
            ))}
          </ol>
        )
      )}
    </div>
  );
}
