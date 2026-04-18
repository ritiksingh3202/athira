import { useCallback, useEffect, useRef, useState } from "react";
import { wsSessionUrl } from "@/services/api";

export type WsInbound =
  | { type: "state_sync"; payload: { code: string; graph: unknown; output: string; session_id: string; you?: { id: number; role: string } } }
  | { type: "code_update"; payload: { code: string; from_user_id: number } }
  | { type: "output_update"; payload: { combined?: string; stdout: string; stderr: string; exit_code: number; timed_out: boolean; from_user_id: number } }
  | { type: "graph_update"; payload: { graph: { nodes: unknown[]; edges: unknown[] }; from_user_id: number } }
  | { type: "typing"; payload: { user_id: number; active: boolean } }
  | { type: "pong"; payload: Record<string, never> };

export type WsInboundHandler = (msg: WsInbound) => void;

export function useSessionSocket(
  sessionId: string | undefined,
  token: string | null,
  onInbound?: WsInboundHandler,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onInboundRef = useRef<WsInboundHandler | undefined>(undefined);
  onInboundRef.current = onInbound;

  useEffect(() => {
    if (!sessionId || !token) return;

    let stopped = false;
    const url = wsSessionUrl(sessionId, token);
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (stopped) return;
      setConnected(true);
      setError(null);
      ws.send(JSON.stringify({ type: "join_session", payload: {} }));
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as WsInbound;
        onInboundRef.current?.(msg);
      } catch {
        // ignore
      }
    };

    ws.onerror = () => {
      setError("WebSocket error");
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
    };

    const ping = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "ping", payload: {} }));
      }
    }, 25_000);

    return () => {
      stopped = true;
      window.clearInterval(ping);
      ws.close();
    };
  }, [sessionId, token]);

  const sendJson = useCallback((obj: unknown) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(obj));
    return true;
  }, []);

  const sendCodeUpdate = useCallback(
    (code: string) => {
      return sendJson({ type: "code_update", payload: { code } });
    },
    [sendJson],
  );

  const sendRunCode = useCallback(() => sendJson({ type: "run_code", payload: {} }), [sendJson]);

  const sendGraphUpdate = useCallback(
    (text: string) => {
      return sendJson({ type: "graph_update", payload: { text } });
    },
    [sendJson],
  );

  const sendTyping = useCallback(
    (active: boolean) => {
      return sendJson({ type: "typing", payload: { active } });
    },
    [sendJson],
  );

  return { connected, error, sendCodeUpdate, sendRunCode, sendGraphUpdate, sendTyping };
}
