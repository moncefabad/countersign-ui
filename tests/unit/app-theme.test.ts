import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const css = readFileSync("registry/countersign/styles/countersign.css", "utf8"), theme = readFileSync("registry/countersign/styles/countersign-theme.css", "utf8");
const DEFAULT = ":root { --background: oklch(1 0 0); --foreground: oklch(0.145 0 0); --card: oklch(1 0 0); --popover: oklch(1 0 0); --primary: oklch(0.205 0 0); --primary-foreground: oklch(0.985 0 0); --muted-foreground: oklch(0.556 0 0); --border: oklch(0.922 0 0); }\n.dark { --background: oklch(0.145 0 0); --foreground: oklch(0.985 0 0); --card: oklch(0.205 0 0); --popover: oklch(0.205 0 0); --primary: oklch(0.922 0 0); --primary-foreground: oklch(0.205 0 0); --muted-foreground: oklch(0.708 0 0); --border: oklch(1 0 0 / 10%); }\n";

function check(text: string) {
  const file = path.join(mkdtempSync(path.join(tmpdir(), "cs-")), "globals.css");
  writeFileSync(file, text);
  let out = "", code = 0;
  try { out = execFileSync("node", ["registry/countersign/scripts/countersign-contrast.mjs", file], { encoding: "utf8" }); } catch (e) { out = (e as { stdout: string }).stdout; code = (e as { status: number }).status; }
  expect(readFileSync(file, "utf8")).toBe(text); // it only reads
  return { out, code };
}

describe("theme mode", () => {
  it("keeps every status colour, and every colour a component uses comes from the app or from Countersign", () => {
    for (const mode of ["light", "dark"]) for (const [line] of css.slice(css.indexOf(`\n[data-theme="${mode}"]`)).split("\n}")[0].matchAll(/--cs-status-[^\n]+/g)) expect(theme).toContain(line);
    const names = new Set([...css.matchAll(/--cs-(?:surface|border|text|accent|action|status)-[\w-]+(?=:)/g)].map((m) => m[0]));
    for (const n of names) expect(theme, n).toContain(`${n}:`);
  });
});

describe("the contrast command", () => {
  it("passes the default shadcn theme", () => expect(check(DEFAULT)).toMatchObject({ code: 0, out: expect.stringContaining("Everything passes.") }));
  it("names what fails, in which mode and on which line", () => {
    const { out, code } = check(`${DEFAULT}.dark {\n  --primary-foreground: #ccc;\n}\n`);
    expect(code).toBe(1);
    expect(out).toContain("Light: 65 of 65 pairs pass");
    expect(out).toMatch(/Dark: 6\d of 65 pairs pass\n {2}FAIL {2}[\d.]+:1, needs 4.5:1 {2}the Approve button \(worst of 3 places\)\n {8}--primary-foreground \(.*globals\.css:4\)/);
  });
  it("says so when it can't read a colour or one is missing, instead of passing", () => {
    expect(check(DEFAULT.replace("oklch(0.556 0 0)", "0 0% 45%"))).toMatchObject({ code: 1, out: expect.stringContaining("isn't a whole colour") });
    expect(check(DEFAULT.replaceAll(/--primary: [^;]+;/g, ""))).toMatchObject({ code: 1, out: expect.stringContaining("--primary isn't set") });
  });
  it("gives the same result for hex, rgb, hsl and see-through colours", () => {
    for (const white of ["#fff", "rgb(255 255 255)", "rgba(255, 255, 255, 1)", "hsl(0 0% 100%)", "white", "rgb(255 255 255 / 50%)"]) expect(check(DEFAULT.replace("--card: oklch(1 0 0)", `--card: ${white}`)).code, white).toBe(0);
  });
});
