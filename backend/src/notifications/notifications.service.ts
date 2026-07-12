import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { initializeApp, cert, App } from 'firebase-admin/app';
import { getMessaging, Message } from 'firebase-admin/messaging';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { AppGateway } from '../gateway/app.gateway';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name);
  private firebaseApp: App | null = null;
  private isMockMode = true;

  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: AppGateway,
  ) {}

  onModuleInit() {
    const credPath = process.env.FIREBASE_CREDENTIALS_PATH;
    if (credPath && fs.existsSync(credPath)) {
      try {
        const serviceAccount = JSON.parse(fs.readFileSync(credPath, 'utf8'));
        this.firebaseApp = initializeApp({
          credential: cert(serviceAccount),
        });
        this.isMockMode = false;
        this.logger.log('Firebase Admin SDK initialized successfully.');
      } catch (err: any) {
        this.logger.error(`Failed to initialize Firebase: ${err.message}. Running in Mock Mode.`);
      }
    } else {
      this.logger.warn('FIREBASE_CREDENTIALS_PATH not configured or file not found. Running in Mock Mode.');
    }
  }

  async sendNotification(title: string, body: string, options: { ticketId?: string; logId?: string } = {}) {
    // Save to database
    const notification = await this.prisma.notification.create({
      data: {
        title,
        body,
        status: 'PENDING',
        ticketId: options.ticketId,
        logId: options.logId,
      },
    });

    if (this.isMockMode) {
      this.logger.log(`[MOCK FCM] Title: "${title}" | Body: "${body}"`);
      // Update with mock success
      const updated = await this.prisma.notification.update({
        where: { id: notification.id },
        data: { status: 'SENT' },
      });
      // Stream to WebSocket client
      this.gateway.sendNotificationUpdate(updated);
      return updated;
    } else {
      try {
        const message: Message = {
          notification: {
            title,
            body,
          },
          topic: 'sysguard-alerts',
          data: {
            ticketId: options.ticketId || '',
            logId: options.logId || '',
          },
        };

        const response = await getMessaging().send(message);
        this.logger.log(`Successfully sent message to Firebase: ${response}`);

        const updated = await this.prisma.notification.update({
          where: { id: notification.id },
          data: { status: 'SENT' },
        });
        this.gateway.sendNotificationUpdate(updated);
        return updated;
      } catch (err: any) {
        this.logger.error(`FCM sending failed: ${err.message}`);
        const updated = await this.prisma.notification.update({
          where: { id: notification.id },
          data: { status: 'FAILED', error: err.message },
        });
        this.gateway.sendNotificationUpdate(updated);
        return updated;
      }
    }
  }

  async getNotifications() {
    return this.prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
