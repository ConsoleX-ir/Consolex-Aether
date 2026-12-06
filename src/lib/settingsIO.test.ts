import { describe, expect, it } from "vitest";
import { deepMerge, makeExport, parseImport, sanitizeSettings } from "@/lib/settingsIO";
import { DEFAULT_SETTINGS } from "@/state/defaults";
import type { Settings } from "@/contracts/types";
describe("settingsIO", () => {
  it("deep merges objects and replaces arrays/primitives", () => {
    const out = deepMerge({ a: { b: 1, c: 2 }, list: [1] }, { a: { b: 9 }, list: [7, 8] });
    expect(out).toEqual({ a: { b: 9, c: 2 }, list: [7, 8] });
  });
  it("export envelope is versioned and typed", () => {
    const env = makeExport(DEFAULT_SETTINGS);
    expect(env.app).toBe("aether"); expect(env.kind).toBe("settings"); expect(env.version).toBe(1);
  });
  it("rejects malformed imports with specific errors", () => {
    expect(parseImport("{oops").ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: "x", kind: "settings", version: 1, settings: {} })).ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: "aether", kind: "settings", version: 2, settings: {} })).ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: "aether", kind: "settings", version: 1 })).ok).toBe(false);
    expect(parseImport("[]").ok).toBe(false);
  });
  it("accepts a valid envelope and sanitizes values", () => {
    const s = structuredClone(DEFAULT_SETTINGS);
    s.appearance.accent = "#ff0000"; s.focus.pomodoroMin = 45;
    const r = parseImport(JSON.stringify(makeExport(s)));
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.settings.appearance.accent).toBe("#ff0000"); expect(r.settings.focus.pomodoroMin).toBe(45); }
  });
  it("sanitize clamps hostile numbers and restores defaults", () => {
    const hostile = structuredClone(DEFAULT_SETTINGS) as Settings;
    hostile.appearance.glass = 99; hostile.background.overlay = -5; hostile.focus.cyclesBeforeLong = 50;
    hostile.appearance.material = "plasma" as never; hostile.widgets.layouts = [] as never;
    const out = sanitizeSettings(hostile);
    expect(out.appearance.glass).toBe(1); expect(out.background.overlay).toBe(0);
    expect(out.focus.cyclesBeforeLong).toBe(8); expect(out.appearance.material).toBe("frosted");
    expect(out.widgets.layouts.length).toBeGreaterThan(0);
  });
});
