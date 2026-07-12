import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppGateway } from '../gateway/app.gateway';

@Injectable()
export class LogsService implements OnModuleInit {
  private readonly logger = new Logger(LogsService.name);
  private simulationInterval: NodeJS.Timeout | null = null;
  private isSimulationEnabled = true;

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly notificationsService: NotificationsService,
    private readonly gateway: AppGateway,
  ) {}

  onModuleInit() {
    this.startSimulation();
  }

  startSimulation() {
    if (this.simulationInterval) return;
    this.logger.log('Background system log simulation started.');
    
    const mockLogs = [
      { message: 'Database connection failed: Timeout connecting to SQL database instance.', source: 'ERP Sync Service', level: 'ERROR' },
      { message: 'Authentication failed for user admin: Token signature verification expired.', source: 'Auth Service', level: 'WARNING' },
      { message: 'Payment gateway API request failed: CORS policy blocking requests from localhost.', source: 'Checkout Service', level: 'ERROR' },
      { message: 'DNS resolution failure: Could not reach auth0.com gateway.', source: 'Identity Gateway', level: 'ERROR' },
      { message: 'Uncaught TypeError: Cannot read properties of undefined (reading "map") at dashboard.tsx', source: 'Web Frontend Client', level: 'ERROR' },
      { message: 'File upload failed: Disk quota exceeded on file storage server /var/www/uploads.', source: 'Media Storage System', level: 'ERROR' },
      { message: 'Slow query execution: SELECT * FROM audit_logs ORDER BY id DESC (took 4500ms).', source: 'Database Audit Module', level: 'WARNING' },
    ];

    this.simulationInterval = setInterval(async () => {
      if (!this.isSimulationEnabled) return;
      const logTemplate = mockLogs[Math.floor(Math.random() * mockLogs.length)];
      this.logger.log(`[Simulation] Simulating background log from: ${logTemplate.source}`);
      await this.ingestLog(logTemplate.message, logTemplate.level, logTemplate.source);
    }, 20000); // run every 20 seconds
  }

  stopSimulation() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
      this.logger.log('Background system log simulation stopped.');
    }
  }

  setSimulationState(enabled: boolean) {
    this.isSimulationEnabled = enabled;
    if (enabled) {
      this.startSimulation();
    } else {
      this.stopSimulation();
    }
    return { simulationEnabled: this.isSimulationEnabled };
  }

  getSimulationState() {
    return { simulationEnabled: this.isSimulationEnabled };
  }

  async getLogs() {
    return this.prisma.log.findMany({
      orderBy: { timestamp: 'desc' },
      take: 50,
    });
  }

  async ingestLog(message: string, level: string, source: string) {
    const log = await this.prisma.log.create({
      data: {
        message,
        level,
        source,
        status: 'PENDING',
      },
    });

    this.gateway.sendLogUpdate(log);
    
    // Process AI analysis asynchronously
    this.processLogAnalysis(log.id);

    return log;
  }

  private async processLogAnalysis(logId: string) {
    try {
      const log = await this.prisma.log.findUnique({ where: { id: logId } });
      if (!log) return;

      const aiAnalysis = await this.aiService.classify(`[Source: ${log.source}] ${log.message}`);

      const updatedLog = await this.prisma.log.update({
        where: { id: log.id },
        data: {
          status: 'ANALYZED',
          priority: aiAnalysis.priority,
          category: aiAnalysis.category,
          aiExplanation: aiAnalysis.explanation,
        },
      });

      this.gateway.sendLogUpdate(updatedLog);

      if (aiAnalysis.priority === 'CRITICAL') {
        const title = `🚨 [Critical - ${aiAnalysis.category}] Alert from ${log.source}`;
        const body = aiAnalysis.explanation;
        await this.notificationsService.sendNotification(title, body, { logId: log.id });
      }
    } catch (err: any) {
      this.logger.error(`Error processing AI analysis for log ${logId}: ${err.message}`);
    }
  }
}
