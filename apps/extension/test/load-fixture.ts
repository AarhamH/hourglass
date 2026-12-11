import { readFileSync } from "node:fs";
import { join } from "node:path";

export function loadFixture(name: string, into: HTMLElement = document.body): HTMLElement {
  into.innerHTML = readFileSync(join(__dirname, "fixtures", name), "utf8");
  return into;
}
