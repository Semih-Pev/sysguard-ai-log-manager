import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export interface ClassificationResult {
  priority: 'LOW' | 'NORMAL' | 'CRITICAL';
  category: 'Database' | 'Frontend' | 'Backend' | 'Network' | 'User Error';
  explanation: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly lmStudioUrl = process.env.LM_STUDIO_URL || 'http://localhost:1234/v1';
  private readonly modelName = process.env.LM_STUDIO_MODEL || 'meta-llama-3-8b-instruct';

  async classify(text: string): Promise<ClassificationResult> {
    try {
      const prompt = `
Analyze the following system error log or customer support ticket and classify it.
You MUST respond with a JSON object ONLY containing exactly these keys: "priority", "category", and "explanation". Do not wrap the JSON in code blocks.

Allowed Priority values: "LOW", "NORMAL", "CRITICAL"
Allowed Category values: "Database", "Frontend", "Backend", "Network", "User Error"

Text to analyze:
"${text}"

Example Output:
{"priority": "CRITICAL", "category": "Database", "explanation": "Failed database connection attempt. Database is offline or unreachable."}
`;

      const response = await axios.post(
        `${this.lmStudioUrl}/chat/completions`,
        {
          model: this.modelName,
          messages: [
            {
              role: 'system',
              content: 'You are an expert AI operations engineer. You analyze technical support tickets and logs, and return responses strictly in JSON format.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.1,
          response_format: { type: 'json_object' }
        },
        {
          timeout: 4000
        }
      );

      const content = response.data.choices[0].message.content.trim();
      const parsed = JSON.parse(content);

      // Normalize response
      let priority: 'LOW' | 'NORMAL' | 'CRITICAL' = 'NORMAL';
      if (parsed.priority && ['LOW', 'NORMAL', 'CRITICAL'].includes(parsed.priority.toUpperCase())) {
        priority = parsed.priority.toUpperCase() as any;
      }

      let category: 'Database' | 'Frontend' | 'Backend' | 'Network' | 'User Error' = 'Backend';
      const validCategories = ['Database', 'Frontend', 'Backend', 'Network', 'User Error'];
      const matchedCat = validCategories.find(c => c.toLowerCase() === (parsed.category || '').toLowerCase());
      if (matchedCat) {
        category = matchedCat as any;
      }

      const explanation = parsed.explanation || 'No explanation provided.';

      return { priority, category, explanation };
    } catch (error: any) {
      this.logger.warn(`Failed to contact local LLM or parse JSON: ${error.message}. Running rule-based fallback...`);
      return this.fallbackClassify(text);
    }
  }

  private fallbackClassify(text: string): ClassificationResult {
    const lower = text.toLowerCase();
    
    let priority: 'LOW' | 'NORMAL' | 'CRITICAL' = 'NORMAL';
    let category: 'Database' | 'Frontend' | 'Backend' | 'Network' | 'User Error' = 'Backend';
    let explanation = '[Fallback Classifier] ';

    // Category detection
    if (lower.includes('db') || lower.includes('sql') || lower.includes('postgres') || lower.includes('query') || lower.includes('relation') || lower.includes('connection pool') || lower.includes('prisma') || lower.includes('database') || lower.includes('t-sql') || lower.includes('pl/sql')) {
      category = 'Database';
      explanation += 'Identified database related keywords (sql, database, prisma). ';
    } else if (lower.includes('cors') || lower.includes('react') || lower.includes('css') || lower.includes('button') || lower.includes('click') || lower.includes('render') || lower.includes('page') || lower.includes('ui') || lower.includes('frontend') || lower.includes('view') || lower.includes('html')) {
      category = 'Frontend';
      explanation += 'Identified frontend related keywords (ui, react, page). ';
    } else if (lower.includes('network') || lower.includes('api') || lower.includes('socket') || lower.includes('firebase') || lower.includes('fcm') || lower.includes('push') || lower.includes('http') || lower.includes('timeout') || lower.includes('dns') || lower.includes('fetch') || lower.includes('ip')) {
      category = 'Network';
      explanation += 'Identified network/connection related keywords (socket, firebase, timeout, dns). ';
    } else if (lower.includes('password') || lower.includes('login') || lower.includes('permission') || lower.includes('unauthorized') || lower.includes('forbidden') || lower.includes('user input') || lower.includes('invalid') || lower.includes('wrong') || lower.includes('auth')) {
      category = 'User Error';
      explanation += 'Identified authentication or user-input related keywords. ';
    } else {
      category = 'Backend';
      explanation += 'Defaulted to Backend; no specific keyword matches found. ';
    }

    // Priority detection
    if (lower.includes('fatal') || lower.includes('critical') || lower.includes('down') || lower.includes('out of memory') || lower.includes('crash') || lower.includes('broken') || lower.includes('corrupted') || lower.includes('security') || lower.includes('hack') || lower.includes('unreachable')) {
      priority = 'CRITICAL';
      explanation += 'Priority elevated to CRITICAL due to severe keywords.';
    } else if (lower.includes('slow') || lower.includes('warning') || lower.includes('missing') || lower.includes('bug') || lower.includes('error')) {
      priority = 'NORMAL';
      explanation += 'Priority set to NORMAL due to standard error/warning terms.';
    } else {
      priority = 'LOW';
      explanation += 'Priority set to LOW as it appears to be a minor log/inquiry.';
    }

    return { priority, category, explanation };
  }

  async checkLlmConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.lmStudioUrl}/models`, { timeout: 1000 });
      return response.status === 200;
    } catch {
      return false;
    }
  }
}
