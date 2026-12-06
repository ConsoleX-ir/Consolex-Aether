import { describe, expect, it } from "vitest";
import { effectiveGain, nextIndex, fadeTargets, activeLayers, mixSummary } from "@/features/audio/audioLogic";
import type { LayerState, SoundId } from "@/contracts/types";
const layer = (o: Partial<LayerState> = {}): LayerState => ({ volume: .6, active: true, muted: false, ...o });
describe("audioLogic", () => {
  it("computes effective gain including master and mutes", () => {
    expect(effectiveGain(.8, false, layer())).toBeCloseTo(.48);
    expect(effectiveGain(.8, true, layer())).toBe(0);
    expect(effectiveGain(.8, false, layer({ muted: true }))).toBe(0);
    expect(effectiveGain(.8, false, layer({ active: false }))).toBe(0);
    expect(effectiveGain(2, false, layer({ volume: 2 }))).toBe(1);
  });
  it("advances the queue honoring repeat and shuffle", () => {
    expect(nextIndex(5, 2, "off", false, Math.random, 1)).toBe(3);
    expect(nextIndex(5, 4, "off", false, Math.random, 1)).toBeNull();
    expect(nextIndex(5, 4, "all", false, Math.random, 1)).toBe(0);
    expect(nextIndex(5, 0, "off", false, Math.random, -1)).toBeNull();
    expect(nextIndex(5, 0, "all", false, Math.random, -1)).toBe(4);
    expect(nextIndex(5, 2, "one", false)).toBe(2);
    const seeded = nextIndex(5, 2, "off", true, () => .9, 1);
    expect(seeded).not.toBe(2);
  });
  it("produces monotonic fade curves", () => {
    const up = fadeTargets(0, 1, 4);
    expect(up[up.length - 1]).toBe(1);
    expect(up.every((v, i) => i === 0 || v >= up[i - 1])).toBe(true);
  });
  it("summarizes the mix", () => {
    const layers = { rain: layer(), wind: layer({ volume: .2 }), ocean: layer({ active: false }) } as Record<SoundId, LayerState>;
    expect(activeLayers(layers).sort()).toEqual(["rain", "wind"]);
    expect(mixSummary(layers)).toEqual({ active: 2, avg: .4 });
  });
});
