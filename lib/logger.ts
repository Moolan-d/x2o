import { LogEntry } from './types';

export class PipelineLogger {
  private logs: LogEntry[] = [];

  info(step: string, message: string) {
    this.logs.push({ time: new Date().toISOString(), level: 'info', step, message });
  }

  warn(step: string, message: string) {
    this.logs.push({ time: new Date().toISOString(), level: 'warn', step, message });
  }

  error(step: string, message: string) {
    this.logs.push({ time: new Date().toISOString(), level: 'error', step, message });
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }
}
