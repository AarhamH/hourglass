import { describe, expect, it } from "vitest";
import { extract } from "./extract";

describe("extract", () => {
  it("reads text with capture group", () => {
    document.body.innerHTML = `<div id="a"><b>ID: 42</b></div>`;
    const el = document.getElementById("a") as HTMLElement;
    expect(extract(el, { selector: "b", pattern: "ID: (\\d+)" })).toBe("42");
  });
  it("reads attributes", () => {
    document.body.innerHTML = `<div id="a"><a href="/x?id=7">l</a></div>`;
    const el = document.getElementById("a") as HTMLElement;
    expect(extract(el, { selector: "a", attribute: "href", pattern: "id=(\\d+)" })).toBe("7");
  });
  it("matches el itself and returns null on miss", () => {
    document.body.innerHTML = `<a id="a" href="/x?id=9">l</a>`;
    const el = document.getElementById("a") as HTMLElement;
    expect(extract(el, { selector: "a", attribute: "href", pattern: "id=(\\d+)" })).toBe("9");
    expect(extract(el, { selector: "a", attribute: "href", pattern: "zzz(\\d+)" })).toBeNull();
    expect(extract(el, { selector: "p", pattern: "(.)" })).toBeNull();
  });
});
