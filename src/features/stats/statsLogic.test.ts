import { describe, expect, it } from "vitest";
import { aggregate, bestHour } from "@/features/stats/statsLogic";
import type { SessionRecord } from "@/contracts/types";
import { MIN, dayKey, addDaysKey, lastNDays } from "@/lib/time";
const mk = (hoursAgo: number, mins: number, completed = true): SessionRecord => {
  const ended = Date.now() - hoursAgo * 3600_000;
  return { id: "s", mode: "pomodoro", phase: "focus", plannedMs: mins * MIN, actualMs: mins * MIN, startedAt: ended - mins * MIN, endedAt: ended, completed, taskId: null };
};
describe("statsLogic", () => {
  it("aggregates totals, days and hours", () => {
    const s = aggregate([mk(1, 25), mk(26, 50), mk(40, 10)], [], Date.now());
    expect(Math.round(s.totalMin)).toBe(85);
    expect(s.completedSessions).toBe(3);
    expect(bestHour(s.byHour)).toBeGreaterThanOrEqual(0);
  });
  it("counts streaks of consecutive active days", () => {
    const now = Date.now();
    const today = dayKey(now);
    const sessions = [mk(1, 25), mk(26, 25), mk(50, 25)];
    const s = aggregate(sessions, [], now);
    expect(s.streak).toBeGreaterThanOrEqual(2);
    expect(lastNDays(3, now)[0]).toBe(addDaysKey(today, -2));
  });
  it("ignores break phases in focus totals", () => {
    const breakRec: SessionRecord = { ...mk(1, 99), phase: "shortBreak" };
    const s = aggregate([mk(1, 25), breakRec], [], Date.now());
    expect(Math.round(s.totalMin)).toBe(25);
  });
});
