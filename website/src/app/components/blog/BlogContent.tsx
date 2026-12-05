import type { ReactNode } from "react";

type Block =
  | { type: "h2" | "h3" | "p" | "quote"; text: string }
  | { type: "ul"; items: string[] };

/**
 * Parses a small, safe subset of Markdown:
 * "## " / "### " headings, "- " bullet lists, "> " quotes and blank-line paragraphs.
 * Everything renders as React text nodes, so no HTML from the post is ever injected.
 */
function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  const chunks = body.replace(/\r\n/g, "\n").split(/\n{2,}/);

  for (const chunk of chunks) {
    const lines = chunk.split("\n").filter((line) => line.trim().length > 0);
    if (lines.length === 0) continue;

    if (lines.every((line) => /^\s*[-*]\s+/.test(line))) {
      blocks.push({
        type: "ul",
        items: lines.map((line) => line.replace(/^\s*[-*]\s+/, "")),
      });
      continue;
    }

    const first = lines[0];
    if (lines.length === 1 && first.startsWith("### ")) {
      blocks.push({ type: "h3", text: first.slice(4) });
    } else if (lines.length === 1 && first.startsWith("## ")) {
      blocks.push({ type: "h2", text: first.slice(3) });
    } else if (lines.every((line) => line.startsWith(">"))) {
      blocks.push({
        type: "quote",
        text: lines.map((line) => line.replace(/^>\s?/, "")).join(" "),
      });
    } else {
      blocks.push({ type: "p", text: lines.join(" ") });
    }
  }

  return blocks;
}

/** Renders **bold** spans inside a line of text. */
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={index} className="text-white font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

export function BlogContent({ body }: { body: string }) {
  const blocks = parseBlocks(body);

  if (blocks.length === 0) {
    return <p className="text-gray-500 italic">This article has no content yet.</p>;
  }

  return (
    <div className="space-y-6 text-lg leading-relaxed text-gray-300">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2 key={index} className="text-3xl text-white pt-4">
                {renderInline(block.text)}
              </h2>
            );
          case "h3":
            return (
              <h3 key={index} className="text-2xl text-white pt-2">
                {renderInline(block.text)}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="border-l-4 border-purple-500/60 pl-6 italic text-gray-200"
              >
                {renderInline(block.text)}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={index} className="list-disc pl-6 space-y-2">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          default:
            return <p key={index}>{renderInline(block.text)}</p>;
        }
      })}
    </div>
  );
}
