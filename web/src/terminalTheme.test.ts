import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_TERMINAL_THEME, normalizeHerdrDefaultColors, terminalTheme } from "./terminalTheme";

describe("normalizeHerdrDefaultColors", () => {
  const frame = "\x1b[0;38;2;210;210;210;48;2;43;43;43mhi\x1b[0;38;2;177;185;249;48;2;43;43;43m中";

  it("turns Herdr's fallback grey pair into the terminal's default colors and keeps other colors", () => {
    expect(normalizeHerdrDefaultColors(frame)).toBe("\x1b[0;39;49mhi\x1b[0;38;2;177;185;249;49m中");
  });

  it("gives the same result for UTF-8 bytes without breaking multi-byte characters", () => {
    const bytes = normalizeHerdrDefaultColors(new TextEncoder().encode(frame));
    expect(new TextDecoder().decode(bytes as Uint8Array)).toBe(normalizeHerdrDefaultColors(frame));
  });

  it("leaves a lookalike value such as 43;43;430 alone and returns untouched bytes as they were", () => {
    expect(normalizeHerdrDefaultColors("\x1b[48;2;43;43;430m")).toBe("\x1b[48;2;43;43;430m");
    const plain = new TextEncoder().encode("plain text");
    expect(normalizeHerdrDefaultColors(plain)).toBe(plain);
  });
});

describe("terminalTheme", () => {
  const scope = globalThis as { window?: Window };
  beforeEach(() => {
    scope.window = {} as Window;
  });
  afterEach(() => {
    delete scope.window;
  });

  it("uses the built-in palette when no theme script is loaded", () => {
    expect(terminalTheme()).toEqual(DEFAULT_TERMINAL_THEME);
  });

  it("lets a theme script override some colors and keeps the rest", () => {
    window.__HW_TERM_THEME__ = () => ({ background: "#17191d", foreground: "#d2d4d9" });
    expect(terminalTheme()).toMatchObject({ background: "#17191d", foreground: "#d2d4d9", red: DEFAULT_TERMINAL_THEME.red });
  });
});
