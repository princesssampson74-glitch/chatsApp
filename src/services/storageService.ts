import { apiFetch } from '../lib/apiClient';
import { isSupabaseActive, supabase } from '../lib/supabase';

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const storageService = {
  async uploadFile(
    bucket: 'avatars' | 'media' | 'voice',
    file: File,
    ownerId: string
  ): Promise<{ url: string; size: number; mimeType: string }> {
    if (file.size > 25 * 1024 * 1024) {
      throw new Error('File exceeds 25MB maximum limit');
    }

    if (isSupabaseActive() && supabase) {
      const ext = file.name.split('.').pop() || 'bin';
      const storagePath = `${ownerId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(storagePath, file, {
        upsert: true,
        contentType: file.type,
      });
      if (error) throw new Error(error.message);

      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(storagePath);
      return {
        url: urlData.publicUrl,
        size: file.size,
        mimeType: file.type,
      };
    }

    const dataUrl = await fileToDataUrl(file);
    return apiFetch<{ url: string; size: number; mimeType: string }>('/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        dataUrl,
        fileName: file.name,
        mimeType: file.type,
      }),
    });
  },
};
