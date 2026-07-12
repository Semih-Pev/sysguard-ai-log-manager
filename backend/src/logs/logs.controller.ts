import { Controller, Get, Post, Body } from '@nestjs/common';
import { LogsService } from './logs.service';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  async getLogs() {
    return this.logsService.getLogs();
  }

  @Post()
  async createLog(
    @Body('message') message: string,
    @Body('level') level: string,
    @Body('source') source: string,
  ) {
    return this.logsService.ingestLog(message, level || 'ERROR', source || 'External Webhook');
  }

  @Get('simulation')
  async getSimulation() {
    return this.logsService.getSimulationState();
  }

  @Post('simulation')
  async toggleSimulation(@Body('enabled') enabled: boolean) {
    return this.logsService.setSimulationState(enabled);
  }
}
