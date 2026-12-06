import { describe, expect, it } from "vitest";
import * as E from "@/features/focus/focusEngine";
import type { FocusConfig } from "@/contracts/types";
import { MIN } from "@/lib/time";
const cfg: FocusConfig = { pomodoroMin: 25, shortBreakMin: 5, longBreakMin: 15, cyclesBeforeLong: 4, autoStartBreaks: true, autoStartFocus: false, deepMin: 90, shortMin: 15, longMin: 50, customMin: 30, dailyGoalMin: 120 };
const t0 = 1_700_000_000_000;
describe("focusEngine", () => {
  it("plans durations from config", () => {
    expect(E.plannedFor("pomodoro", "focus", cfg)).toBe(25 * MIN);
    expect(E.plannedFor("pomodoro", "shortBreak", cfg)).toBe(5 * MIN);
    expect(E.plannedFor("deep", "focus", cfg)).toBe(90 * MIN);
  });
  it("completes a focus session and auto-starts a short break", () => {
    let s = E.startSession(E.initialFocusState("pomodoro", cfg), cfg, t0);
    const res = E.tick(s, cfg, t0 + 25 * MIN + 500);
    expect(res.completed).toHaveLength(1);
    expect(res.completed[0].phase).toBe("focus");
    expect(res.completed[0].completed).toBe(true);
    expect(res.events).toContain("focus-complete");
    expect(res.state.phase).toBe("shortBreak");
    expect(res.state.status).toBe("running");
    expect(res.state.cycleIndex).toBe(1);
  });
  it("takes a long break every 4 cycles", () => {
    let s = E.startSession(E.initialFocusState("pomodoro", cfg), cfg, t0);
    s = { ...s, cycleIndex: 3 };
    const res = E.tick(s, cfg, t0 + 25 * MIN + 1);
    expect(res.state.phase).toBe("longBreak");
    expect(res.state.cycleIndex).toBe(4);
  });
  it("holds at done when auto-start is off", () => {
    const off = { ...cfg, autoStartBreaks: false };
    const s = E.startSession(E.initialFocusState("pomodoro", off), off, t0);
    const res = E.tick(s, off, t0 + 25 * MIN + 1);
    expect(res.state.status).toBe("done");
    expect(res.state.remainingMs).toBe(5 * MIN);
  });
  it("pause and resume preserve remaining time", () => {
    let s = E.startSession(E.initialFocusState("deep", cfg), cfg, t0);
    s = E.pause(s, t0 + 10 * MIN);
    expect(s.remainingMs).toBe(80 * MIN);
    s = E.resume(s, t0 + 20 * MIN);
    expect(E.remainingAt(s, t0 + 20 * MIN)).toBe(80 * MIN);
  });
  it("stopwatch accumulates across pauses", () => {
    let s = E.startSession(E.initialFocusState("stopwatch", cfg), cfg, t0);
    s = E.pause(s, t0 + 3 * MIN);
    expect(E.elapsedAt(s, t0 + 99 * MIN)).toBe(3 * MIN);
    s = E.resume(s, t0 + 10 * MIN);
    expect(E.elapsedAt(s, t0 + 12 * MIN)).toBe(5 * MIN);
    const { rec } = E.stopStopwatch(s, cfg, t0 + 12 * MIN);
    expect(rec?.completed).toBe(true);
    expect(rec?.actualMs).toBe(5 * MIN);
  });
  it("cancel records an incomplete partial session", () => {
    const s = E.startSession(E.initialFocusState("short", cfg), cfg, t0);
    const { rec, state } = E.cancel(s, cfg, t0 + 4 * MIN);
    expect(rec?.completed).toBe(false);
    expect(rec?.actualMs).toBe(4 * MIN);
    expect(state.status).toBe("idle");
  });
  it("settles sessions that elapsed while the app was closed", () => {
    const c = { ...cfg, autoStartBreaks: true, autoStartFocus: true };
    const s = E.startSession(E.initialFocusState("pomodoro", c), c, t0);
    const res = E.tick(s, c, t0 + 40 * MIN);
    expect(res.completed.map(r => r.phase)).toEqual(["focus", "shortBreak"]);
  });
});
