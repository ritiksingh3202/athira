import "@xyflow/react/dist/style.css";
import { useCallback, useMemo, useState } from "react";
import { Background, Controls, MiniMap, ReactFlow, type Edge, type Node, useEdgesState, useNodesState } from "@xyflow/react";
import { Brain, Info } from "lucide-react";

export type GraphPayload = {
  nodes: Array<{
    id: string;
    data?: { label?: string; explanation?: string };
    position?: { x: number; y: number };
  }>;
  edges: Array<{ id: string; source: string; target: string; animated?: boolean }>;
};

function layout(nodes: Node[]): Node[] {
  return nodes.map((n, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return {
      ...n,
      position: { x: col * 210, y: row * 120 },
    };
  });
}

function buildFlowState(graph: GraphPayload): { nodes: Node[]; edges: Edge[] } {
  const ns: Node[] = (graph.nodes ?? []).map((n) => ({
    id: n.id,
    position: n.position ?? { x: 0, y: 0 },
    data: { label: n.data?.label ?? "concept", explanation: n.data?.explanation ?? "" },
  }));
  const es: Edge[] = (graph.edges ?? []).map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    animated: !!e.animated,
  }));
  return { nodes: layout(ns), edges: es };
}

function FlowSurface({ graph }: { graph: GraphPayload }) {
  const seed = useMemo(() => buildFlowState(graph), [graph]);
  const [nodes, , onNodesChange] = useNodesState(seed.nodes);
  const [edges, , onEdgesChange] = useEdgesState(seed.edges);
  const [selected, setSelected] = useState<string | null>(null);

  const selectedExplanation = useMemo(() => {
    const n = nodes.find((x) => x.id === selected);
    return String(n?.data?.explanation ?? "");
  }, [nodes, selected]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelected(node.id);
  }, []);

  return (
    <div className="grid flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[1fr_280px]">
      <div className="h-[320px] rounded-2xl border border-white/10 bg-slate-950/40">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          fitView
          proOptions={{ hideAttribution: true }}
        >
          <MiniMap className="!bg-slate-950/70" maskColor="rgba(15,23,42,0.55)" />
          <Controls className="!bg-slate-950/70 !border-white/10 !text-slate-200" />
          <Background gap={18} size={1} color="rgba(148,163,184,0.18)" />
        </ReactFlow>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
          <Info className="h-4 w-4 text-cyan-200" />
          Explanation
        </div>
        <div className="mt-3 text-sm leading-relaxed text-slate-300">
          {selected ? (
            selectedExplanation || "No explanation available yet."
          ) : (
            <span className="text-slate-500">Select a node to anchor the concept.</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function KnowledgeGraph({ graph }: { graph: GraphPayload }) {
  const flowKey = useMemo(() => {
    const n = (graph.nodes ?? []).map((x) => x.id).join("|");
    const e = (graph.edges ?? []).map((x) => x.id).join("|");
    return `${n}::${e}`;
  }, [graph]);

  return (
    <div className="flex min-h-[320px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-950/35">
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Brain className="h-4 w-4 text-indigo-200" />
            Cognitive Anchor
          </div>
          <div className="text-xs text-slate-400">Live graph from session text • click a node for the explanation panel</div>
        </div>
      </div>

      <FlowSurface key={flowKey} graph={graph} />
    </div>
  );
}
