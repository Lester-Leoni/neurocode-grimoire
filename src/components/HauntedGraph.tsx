import {
  Background,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo, type CSSProperties } from "react";
import type { Curse, GraphEdge, GrimoireFile } from "../types/grimoire";

/** Data carried by each file node on the Haunted Graph. */
type FileNodeData = {
  name: string;
  /** Curses that are not yet exorcised. */
  activeCount: number;
  /** Curses in the file, including exorcised ones. */
  totalCount: number;
  /** Sum of severities over active curses. Drives the pulse. */
  severitySum: number;
  /** Highest severity among active curses, or 0 when none are active. */
  maxSeverity: number;
  selected: boolean;
  /** True while this file's curse is playing the purification ritual. */
  ritual: boolean;
};

type FileFlowNode = Node<FileNodeData, "file">;

const COLUMN_SPACING = 280;
const ROW_SPACING = 180;

/** Glow color by severity: 4-5 crimson, 2-3 ember, 1 violet. */
function glowColor(maxSeverity: number): string {
  if (maxSeverity >= 4) return "var(--color-crimson)";
  if (maxSeverity >= 2) return "var(--color-ember)";
  return "var(--color-violet)";
}

/** Higher severity pulses faster: 1.2s at severity 5, 2.8s at severity 1. */
function pulseDuration(maxSeverity: number): string {
  return `${(3.2 - 0.4 * maxSeverity).toFixed(1)}s`;
}

/** A file node that glows and pulses in proportion to its active curses. */
function FileNode({ data }: NodeProps<FileFlowNode>) {
  const hasCurses = data.totalCount > 0;
  const purified = hasCurses && data.activeCount === 0;
  const cursed = data.activeCount > 0;

  const color = purified
    ? "var(--color-emerald)"
    : glowColor(data.maxSeverity);

  let animation: string | undefined;
  let boxShadow: string | undefined;
  if (data.ritual) {
    animation = "grimoire-ritual 500ms ease-out";
  } else if (cursed) {
    animation = `grimoire-pulse ${pulseDuration(data.maxSeverity)} ease-in-out infinite`;
  } else if (purified) {
    boxShadow = "0 0 10px 1px var(--color-emerald)";
  }

  const style = {
    "--glow": color,
    borderColor: hasCurses ? color : "var(--color-altar)",
    animation,
    boxShadow,
  } as CSSProperties;

  const classes = [
    "w-52 rounded border bg-slate px-4 py-3 text-left transition",
    data.selected ? "ring-2 ring-parchment ring-offset-2 ring-offset-void" : "",
  ].join(" ");

  let status: string;
  if (!hasCurses) {
    status = "No curses";
  } else if (purified) {
    status = "Purified";
  } else {
    status = `${data.activeCount} curse${data.activeCount === 1 ? "" : "s"} · severity ${data.severitySum}`;
  }

  return (
    <div className={classes} style={style}>
      <Handle type="target" position={Position.Top} className="!bg-altar" />
      <p className="truncate font-mono text-sm text-parchment">{data.name}</p>
      <p className={`mt-1 text-xs ${purified ? "text-emerald" : "text-ash"}`}>
        {status}
      </p>
      <Handle type="source" position={Position.Bottom} className="!bg-altar" />
    </div>
  );
}

/** Registered outside the component so React Flow does not re-create node types on render. */
const nodeTypes = { file: FileNode };

interface HauntedGraphProps {
  files: readonly GrimoireFile[];
  edges: readonly GraphEdge[];
  curses: readonly Curse[];
  selectedFileId: string | null;
  /** Id of the file whose curse is currently being purified, if any. */
  purifyingFileId: string | null;
  onSelectFile: (fileId: string) => void;
}

/** Haunted Graph: files as glowing nodes, import/require links as directed edges. */
export function HauntedGraph({
  files,
  edges,
  curses,
  selectedFileId,
  purifyingFileId,
  onSelectFile,
}: HauntedGraphProps) {
  const nodes = useMemo<FileFlowNode[]>(() => {
    const columns = Math.max(1, Math.ceil(Math.sqrt(files.length)));
    return files.map((file, index) => {
      const own = curses.filter((curse) => curse.fileId === file.id);
      const active = own.filter((curse) => !curse.exorcised);
      return {
        id: file.id,
        type: "file",
        position: {
          x: (index % columns) * COLUMN_SPACING,
          y: Math.floor(index / columns) * ROW_SPACING,
        },
        data: {
          name: file.name,
          activeCount: active.length,
          totalCount: own.length,
          severitySum: active.reduce((sum, curse) => sum + curse.severity, 0),
          maxSeverity: active.reduce(
            (max, curse) => Math.max(max, curse.severity),
            0,
          ),
          selected: file.id === selectedFileId,
          ritual: file.id === purifyingFileId,
        },
      };
    });
  }, [files, curses, selectedFileId, purifyingFileId]);

  const flowEdges = useMemo<Edge[]>(
    () =>
      edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: "smoothstep",
        style: { stroke: "var(--color-violet)", strokeWidth: 1.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: "var(--color-violet)",
        },
      })),
    [edges],
  );

  return (
    <div className="h-full w-full" aria-label="Haunted Graph">
      <ReactFlow
        nodes={nodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectFile(node.id)}
        nodesConnectable={false}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        style={{ "--xy-background-color": "var(--color-void)" } as CSSProperties}
        minZoom={0.4}
      >
        <Background color="var(--color-altar)" gap={24} />
      </ReactFlow>
    </div>
  );
}
