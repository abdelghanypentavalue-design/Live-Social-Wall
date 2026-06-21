import { useEffect, useRef, useCallback, useState } from 'react';

interface WebSocketMessage {
  type: string;
  payload?: unknown;
  eventId?: string;
}

export function useEventWebSocket(eventId: string | undefined) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const handlersRef = useRef<Map<string, (payload: unknown) => void>>(new Map());

  const on = useCallback((type: string, handler: (payload: unknown) => void) => {
    handlersRef.current.set(type, handler);
    return () => handlersRef.current.delete(type);
  }, []);

  useEffect(() => {
    if (!eventId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '') || window.location.host;
    const ws = new WebSocket(`${protocol}//${host}/ws?eventId=${eventId}`);

    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        setLastMessage(message);
        const handler = handlersRef.current.get(message.type);
        if (handler && message.payload) handler(message.payload);
      } catch {
        // ignore parse errors
      }
    };

    const pingInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000);

    wsRef.current = ws;

    return () => {
      clearInterval(pingInterval);
      ws.close();
    };
  }, [eventId]);

  return { connected, lastMessage, on };
}
