import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';

@Injectable()
@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
    // Send a welcome message or immediate stats
    client.emit('connection_success', { status: 'connected' });
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  sendLogUpdate(log: any) {
    if (this.server) {
      this.server.emit('log_update', log);
    }
  }

  sendTicketUpdate(ticket: any) {
    if (this.server) {
      this.server.emit('ticket_update', ticket);
    }
  }

  sendNotificationUpdate(notification: any) {
    if (this.server) {
      this.server.emit('notification_update', notification);
    }
  }
}
