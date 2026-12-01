import { storageManager } from './storage/storageManager';

const BUCKET_NAME = 'attachments';

/**
 * Compress an image File/Blob to a JPEG/WebP Data URL as a fallback
 * when Supabase Storage bucket isn't configured or in local mode.
 */
async function compressImageToDataUrl(file: File, maxWidth = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать изображение'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Некорректный формат изображения'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image to Supabase Storage (`attachments` bucket) and returns its public URL.
 * Falls back to a compressed Data URL if Storage isn't available or in local mode.
 */
export async function uploadTaskImage(file: File): Promise<{ url: string; viaStorage: boolean }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Поддерживаются только изображения');
  }

  const supabase = storageManager.getSupabaseClient();
  if (supabase) {
    try {
      const ext = (file.name.split('.').pop() || file.type.split('/')[1] || 'png')
        .replace(/[^a-z0-9]/gi, '')
        .toLowerCase();
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'png'}`;
      const filePath = `screenshots/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (!uploadError) {
        const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, viaStorage: true };
        }
      } else {
        console.warn('[Storage] Fallback to compressed image:', uploadError.message);
      }
    } catch (err) {
      console.warn('[Storage] Upload failed, falling back to compressed image:', err);
    }
  }

  // Fallback: compressed inline image
  const dataUrl = await compressImageToDataUrl(file);
  return { url: dataUrl, viaStorage: false };
}

/**
 * Extract first image File from a ClipboardEvent (Ctrl+V)
 */
export function extractImageFromPaste(e: React.ClipboardEvent): File | null {
  const items = e.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return null;
}
