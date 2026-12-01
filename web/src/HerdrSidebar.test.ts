import { describe, expect, it } from "vitest";
import { agentRowTitle, groupAgents, relativeAge, spaceInitial } from "./HerdrSidebar";
import type { PaneInfo, Snapshot, WorkspaceInfo } from "./types";

function workspace(id: string, label: string): WorkspaceInfo {
  return {
    workspace_id: id,
    number: 1,
    label,
    focused: false,
    pane_count: 1,
    tab_count: 1,
    active_tab_id: `${id}:t1`,
    agent_status: "idle",
  };
}

function pane(id: string, workspaceId: string, extra: Partial<PaneInfo>): PaneInfo {
  return {
    pane_id: id,
    terminal_id: `term_${id}`,
    workspace_id: workspaceId,
    tab_id: `${workspaceId}:t1`,
    focused: false,
    agent_status: "idle",
    revision: 0,
    ...extra,
  };
}

describe("groupAgents", () => {
  const snapshot: Snapshot = {
    workspaces: [workspace("w1", "loopyard"), workspace("w2", "longway")],
    tabs: [],
    layouts: [],
    panes: [
      pane("w1:p1", "w1", { agent: "claude", agent_status: "idle" }),
      pane("w1:p2", "w1", { agent: "codex", agent_status: "working" }),
      pane("w2:p1", "w2", { agent: "claude", agent_status: "done" }),
      pane("w2:p2", "w2", { agent: "claude", agent_status: "unknown" }),
      pane("w2:p3", "w2", {}),
    ],
  };

  it("groups agent panes as Blocked, Done, Working, Idle and leaves plain shells out", () => {
    const groups = groupAgents(snapshot, "b1", new Map());
    expect(groups.map((g) => [g.label, g.agents.map((a) => a.pane.pane_id)])).toEqual([
      ["Done", ["w2:p1"]],
      ["Working", ["w1:p2"]],
      ["Idle", ["w1:p1", "w2:p2"]],
    ]);
  });

  it("puts the most recently changed agent first within a group and attaches its space", () => {
    const transitions = new Map([
      ["b1:w1:p1:term_w1:p1", 1_000],
      ["b1:w2:p2:term_w2:p2", 5_000],
    ]);
    const idle = groupAgents(snapshot, "b1", transitions).find((g) => g.status === "idle");
    expect(idle?.agents.map((a) => [a.pane.pane_id, a.workspace?.label, a.lastChangeAt])).toEqual([
      ["w2:p2", "longway", 5_000],
      ["w1:p1", "loopyard", 1_000],
    ]);
  });

  it("returns nothing before the first snapshot arrives", () => {
    expect(groupAgents(null, "b1", new Map())).toEqual([]);
  });
});

describe("relativeAge", () => {
  const now = 100 * 24 * 60 * 60_000;
  it("reads like the Herdr app: <1m, minutes, hours, then days", () => {
    expect(relativeAge(now - 20_000, now)).toBe("<1m");
    expect(relativeAge(now - 4 * 60_000, now)).toBe("4m");
    expect(relativeAge(now - 9 * 60 * 60_000, now)).toBe("9h");
    expect(relativeAge(now - 3 * 24 * 60 * 60_000, now)).toBe("3d");
    expect(relativeAge(undefined, now)).toBe("");
  });
});

describe("spaceInitial", () => {
  it("uses the first letter in upper case, keeps ~ for the home space and handles CJK", () => {
    expect(spaceInitial("loopyard")).toBe("L");
    expect(spaceInitial("~")).toBe("~");
    expect(spaceInitial("~/work")).toBe("~");
    expect(spaceInitial("项目")).toBe("项");
    expect(spaceInitial("  ")).toBe("?");
  });
});

describe("agentRowTitle", () => {
  it("shows the task title and hides one that only repeats the agent name", () => {
    expect(agentRowTitle(pane("p", "w", { agent: "claude", title: "herdr 网页版与 GUI 接入" }))).toBe(
      "herdr 网页版与 GUI 接入",
    );
    expect(agentRowTitle(pane("p", "w", { agent: "claude", title: "Claude" }))).toBe("");
    expect(agentRowTitle(pane("p", "w", { agent: "codex" }))).toBe("");
  });
});
