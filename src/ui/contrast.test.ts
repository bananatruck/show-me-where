import { describe, expect, it } from "vitest";
import css from "../styles.css?raw";
import { HIGHLIGHT } from "./theme";

/** The custom properties declared in the first rule whose selector is exactly `selector`. */
function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) out[m[1] ?? ""] = m[2] ?? "";
  return out;
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

describe("control borders", () => {
  it.each([":root", ':root[data-theme="dark"]'])("meet 3:1 against the surface and the paper in %s", (selector) => {
    const t = tokens(selector);
    expect(t["control-border"]).toBeDefined();
    expect(ratio(t["control-border"] ?? "", t["surface"] ?? "")).toBeGreaterThanOrEqual(3);
    expect(ratio(t["control-border"] ?? "", t["paper"] ?? "")).toBeGreaterThanOrEqual(3);
  });
});

describe("reading text", () => {
  it.each([":root", ':root[data-theme="dark"]'])("meets 7:1 for the context sentences and the quote in %s", (selector) => {
    const t = tokens(selector);
    expect(ratio(t["ink-soft"] ?? "", t["paper"] ?? "")).toBeGreaterThanOrEqual(7);
    expect(ratio(t["highlight-ink"] ?? "", t["highlight"] ?? "")).toBeGreaterThanOrEqual(7);
  });

  it.each([
    ["light", ":root"],
    ["dark", ':root[data-theme="dark"]'],
  ] as const)("draws the %s stroke in the stylesheet's highlighter colour", (theme, selector) => {
    expect(HIGHLIGHT[theme]).toBe(tokens(selector)["highlight"]);
  });
});

describe("grade and warning colours", () => {
  // Each result's grade, and its warnings, are small text in these colours on the paper (the app, the
  // landing page's story) and on the surface (the landing page's proof blocks); --ink-3 is small text too.
  it.each([":root", ':root[data-theme="dark"]'])("meet 4.5:1 on the paper and the surface in %s", (selector) => {
    const t = tokens(selector);
    for (const name of ["supported", "partly", "against", "unsure", "disagree", "ink-3"]) {
      expect(t[name], name).toBeDefined();
      for (const background of ["paper", "surface"]) {
        expect(ratio(t[name] ?? "", t[background] ?? ""), `${name} on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("the yellow accent", () => {
  it.each([":root", ':root[data-theme="dark"]'])("keeps text on the yellow and the amber text at 4.5:1 in %s", (selector) => {
    const t = tokens(selector);
    expect(ratio(t["on-accent"] ?? "", t["accent"] ?? "")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t["accent-ink"] ?? "", t["paper"] ?? "")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t["accent-ink"] ?? "", t["surface"] ?? "")).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t["accent-ink"] ?? "", t["accent-soft"] ?? "")).toBeGreaterThanOrEqual(4.5);
  });

  it.each([":root", ':root[data-theme="dark"]'])("draws focus rings at 3:1 or more in %s", (selector) => {
    const t = tokens(selector);
    expect(ratio(t["focus"] ?? "", t["paper"] ?? "")).toBeGreaterThanOrEqual(3);
    expect(ratio(t["focus"] ?? "", t["surface"] ?? "")).toBeGreaterThanOrEqual(3);
  });
});
