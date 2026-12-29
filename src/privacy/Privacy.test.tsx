// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Privacy } from "./Privacy";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("Privacy page", () => {
  it("documents zero cookies, theme storage, and live-mode external endpoints honestly", () => {
    render(<Privacy />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Privacy");
    const text = document.body.textContent ?? "";
    expect(text).toContain("show-me-where.theme");
    expect(text).toContain("claim-check.openrouter-key");
    expect(text).toContain("www.ebi.ac.uk/europepmc/webservices/rest");
    expect(text).toContain("api.openalex.org");
    expect(text).toContain("openrouter.ai/api/v1/chat/completions");
    expect(text).toContain("GitHub Pages");
    expect(text).toContain("no cookie banner");
  });

  it("toggles dark theme and saves the preference", () => {
    render(<Privacy />);
    const toggle = screen.getByRole("button", { name: "Dark theme" });
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("show-me-where.theme")).toBe("dark");
  });
});
