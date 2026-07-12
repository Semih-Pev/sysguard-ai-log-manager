import { Controller, Get } from '@nestjs/common';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('status')
  async getStatus() {
    const connected = await this.aiService.checkLlmConnection();
    return {
      status: connected ? 'connected' : 'disconnected',
      url: process.env.LM_STUDIO_URL || 'http://localhost:1234/v1',
      model: process.env.LM_STUDIO_MODEL || 'meta-llama-3-8b-instruct',
    };
  }
}
