import { describe, expect, it } from "vitest";
import * as ops from "@/features/tasks/taskOps";
import { todayKey, addDaysKey } from "@/lib/time";
const now = Date.now();
describe("taskOps", () => {
  it("creates tasks with sanitized fields and incrementing order", () => {
    const a = ops.createTask({ title: "  First  ", tags: [" x ", "", "y "] }, [], now);
    const b = ops.createTask({ title: "Second" }, [a], now);
    expect(a.title).toBe("First");
    expect(a.tags).toEqual(["x", "y"]);
    expect(b.order).toBe(a.order + 1);
  });
  it("toggles completion with timestamps", () => {
    const a = ops.createTask({ title: "t" }, [], now);
    const done = ops.toggleTask([a], a.id, now + 1);
    expect(done[0].completed).toBe(true);
    expect(done[0].completedAt).toBe(now + 1);
    const undone = ops.toggleTask(done, a.id, now + 2);
    expect(undone[0].completedAt).toBeNull();
  });
  it("reorders tasks and resequences order fields", () => {
    const list = ["a", "b", "c"].map((title, i) => ({ ...ops.createTask({ title }, [], now), order: i }));
    const moved = ops.moveTask(list, 0, 2);
    expect(moved.map(t => t.title)).toEqual(["b", "c", "a"]);
    expect(moved.every((t, i) => t.order === i)).toBe(true);
    expect(ops.moveTask(list, -1, 5)).toEqual(list);
  });
  it("filters by view, search and priority", () => {
    const today = todayKey();
    const t1 = ops.createTask({ title: "Pay rent", priority: "high", dueDate: today }, [], now);
    const t2 = ops.createTask({ title: "Plan trip", dueDate: addDaysKey(today, 5) }, [t1], now);
    const t3 = ops.createTask({ title: "Old chore", dueDate: addDaysKey(today, -3), tags: ["home"] }, [t2], now);
    expect(ops.filterTasks([t1, t2, t3], { view: "today" }).map(t => t.title).sort()).toEqual(["Old chore", "Pay rent"]);
    expect(ops.filterTasks([t1, t2, t3], { view: "upcoming" }).map(t => t.title)).toEqual(["Plan trip"]);
    expect(ops.filterTasks([t1, t2, t3], { view: "all", search: "rent" }).map(t => t.title)).toEqual(["Pay rent"]);
    expect(ops.filterTasks([t1, t2, t3], { view: "today", tag: "home" }).map(t => t.title)).toEqual(["Old chore"]);
  });
  it("computes honest stats", () => {
    const today = todayKey();
    let list = [ops.createTask({ title: "a", dueDate: addDaysKey(today, -2) }, [], now)];
    list = [...list, ops.createTask({ title: "b" }, list, now)];
    list = ops.toggleTask(list, list[1].id, now);
    const s = ops.taskStats(list, today);
    expect(s.total).toBe(2); expect(s.completed).toBe(1); expect(s.overdue).toBe(1); expect(s.ratio).toBe(.5);
  });
});
