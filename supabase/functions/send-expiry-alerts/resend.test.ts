import { describe, expect, it } from "vitest";
import { ResendMailer, type FetchLike } from "./resend.ts";

const msg = { from: "a@x.com", to: ["b@x.com"], subject: "S", html: "<p>h</p>", text: "h" };

describe("ResendMailer", () => {
  it("posts to Resend with bearer auth and JSON body", async () => {
    const calls: Parameters<FetchLike>[] = [];
    const f: FetchLike = async (...args) => {
      calls.push(args);
      return { ok: true, status: 200, text: async () => "{}" };
    };
    await new ResendMailer("re_key", f).send(msg);
    const [url, init] = calls[0]!;
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer re_key");
    expect(JSON.parse(init.body)).toEqual(msg);
  });

  it("throws on non-2xx", async () => {
    const f: FetchLike = async () => ({ ok: false, status: 422, text: async () => "bad" });
    await expect(new ResendMailer("k", f).send(msg)).rejects.toThrow(/422/);
  });
});
