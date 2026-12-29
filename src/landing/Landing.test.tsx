// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_RUN } from "../fixtures/sample";
import { Landing } from "./Landing";

const LAST_QUOTE = "In the intervention group, memory scores rose by 8% after two weeks of extra sleep.";

function mockReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion: reduce"),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

/** Lets the sample run finish and moves the walkthrough clock forward. */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function demo() {
  return screen.getByTestId("hero-demo");
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  // @ts-expect-error jsdom has no matchMedia; remove the mock again.
  delete window.matchMedia;
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("Landing page", () => {
  it("renders the hero and leads to the app and privacy page in one click", async () => {
    render(<Landing />);
    await advance(0);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Know your sources say what you wrote");
    const links = screen.getAllByRole("link", { name: "Try the sample" });
    const tryIt = links[0];
    expect(tryIt?.getAttribute("href")).toMatch(/\/app\/$/);
    for (const link of links) expect(link.getAttribute("href")).toBe(tryIt?.getAttribute("href"));
    expect(screen.getByRole("link", { name: "Open the app" }).getAttribute("href")).toBe(tryIt?.getAttribute("href"));
    expect(screen.getByRole("link", { name: "Read the privacy page" }).getAttribute("href")).toMatch(/\/privacy\/$/);
  });

  it("labels the product in the hero as synthetic sample data", async () => {
    render(<Landing />);
    await advance(0);
    expect(within(demo()).getByText("Synthetic sample")).toBeTruthy();
    expect(within(demo()).getByText(SAMPLE_RUN.label)).toBeTruthy();
    expect(demo().querySelector("figcaption")?.textContent).toContain("synthetic");
  });

  it("runs the sample through the app's pipeline and ends on the highlighted source sentence", async () => {
    mockReducedMotion(false);
    render(<Landing />);
    await advance(0);
    expect(demo().getAttribute("data-phase")).toBe("paste");
    await advance(2600);
    expect(demo().getAttribute("data-phase")).toBe("claims");
    expect(demo().querySelectorAll(".demo-claims li")).toHaveLength(6);
    await advance(3000);
    expect(demo().getAttribute("data-phase")).toBe("checking");
    // Seven pairs counted in eight equal ticks of the 1.9 s step.
    for (let i = 0; i < 7; i++) await advance(237);
    expect(demo().textContent).toContain("Checked 7 of 7 claim and source pairs.");
    await advance(1900 - 7 * 237);
    expect(demo().getAttribute("data-phase")).toBe("first");
    await advance(4200);
    expect(demo().getAttribute("data-phase")).toBe("last");
    expect(demo().querySelector("mark")?.textContent).toBe(LAST_QUOTE);
    expect(demo().textContent).toContain("The claim says 18%, which is not in the quoted sentence.");
    // And then it starts again.
    await advance(7000);
    expect(demo().getAttribute("data-phase")).toBe("paste");
  });

  it("pauses and resumes the walkthrough", async () => {
    mockReducedMotion(false);
    render(<Landing />);
    await advance(0);
    fireEvent.click(screen.getByRole("button", { name: "Pause the walkthrough" }));
    await advance(30_000);
    expect(demo().getAttribute("data-phase")).toBe("paste");
    fireEvent.click(screen.getByRole("button", { name: "Play the walkthrough" }));
    await advance(2600);
    expect(demo().getAttribute("data-phase")).toBe("claims");
  });

  it("lets a reader click any cited claim in the draft to inspect its result directly", async () => {
    mockReducedMotion(false);
    render(<Landing />);
    await advance(0);
    const napClaim = within(demo()).getByRole("button", { name: /Short afternoon naps improve recall/ });
    fireEvent.click(napClaim);
    expect(demo().getAttribute("data-phase")).toBe("inspect");
    expect(demo().querySelector("s")?.textContent).toContain("Supported, quoting");
    // Stays on the chosen claim instead of auto-advancing.
    await advance(30_000);
    expect(demo().getAttribute("data-phase")).toBe("inspect");
    const caffeineClaim = within(demo()).getByRole("button", { name: "Claim 4" });
    fireEvent.click(caffeineClaim);
    expect(demo().textContent).toContain("Sources disagree");
  });

  it("shows a still of the last step under reduced motion", async () => {
    mockReducedMotion(true);
    render(<Landing />);
    await advance(0);
    expect(demo().getAttribute("data-phase")).toBe("last");
    expect(demo().querySelector("mark")?.textContent).toBe(LAST_QUOTE);
    expect(screen.queryByRole("button", { name: /walkthrough/ })).toBeNull();
    await advance(30_000);
    expect(demo().getAttribute("data-phase")).toBe("last");
  });

  it("shows the sample's discarded quote and disagreeing sources live", async () => {
    render(<Landing />);
    await advance(0);
    const proofs = screen.getByRole("region", { name: "The app at work on the synthetic sample" });
    expect(proofs.querySelector("s")?.textContent).toContain("Supported, quoting");
    expect(proofs.textContent).toContain("Sources disagree");
    expect(proofs.textContent).toContain("Hand-written replies (synthetic sample)");
  });

  it("discloses where data goes in sample and live runs", async () => {
    render(<Landing />);
    await advance(0);
    const body = document.body.textContent ?? "";
    expect(body).toContain("In the sample run, nothing leaves your browser.");
    expect(body).toContain("Europe PMC");
    expect(body).toContain("OpenAlex");
    expect(body).toContain("OpenRouter");
  });
});
