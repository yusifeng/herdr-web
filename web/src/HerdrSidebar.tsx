import { useEffect, useMemo, useState } from "react";
import { Plus, Settings } from "lucide-react";
import { SidebarGlyph, Spinner } from "./HerdrChrome";
import { AgentIcon, agentIconKind } from "./AgentIcon";
import { agentActivityKey } from "./agentActivity";
import { useLongPress } from "./overlays";
import { paneTitle } from "./state";
import type { BridgeId } from "./bridge";
import type { AgentStatus, PaneInfo, Snapshot, WorkspaceInfo } from "./types";

export type HerdrSidebarAgent = {
  pane: PaneInfo;
  workspace?: WorkspaceInfo;
  lastChangeAt?: number;
};

export type HerdrSidebarGroup = {
  status: AgentStatus;
  label: string;
  agents: HerdrSidebarAgent[];
};

const GROUP_ORDER: { status: AgentStatus; label: string }[] = [
  { status: "blocked", label: "Needs you" },
  { status: "done", label: "Done" },
  { status: "working", label: "Working" },
  { status: "idle", label: "Idle" },
];

const SPACE_COLORS = 6;

export function isAgentPane(pane: PaneInfo) {
  return Boolean(pane.agent || pane.display_agent);
}

export function groupAgents(
  snapshot: Snapshot | null,
  bridgeId: BridgeId | null,
  transitions: ReadonlyMap<string, number>,
): HerdrSidebarGroup[] {
  if (!snapshot || !bridgeId) {
    return [];
  }
  const workspaces = new Map(snapshot.workspaces.map((ws) => [ws.workspace_id, ws]));
  const buckets = new Map<AgentStatus, HerdrSidebarAgent[]>();
  for (const pane of snapshot.panes) {
    if (!isAgentPane(pane)) {
      continue;
    }
    const status: AgentStatus = pane.agent_status === "unknown" ? "idle" : pane.agent_status;
    const entry: HerdrSidebarAgent = {
      pane,
      workspace: workspaces.get(pane.workspace_id),
      lastChangeAt: transitions.get(agentActivityKey(bridgeId, pane.pane_id, pane.terminal_id)),
    };
    buckets.set(status, [...(buckets.get(status) ?? []), entry]);
  }
  return GROUP_ORDER.flatMap(({ status, label }) => {
    const agents = buckets.get(status);
    if (!agents?.length) {
      return [];
    }
    agents.sort((a, b) => (b.lastChangeAt ?? 0) - (a.lastChangeAt ?? 0));
    return [{ status, label, agents }];
  });
}

export function relativeAge(then: number | undefined, now: number) {
  if (then === undefined) {
    return "";
  }
  const minutes = Math.floor(Math.max(0, now - then) / 60_000);
  if (minutes < 1) {
    return "<1m";
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h`;
  }
  return `${Math.floor(hours / 24)}d`;
}

export function spaceInitial(label: string) {
  const trimmed = label.trim();
  if (!trimmed) {
    return "?";
  }
  if (trimmed === "~" || trimmed.startsWith("~/")) {
    return "~";
  }
  return Array.from(trimmed)[0].toUpperCase();
}

export function spaceColorIndex(workspace: WorkspaceInfo) {
  let hash = 0;
  for (const ch of workspace.label || workspace.workspace_id) {
    hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return hash % SPACE_COLORS;
}

export function agentRowTitle(pane: PaneInfo) {
  const title = pane.title || pane.terminal_title_stripped || "";
  const agent = pane.display_agent || pane.agent || "";
  return title && title.toLowerCase() !== agent.toLowerCase() ? title : "";
}

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function SpaceItem({
  workspace,
  active,
  onSelect,
  onMenu,
}: {
  workspace: WorkspaceInfo;
  active: boolean;
  onSelect: () => void;
  onMenu: (x: number, y: number) => void;
}) {
  const press = useLongPress(onMenu, onSelect);
  return (
    <button className="hs-space" type="button" data-active={active} {...press}>
      <span className="hs-tile" data-color={spaceColorIndex(workspace)} aria-hidden="true">
        {spaceInitial(workspace.label)}
      </span>
      <span className="hs-space-name">{workspace.label || `Space ${workspace.number}`}</span>
      {workspace.agent_status === "blocked" || workspace.agent_status === "done" ? (
        <span className="hs-space-dot" data-status={workspace.agent_status} />
      ) : null}
    </button>
  );
}

function AgentStatusMark({ status }: { status: AgentStatus }) {
  if (status === "working") {
    return (
      <span className="hs-mark" data-status="working" aria-label="working">
        <Spinner />
      </span>
    );
  }
  if (status === "blocked") {
    return <span className="hs-needs">Needs you</span>;
  }
  return <span className="hs-mark" data-status={status === "done" ? "done" : "idle"} aria-label={status} />;
}

function AgentItem({
  entry,
  active,
  now,
  onSelect,
  onMenu,
}: {
  entry: HerdrSidebarAgent;
  active: boolean;
  now: number;
  onSelect: () => void;
  onMenu: (x: number, y: number) => void;
}) {
  const press = useLongPress(onMenu, onSelect);
  const kind = agentIconKind(entry.pane);
  const title = agentRowTitle(entry.pane);
  const space = entry.workspace?.label || entry.pane.display_agent || entry.pane.agent || paneTitle(entry.pane);
  return (
    <button
      className="hs-agent"
      type="button"
      data-active={active}
      data-idle={entry.pane.agent_status === "idle" || entry.pane.agent_status === "unknown"}
      title={[space, title].filter(Boolean).join(" · ")}
      {...press}
    >
      <span className="hs-agent-icon" aria-hidden="true">
        {kind ? <AgentIcon kind={kind} /> : <span className="hs-agent-glyph" />}
      </span>
      <span className="hs-agent-text">
        <span className="hs-agent-space">{space}</span>
        {title ? <span className="hs-agent-title"> · {title}</span> : null}
      </span>
      <span className="hs-agent-age">{relativeAge(entry.lastChangeAt, now)}</span>
      <AgentStatusMark status={entry.pane.agent_status} />
    </button>
  );
}

export function HerdrSidebar({
  snapshot,
  bridgeId,
  loadState,
  activeSpace,
  selectedPane,
  agentActivityTransitions,
  onSelectSpace,
  onSelectPane,
  onCreateSpace,
  onSpaceMenu,
  onAgentMenu,
  onSettings,
  onToggleSidebar,
}: {
  snapshot: Snapshot | null;
  bridgeId: BridgeId | null;
  loadState: string;
  activeSpace: WorkspaceInfo | null;
  selectedPane: PaneInfo | null;
  agentActivityTransitions: ReadonlyMap<string, number>;
  onSelectSpace: (bridgeId: BridgeId, workspaceId: string) => void;
  onSelectPane: (bridgeId: BridgeId, pane: PaneInfo) => void;
  onCreateSpace: () => void;
  onSpaceMenu: (bridgeId: BridgeId, workspace: WorkspaceInfo, x: number, y: number) => void;
  onAgentMenu: (bridgeId: BridgeId, pane: PaneInfo, x: number, y: number) => void;
  onSettings: () => void;
  onToggleSidebar: () => void;
}) {
  const now = useNow(30_000);
  const groups = useMemo(
    () => groupAgents(snapshot, bridgeId, agentActivityTransitions),
    [snapshot, bridgeId, agentActivityTransitions],
  );
  const workspaces = snapshot?.workspaces ?? [];
  return (
    <div className="hs">
      <header className="hs-head">
        <img className="hs-logo" src="/herdr-logo.svg" alt="" aria-hidden="true" />
        <span className="hs-brand">Herdr</span>
        <button className="hs-icon" type="button" aria-label="Hide sidebar" title="Hide sidebar" onClick={onToggleSidebar}>
          <SidebarGlyph />
        </button>
      </header>

      <section className="hs-spaces" aria-label="Spaces">
        <div className="hs-section-head">
          <span>Spaces</span>
          <button className="hs-icon" type="button" aria-label="New space" title="New space" onClick={onCreateSpace}>
            <Plus size={14} />
          </button>
        </div>
        <div className="hs-space-list">
          {bridgeId && workspaces.length > 0 ? (
            workspaces.map((workspace) => (
              <SpaceItem
                key={workspace.workspace_id}
                workspace={workspace}
                active={workspace.workspace_id === activeSpace?.workspace_id}
                onSelect={() => onSelectSpace(bridgeId, workspace.workspace_id)}
                onMenu={(x, y) => onSpaceMenu(bridgeId, workspace, x, y)}
              />
            ))
          ) : (
            <p className="hs-empty">{loadState === "loading" ? "Connecting…" : "No spaces"}</p>
          )}
        </div>
      </section>

      <section className="hs-agents" aria-label="Agents">
        <div className="hs-section-head">
          <span>Agents</span>
        </div>
        <div className="hs-agent-list">
          {groups.length === 0 ? <p className="hs-empty">No agents running</p> : null}
          {bridgeId
            ? groups.map((group) => (
                <div className="hs-group" key={group.status}>
                  <div className="hs-group-head" data-status={group.status}>
                    {group.label}
                    <span className="hs-group-count">{group.agents.length}</span>
                  </div>
                  {group.agents.map((entry) => (
                    <AgentItem
                      key={entry.pane.pane_id}
                      entry={entry}
                      now={now}
                      active={entry.pane.pane_id === selectedPane?.pane_id}
                      onSelect={() => onSelectPane(bridgeId, entry.pane)}
                      onMenu={(x, y) => onAgentMenu(bridgeId, entry.pane, x, y)}
                    />
                  ))}
                </div>
              ))
            : null}
        </div>
      </section>

      <footer className="hs-foot">
        <button className="hs-foot-item" type="button" onClick={onSettings}>
          <Settings size={14} />
          Settings
        </button>
      </footer>
    </div>
  );
}

export type SidebarLayout = "herdr" | "classic";

export function readSidebarLayout(): SidebarLayout {
  try {
    return new URLSearchParams(window.location.search).get("sidebar") === "classic" ? "classic" : "herdr";
  } catch {
    return "herdr";
  }
}
