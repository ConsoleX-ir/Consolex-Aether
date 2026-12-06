import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { renderMarkdown } from "@/lib/markdown";
const html = (md: string) => renderToStaticMarkup(<div>{renderMarkdown(md)}</div>);
describe("markdown", () => {
  it("renders headings, bold, code, lists, quotes", () => {
    expect(html("# Title")).toContain("<h1>Title</h1>");
    expect(html("**bold**")).toContain("<strong>bold</strong>");
    expect(html("`code`")).toContain("<code>code</code>");
    expect(html("- one\n- two")).toContain("<li>one</li>");
    expect(html("> wise")).toContain("<blockquote>wise</blockquote>");
  });
  it("never injects raw HTML", () => {
    const out = html("<script>alert(1)</script>");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
  });
  it("only allows http(s) links", () => {
    const safe = html("[ok](https://example.com)");
    expect(safe).toContain('href="https://example.com"');
    expect(html("[bad](javascript:alert(1))")).not.toContain("javascript:");
  });
});
