import { io, type Socket } from 'socket.io-client';
import { API_URL } from '../api/projects';

export type StreamStatus = 'unavailable' | 'disconnected' | 'connecting' | 'connected' | 'error';

export interface ProjectStreamHandlers {
  onStatus: (status: StreamStatus, message?: string) => void;
  onTelemetry: (event: unknown) => void;
  onThreat: (event: unknown) => void;
}

export type SessionTokenProvider = (options?: { skipCache?: boolean }) => Promise<string | null>;

export interface ProjectStreamService {
  connect(projectId: string, getToken: SessionTokenProvider, handlers: ProjectStreamHandlers): () => void;
}

export const projectStreamService: ProjectStreamService = {
  connect(projectId, getToken, handlers) {
    let disposed = false;
    let socket: Socket;
    handlers.onStatus('connecting', 'Authenticating the live monitor with your Clerk session.');

    socket = io(API_URL, {
      path: '/v1/stream',
      transports: ['websocket'],
      auth: (callback) => {
        void getToken({ skipCache: true }).then((sessionToken) => {
          if (disposed) return;
          callback(sessionToken ? { sessionToken, projectId } : { projectId });
        }).catch(() => {
          if (!disposed) callback({ projectId });
        });
      }
    });

    socket.on('connect', () => handlers.onStatus('connected', 'Live telemetry is connected.'));
    socket.on('disconnect', (reason) => {
      if (!disposed) handlers.onStatus('disconnected', `Live monitor disconnected: ${reason}.`);
    });
    socket.on('connect_error', (error: Error) => {
      if (!disposed) handlers.onStatus('error', error.message || 'Could not authenticate the live monitor.');
    });
    socket.on('telemetry_update', handlers.onTelemetry);
    socket.on('threat_alert', handlers.onThreat);

    return () => {
      disposed = true;
      socket.disconnect();
    };
  }
};
