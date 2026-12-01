export type TerminalTheme = {
  background: string;
  foreground: string;
  cursor: string;
  selectionBackground: string;
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  brightBlack: string;
  brightRed: string;
  brightGreen: string;
  brightYellow: string;
  brightBlue: string;
  brightMagenta: string;
  brightCyan: string;
  brightWhite: string;
};

export const DEFAULT_TERMINAL_THEME: TerminalTheme = {
  background: "#11111b",
  foreground: "#cdd6f4",
  cursor: "#f5e0dc",
  selectionBackground: "#45475a",
  black: "#45475a",
  red: "#f38ba8",
  green: "#a6e3a1",
  yellow: "#f9e2af",
  blue: "#89b4fa",
  magenta: "#f5c2e7",
  cyan: "#94e2d5",
  white: "#bac2de",
  brightBlack: "#585b70",
  brightRed: "#f38ba8",
  brightGreen: "#a6e3a1",
  brightYellow: "#f9e2af",
  brightBlue: "#89b4fa",
  brightMagenta: "#f5c2e7",
  brightCyan: "#94e2d5",
  brightWhite: "#a6adc8",
};

declare global {
  interface Window {
    __HW_TERM_THEME__?: () => Partial<TerminalTheme>;
  }
}

export function terminalTheme(): TerminalTheme {
  try {
    const override = typeof window === "undefined" ? undefined : window.__HW_TERM_THEME__?.();
    return { ...DEFAULT_TERMINAL_THEME, ...override };
  } catch {
    return DEFAULT_TERMINAL_THEME;
  }
}

const HERDR_FALLBACK_FG = /(?<=[[;])38;2;210;210;210(?=[;m])/g;
const HERDR_FALLBACK_BG = /(?<=[[;])48;2;43;43;43(?=[;m])/g;

function normalizeText(text: string) {
  return text.replace(HERDR_FALLBACK_FG, "39").replace(HERDR_FALLBACK_BG, "49");
}

export function normalizeHerdrDefaultColors(data: string | Uint8Array): string | Uint8Array {
  if (typeof data === "string") {
    return normalizeText(data);
  }
  let text = "";
  for (let i = 0; i < data.length; i += 8192) {
    text += String.fromCharCode(...data.subarray(i, i + 8192));
  }
  if (!text.includes("2;210;210;210") && !text.includes("2;43;43;43")) {
    return data;
  }
  const out = normalizeText(text);
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) {
    bytes[i] = out.charCodeAt(i);
  }
  return bytes;
}
