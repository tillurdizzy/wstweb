import { Injectable } from '@angular/core';

export interface CompressedPhoto {
  file: File;
  fileName: string;
  originalBytes: number;
  compressedBytes: number;
}

@Injectable({
  providedIn: 'root',
})
export class ImageUploadService {
  private readonly maxDimension = 1600;
  private readonly jpegQuality = 0.8;

  async compressForMobileUpload(file: File): Promise<CompressedPhoto> {
    const baseName = this.sanitizeBaseName(file.name);
    const originalBytes = file.size;

    // Skip compression for tiny images or non-raster formats
    if (!file.type.startsWith('image/') || file.size < 250 * 1024) {
      const ext = this.getExtension(file.name, file.type);
      return {
        file,
        fileName: `${Date.now()}-${baseName}.${ext}`,
        originalBytes,
        compressedBytes: file.size,
      };
    }

    try {
      const bitmap = await this.loadImage(file);
      const { width, height } = this.fitDimensions(bitmap.width, bitmap.height);

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas 2D context unavailable');
      }

      ctx.drawImage(bitmap, 0, 0, width, height);
      if ('close' in bitmap && typeof bitmap.close === 'function') {
        bitmap.close();
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/jpeg', this.jpegQuality)
      );

      if (!blob || blob.size >= file.size) {
        const ext = this.getExtension(file.name, file.type);
        return {
          file,
          fileName: `${Date.now()}-${baseName}.${ext}`,
          originalBytes,
          compressedBytes: file.size,
        };
      }

      const fileName = `${Date.now()}-${baseName}.jpg`;
      const compressedFile = new File([blob], fileName, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });

      return {
        file: compressedFile,
        fileName,
        originalBytes,
        compressedBytes: compressedFile.size,
      };
    } catch {
      // Fallback safely to original file if browser cannot decode onto canvas
      const ext = this.getExtension(file.name, file.type);
      return {
        file,
        fileName: `${Date.now()}-${baseName}.${ext}`,
        originalBytes,
        compressedBytes: file.size,
      };
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  private fitDimensions(w: number, h: number): { width: number; height: number } {
    const longest = Math.max(w, h);
    if (longest <= this.maxDimension) {
      return { width: w, height: h };
    }
    const ratio = this.maxDimension / longest;
    return {
      width: Math.max(1, Math.round(w * ratio)),
      height: Math.max(1, Math.round(h * ratio)),
    };
  }

  private loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file);
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  private sanitizeBaseName(name: string): string {
    const withoutExt = name.replace(/\.[^/.]+$/, '');
    const cleaned = withoutExt.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
    return (cleaned || 'photo').slice(0, 40);
  }

  private getExtension(name: string, mime: string): string {
    const match = name.match(/\.([a-zA-Z0-9]+)$/);
    if (match) return match[1].toLowerCase();
    if (mime === 'image/png') return 'png';
    if (mime === 'image/webp') return 'webp';
    return 'jpg';
  }
}
