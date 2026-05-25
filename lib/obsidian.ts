import { Settings } from './types';

export class ObsidianClient {
  private apiUrl: string;
  private apiToken: string;

  constructor(settings: Settings) {
    this.apiUrl = settings.obsidianApiUrl.replace(/\/$/, '');
    this.apiToken = settings.obsidianApiToken;
  }

  private getHeaders(contentType?: string): Record<string, string> {
    // HTTP headers must be ISO-8859-1. Warn early if token has non-Latin chars.
    if (/[^\x00-\xFF]/.test(this.apiToken)) {
      throw new Error(
        'API Token contains non-ASCII characters. Please re-copy your Obsidian Local REST API token (Settings → Local REST API → API Key).'
      );
    }
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiToken}`,
    };
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    return headers;
  }

  async checkConnection(): Promise<{ ok: boolean; error?: string }> {
    try {
      const response = await fetch(`${this.apiUrl}/vault/`, {
        headers: this.getHeaders(),
      });
      if (response.ok) return { ok: true };
      return { ok: false, error: `HTTP ${response.status}` };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Connection failed';
      // Self-signed cert hint
      if (msg.includes('certificate') || msg.includes('SSL') || msg.includes('CERT_') || msg.includes('net::ERR_')) {
        return {
          ok: false,
          error: `${msg} — If using HTTPS with a self-signed cert, visit ${this.apiUrl} in your browser first and accept the certificate.`,
        };
      }
      return { ok: false, error: msg };
    }
  }

  async writeNote(path: string, content: string): Promise<void> {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    try {
      const response = await fetch(`${this.apiUrl}/vault/${cleanPath}`, {
        method: 'PUT',
        headers: this.getHeaders('text/markdown'),
        body: content,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to write note (${response.status}): ${error}`);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'Failed to fetch' || msg.includes('net::ERR_') || msg.includes('certificate')) {
        throw new Error(
          `Cannot reach Obsidian API at ${this.apiUrl}. ` +
          `Please verify: 1) Obsidian is running, 2) Local REST API plugin is enabled, ` +
          `3) URL matches plugin settings (default: http://127.0.0.1:27123). ` +
          `If using HTTPS self-signed cert, visit ${this.apiUrl} in browser first and accept the certificate.`
        );
      }
      throw error;
    }
  }

  async uploadImage(path: string, imageData: ArrayBuffer, mimeType: string): Promise<void> {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    try {
      const response = await fetch(`${this.apiUrl}/vault/${cleanPath}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          'Content-Type': mimeType,
        },
        body: imageData,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to upload image (${response.status}): ${error}`);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'Failed to fetch' || msg.includes('net::ERR_') || msg.includes('certificate')) {
        throw new Error(
          `Cannot reach Obsidian API at ${this.apiUrl}. ` +
          `Check URL is http://127.0.0.1:27123 and cert is accepted in browser.`
        );
      }
      throw error;
    }
  }

  async downloadAndUploadImage(
    imageUrl: string,
    savePath: string
  ): Promise<boolean> {
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) return false;

      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      const mimeType = blob.type || 'image/jpeg';

      await this.uploadImage(savePath, arrayBuffer, mimeType);
      return true;
    } catch {
      return false;
    }
  }
}
