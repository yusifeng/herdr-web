import { useState, type ReactNode } from "react";
import { AgentIcon, agentIconKind } from "./AgentIcon";
import type { AgentStatus, PaneInfo, Snapshot, TabInfo, WorkspaceInfo } from "./types";

const svgProps = {
  xmlns: "http://www.w3.org/2000/svg",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function Spinner({ size = 12 }: { size?: number }) {
  return (
    <svg {...svgProps} className="h-spinner" width={size} height={size} viewBox="0 0 24 24" strokeWidth={3.2}>
      <circle cx="12" cy="12" r="9.4" strokeOpacity="0.24" />
      <path d="M12 2.6a9.4 9.4 0 0 1 9.4 9.4" />
    </svg>
  );
}

export function SidebarGlyph({ size = 15 }: { size?: number }) {
  return (
    <svg {...svgProps} width={size} height={size} viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M9.5 4v16" />
    </svg>
  );
}

export function MonitorGlyph({ size = 13 }: { size?: number }) {
  return (
    <svg {...svgProps} width={size} height={size} viewBox="0 0 24 24" strokeWidth={1.5}>
      <rect x="3" y="4" width="18" height="12" rx="2.5" />
      <path d="M8.5 20h7M12 16v4" />
    </svg>
  );
}

function SplitRightGlyph() {
  return (
    <svg {...svgProps} width={14} height={14} viewBox="0 0 16 16" strokeWidth={1.3}>
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M8 3v10" />
    </svg>
  );
}

function SplitDownGlyph() {
  return (
    <svg {...svgProps} width={14} height={14} viewBox="0 0 16 16" strokeWidth={1.3}>
      <rect x="2" y="3" width="12" height="10" rx="1.5" />
      <path d="M2 8h12" />
    </svg>
  );
}

export function TerminalGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg {...svgProps} width={size} height={size} viewBox="0 0 24 24" strokeWidth={1.8}>
      <path d="m5 7 5 5-5 5M12 17h7" />
    </svg>
  );
}

export function CloseGlyph({ size = 12 }: { size?: number }) {
  return (
    <svg {...svgProps} width={size} height={size} viewBox="0 0 16 16" strokeWidth={1.3}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function StatusMark({ status }: { status: AgentStatus }) {
  if (status === "working") {
    return (
      <span className="h-status" data-status="working">
        <Spinner />
      </span>
    );
  }
  if (status === "blocked") {
    return <span className="h-needs">Needs you</span>;
  }
  if (status === "done") {
    return <span className="h-dot" data-status="done" />;
  }
  return null;
}

export function shortFolder(cwd: string | undefined, home = "/home/user") {
  if (!cwd) {
    return "";
  }
  if (cwd === home) {
    return "~";
  }
  return cwd.startsWith(`${home}/`) ? `~${cwd.slice(home.length)}` : cwd;
}

export function programName(pane: PaneInfo | undefined) {
  if (!pane) {
    return "";
  }
  const kind = agentIconKind(pane);
  const names: Record<string, string> = {
    claude: "Claude Code",
    codex: "Codex",
    pi: "Pi",
    grok: "Grok",
    opencode: "OpenCode",
  };
  if (kind) {
    return names[kind] ?? pane.display_agent ?? pane.agent ?? "";
  }
  const title = pane.title || pane.terminal_title_stripped || "";
  return title && !SHELL_PROMPT_TITLE.test(title) ? title : "Terminal";
}

const SHELL_PROMPT_TITLE = /^[^@\s]+@[^:\s]+:/;

export function tabDisplayName(tab: TabInfo, panes: readonly PaneInfo[]) {
  const label = tab.label.trim();
  if (label && !/^\d+$/.test(label)) {
    return label;
  }
  const program = panes.find((p) => p.tab_id === tab.tab_id && agentIconKind(p)) ??
    panes.find((p) => p.tab_id === tab.tab_id);
  return programName(program) || "Terminal";
}

function PaneIcon({ pane }: { pane: PaneInfo | undefined }) {
  const kind = pane ? agentIconKind(pane) : null;
  return (
    <span className="h-icon">
      {kind ? <AgentIcon kind={kind} /> : <TerminalGlyph />}
    </span>
  );
}

export function HerdrTabBar({
  snapshot,
  activeSpace,
  activeTabId,
  sidebarOpen,
  onToggleSidebar,
  onSelectTab,
  onCloseTab,
  onCreateTab,
  onMenu,
}: {
  snapshot: Snapshot | null;
  activeSpace: WorkspaceInfo | null;
  activeTabId: string | null;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tab: TabInfo, label: string) => void;
  onCreateTab: (workspaceId: string) => void;
  onMenu: (tab: TabInfo, label: string, x: number, y: number) => void;
}) {
  const tabs = snapshot && activeSpace
    ? snapshot.tabs
        .filter((tab) => tab.workspace_id === activeSpace.workspace_id)
        .sort((a, b) => a.number - b.number)
    : [];
  const panes = snapshot?.panes ?? [];
  return (
    <div className="h-tabbar">
      {!sidebarOpen ? (
        <button className="h-btn" type="button" aria-label="Show sidebar" title="Show sidebar" onClick={onToggleSidebar}>
          <SidebarGlyph />
        </button>
      ) : null}
      <div className="h-tabs" role="tablist" aria-label="Tabs">
        {tabs.map((tab) => {
          const active = tab.tab_id === activeTabId;
          const name = tabDisplayName(tab, panes);
          const program = panes.find((p) => p.tab_id === tab.tab_id && agentIconKind(p)) ??
            panes.find((p) => p.tab_id === tab.tab_id);
          return (
            <div
              key={tab.tab_id}
              className="h-tab"
              role="tab"
              tabIndex={0}
              aria-selected={active}
              data-active={active}
              onClick={() => onSelectTab(tab.tab_id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectTab(tab.tab_id);
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                onMenu(tab, name, event.clientX, event.clientY);
              }}
            >
              <PaneIcon pane={program} />
              <span className="h-tab-name">{name}</span>
              {tab.agent_status === "working" ? (
                <span className="h-status" data-status="working">
                  <Spinner />
                </span>
              ) : tab.agent_status === "blocked" || tab.agent_status === "done" ? (
                <span className="h-dot h-dot-sm" data-status={tab.agent_status} />
              ) : null}
              {active ? (
                <button
                  className="h-tab-close"
                  type="button"
                  aria-label={`Close ${name}`}
                  title="Close tab"
                  onClick={(event) => {
                    event.stopPropagation();
                    onCloseTab(tab, name);
                  }}
                >
                  <CloseGlyph />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      {activeSpace ? (
        <button
          className="h-btn h-btn-plus"
          type="button"
          aria-label="New tab"
          title="New tab"
          onClick={() => onCreateTab(activeSpace.workspace_id)}
        >
          +
        </button>
      ) : null}
    </div>
  );
}

export function PaneHeader({
  pane,
  canSplit,
  onFocus,
  onSplit,
  onClose,
  onMenu,
}: {
  pane: PaneInfo;
  canSplit: boolean;
  onFocus: () => void;
  onSplit: (direction: "right" | "down") => void;
  onClose: () => void;
  onMenu: (x: number, y: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const button = (label: string, icon: ReactNode, action: () => void) => (
    <button
      className="h-pane-btn"
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        action();
      }}
    >
      {icon}
    </button>
  );
  return (
    <div
      className="h-pane-head"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onClick={onFocus}
      onContextMenu={(event) => {
        event.preventDefault();
        onMenu(event.clientX, event.clientY);
      }}
    >
      <PaneIcon pane={pane} />
      <span className="h-pane-name">{programName(pane)}</span>
      <span className="h-pane-dir">{shortFolder(pane.foreground_cwd || pane.cwd)}</span>
      <StatusMark status={pane.agent_status} />
      {hovered ? (
        <span className="h-pane-actions">
          {canSplit ? button("Split right", <SplitRightGlyph />, () => onSplit("right")) : null}
          {canSplit ? button("Split down", <SplitDownGlyph />, () => onSplit("down")) : null}
          {button("Close pane", <CloseGlyph size={14} />, onClose)}
        </span>
      ) : null}
    </div>
  );
}

export function HerdrStatusBar({
  snapshot,
  hostLabel,
  connected,
}: {
  snapshot: Snapshot | null;
  hostLabel: string;
  connected: boolean;
}) {
  const agents = (snapshot?.panes ?? []).filter((p) => p.agent || p.display_agent);
  const needs = agents.filter((p) => p.agent_status === "blocked").length;
  return (
    <footer className="h-statusbar">
      <span className="h-status-item">
        <MonitorGlyph />
        {hostLabel}
      </span>
      <span className="h-status-item">
        <span className="h-dot h-dot-sm" data-status={connected ? "idle" : "blocked"} />
        {agents.length === 1 ? "1 agent" : `${agents.length} agents`}
        {needs > 0 ? <span className="h-status-needs">· {needs} needs you</span> : null}
      </span>
    </footer>
  );
}
