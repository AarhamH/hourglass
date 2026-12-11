import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watch } from "./observe";

const flush = () => Promise.resolve();

describe("watch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = `<div id="t"><hg-root id="h"></hg-root></div>`;
  });
  afterEach(() => vi.useRealTimers());

  it("fires once for a burst", async () => {
    const t = document.getElementById("t") as HTMLElement;
    const cb = vi.fn();
    const stop = watch(t, cb);
    for (let i = 0; i < 10; i++) {
      t.appendChild(document.createElement("div"));
      await flush();
      vi.advanceTimersByTime(20);
    }
    vi.advanceTimersByTime(400);
    expect(cb).toHaveBeenCalledTimes(1);
    stop();
  });

  it("ignores mutations inside hg-root", async () => {
    const t = document.getElementById("t") as HTMLElement;
    const cb = vi.fn();
    const stop = watch(t, cb);
    (document.getElementById("h") as HTMLElement).appendChild(document.createElement("span"));
    await flush();
    vi.advanceTimersByTime(500);
    expect(cb).not.toHaveBeenCalled();
    stop();
  });
});
