import { Settings } from './types';

export class ObsidianClient {
  private apiUrl: string;
  private apiToken: string;

  constructor(settings: Settings) {
    this.apiUrl = settings.obsidianApiUrl.replace(/\/$/, '');
    this.apiToken = settings.obsidianApiToken;
  }

  private getHeaders(contentType?: string): Record<string, string> {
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
      const response = await fetch(`${this.apiUrl}/`, {
        headers: this.getHeaders(),
      });
      if (response.ok) return { ok: true };
      return { ok: false, error: `HTTP ${response.status}` };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  async writeNote(path: string, content: string): Promise<void> {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    const response = await fetch(`${this.apiUrl}/vault/${cleanPath}`, {
      method: 'PUT',
      headers: this.getHeaders('text/markdown'),
      body: content,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to write note (${response.status}): ${error}`);
    }
  }

  async uploadImage(path: string, imageData: ArrayBuffer, mimeType: string): Promise<void> {
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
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
