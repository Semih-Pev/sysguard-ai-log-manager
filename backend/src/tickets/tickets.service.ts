import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppGateway } from '../gateway/app.gateway';

@Injectable()
export class TicketsService {
  private readonly logger = new Logger(TicketsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly notificationsService: NotificationsService,
    private readonly gateway: AppGateway,
  ) {}

  async getTickets() {
    return this.prisma.ticket.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async createTicket(title: string, description: string, creatorEmail: string) {
    const ticket = await this.prisma.ticket.create({
      data: {
        title,
        description,
        creatorEmail,
        status: 'OPEN',
        priority: 'LOW',
        category: 'OTHER',
      },
    });

    this.gateway.sendTicketUpdate(ticket);
    
    // Asynchronous AI categorization
    this.processTicketAnalysis(ticket.id);

    return ticket;
  }

  private async processTicketAnalysis(ticketId: string) {
    try {
      const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
      if (!ticket) return;

      const aiAnalysis = await this.aiService.classify(`[Title: ${ticket.title}] ${ticket.description}`);

      const updatedTicket = await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          priority: aiAnalysis.priority,
          category: aiAnalysis.category,
          aiExplanation: aiAnalysis.explanation,
        },
      });

      this.gateway.sendTicketUpdate(updatedTicket);

      if (aiAnalysis.priority === 'CRITICAL') {
        const notifTitle = `🚨 CRITICAL Ticket: ${ticket.title}`;
        const notifBody = `[${aiAnalysis.category}] ${aiAnalysis.explanation}`;
        await this.notificationsService.sendNotification(notifTitle, notifBody, { ticketId: ticket.id });
      }
    } catch (err: any) {
      this.logger.error(`Error processing AI classification for ticket ${ticketId}: ${err.message}`);
    }
  }

  async updateTicketStatus(ticketId: string, status: string) {
    const updated = await this.prisma.ticket.update({
      where: { id: ticketId },
      data: { status },
    });
    this.gateway.sendTicketUpdate(updated);
    return updated;
  }
}
