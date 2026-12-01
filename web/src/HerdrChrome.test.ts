import { describe, expect, it } from "vitest";
import { programName, shortFolder, tabDisplayName } from "./HerdrChrome";
import type { PaneInfo, TabInfo } from "./types";

function pane(extra: Partial<PaneInfo>): PaneInfo {
  return {
    pane_id: "w1:p1",
    terminal_id: "term_1",
    workspace_id: "w1",
    tab_id: "w1:t1",
    focused: false,
    agent_status: "idle",
    revision: 0,
    ...extra,
  };
}

function tab(label: string): TabInfo {
  return { tab_id: "w1:t1", workspace_id: "w1", number: 1, label, focused: true, pane_count: 1, agent_status: "idle" };
}

describe("shortFolder", () => {
  it("writes the home folder as ~ like the Herdr pane header", () => {
    expect(shortFolder("/home/user")).toBe("~");
    expect(shortFolder("/home/user/workspace/loopyard")).toBe("~/workspace/loopyard");
    expect(shortFolder("/workspace/loopyard")).toBe("/workspace/loopyard");
    expect(shortFolder(undefined)).toBe("");
  });
});

describe("programName", () => {
  it("names known agents the way Herdr does and falls back to the terminal title for shells", () => {
    expect(programName(pane({ agent: "claude" }))).toBe("Claude Code");
    expect(programName(pane({ agent: "codex" }))).toBe("Codex");
    expect(programName(pane({ title: "vim notes.md" }))).toBe("vim notes.md");
    expect(programName(pane({ title: "user@sandbox: /workspace/loopyard" }))).toBe("Terminal");
    expect(programName(pane({}))).toBe("Terminal");
  });
});

describe("tabDisplayName", () => {
  it("keeps a name someone gave the tab and replaces an automatic number with the program", () => {
    expect(tabDisplayName(tab("review"), [pane({ agent: "claude" })])).toBe("review");
    expect(tabDisplayName(tab("1"), [pane({ agent: "claude" })])).toBe("Claude Code");
    expect(tabDisplayName(tab("2"), [])).toBe("Terminal");
  });
});
