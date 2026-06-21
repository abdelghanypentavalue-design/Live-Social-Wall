import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { logger } from '../lib/logger.js';

interface RoomClient {
  ws: WebSocket;
  eventId: string;
  clientId: string;
}

export class RealtimeService {
  private wss: WebSocketServer | null = null;
  private rooms: Map<string, Set<RoomClient>> = new Map();

  initialize(server: Server): void {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws, req) => {
      const url = new URL(req.url || '', `http://${req.headers.host}`);
      const eventId = url.searchParams.get('eventId');
      const clientId = url.searchParams.get('clientId') || crypto.randomUUID();

      if (!eventId) {
        ws.close(4000, 'eventId required');
        return;
      }

      const roomClient: RoomClient = { ws, eventId, clientId };
      this.joinRoom(eventId, roomClient);

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(roomClient, message);
        } catch {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      ws.on('close', () => {
        this.leaveRoom(eventId, roomClient);
      });

      ws.send(JSON.stringify({ type: 'connected', eventId, clientId }));
      logger.debug('WebSocket client connected', { eventId, clientId });
    });

    logger.info('WebSocket server initialized on /ws');
  }

  private joinRoom(eventId: string, client: RoomClient): void {
    if (!this.rooms.has(eventId)) {
      this.rooms.set(eventId, new Set());
    }
    this.rooms.get(eventId)!.add(client);
  }

  private leaveRoom(eventId: string, client: RoomClient): void {
    const room = this.rooms.get(eventId);
    if (room) {
      room.delete(client);
      if (room.size === 0) this.rooms.delete(eventId);
    }
  }

  private handleMessage(client: RoomClient, message: { type: string; payload?: unknown }): void {
    switch (message.type) {
      case 'ping':
        client.ws.send(JSON.stringify({ type: 'pong' }));
        break;
      case 'subscribe':
        // Already subscribed via connection
        break;
      default:
        client.ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  broadcastToRoom(eventId: string, message: { type: string; payload: unknown }): void {
    const room = this.rooms.get(eventId);
    if (!room) return;

    const data = JSON.stringify(message);
    for (const client of room) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(data);
      }
    }
  }

  notifyNewContent(eventId: string, submission: unknown): void {
    this.broadcastToRoom(eventId, { type: 'new_content', payload: submission });
  }

  notifyContentUpdate(eventId: string, submission: unknown): void {
    this.broadcastToRoom(eventId, { type: 'content_update', payload: submission });
  }

  getRoomStats(): { totalRooms: number; totalConnections: number } {
    let totalConnections = 0;
    for (const room of this.rooms.values()) {
      totalConnections += room.size;
    }
    return { totalRooms: this.rooms.size, totalConnections };
  }
}

export const realtimeService = new RealtimeService();
