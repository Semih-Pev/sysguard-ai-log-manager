import { Controller, Get, Post, Body, Param, Put } from '@nestjs/common';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  async getTickets() {
    return this.ticketsService.getTickets();
  }

  @Post()
  async createTicket(
    @Body('title') title: string,
    @Body('description') description: string,
    @Body('creatorEmail') creatorEmail: string,
  ) {
    return this.ticketsService.createTicket(title, description, creatorEmail || 'user@company.local');
  }

  @Put(':id/status')
  async updateTicketStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.ticketsService.updateTicketStatus(id, status);
  }
}
