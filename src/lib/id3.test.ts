import { describe, expect, it } from "vitest";
import { parseId3 } from "@/lib/id3";
function frame(id: string, text: string): Uint8Array {
  const body = new TextEncoder().encode("\u0003" + text);
  const size = body.length;
  const out = new Uint8Array(10 + size);
  out.set([id.charCodeAt(0), id.charCodeAt(1), id.charCodeAt(2), id.charCodeAt(3), (size >> 24) & 255, (size >> 16) & 255, (size >> 8) & 255, size & 255, 0, 0], 0);
  out.set(body, 10);
  return out;
}
function v2Tag(frames: Uint8Array[]): ArrayBuffer {
  const total = frames.reduce((a, f) => a + f.length, 0);
  const out = new Uint8Array(10 + total);
  out[0] = 0x49; out[1] = 0x44; out[2] = 0x33; out[3] = 3;
  out[6] = (total >> 21) & 127; out[7] = (total >> 14) & 127; out[8] = (total >> 7) & 127; out[9] = total & 127;
  let p = 10; for (const f of frames) { out.set(f, p); p += f.length; }
  return out.buffer as ArrayBuffer;
}
describe("parseId3", () => {
  it("reads ID3v2 text frames", () => {
    const meta = parseId3(v2Tag([frame("TIT2", "Nightfall"), frame("TPE1", "Aether"), frame("TALB", "Ambient")]))!;
    expect(meta.title).toBe("Nightfall"); expect(meta.artist).toBe("Aether"); expect(meta.album).toBe("Ambient");
  });
  it("falls back to ID3v1", () => {
    const buf = new Uint8Array(200); buf.fill(1);
    buf.set([0x54, 0x41, 0x47], 72);
    new TextEncoder().encodeInto("Old Song".padEnd(30, "\0"), buf.subarray(75, 105));
    const meta = parseId3(buf.buffer as ArrayBuffer)!;
    expect(meta.title).toBe("Old Song");
  });
  it("returns null for garbage", () => {
    expect(parseId3(new Uint8Array([1, 2, 3]).buffer as ArrayBuffer)).toBeNull();
  });
});
