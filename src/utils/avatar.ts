const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

export const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
export const PROFILE_PHOTO_TARGET_PX = 400;
export const PROFILE_PHOTO_JPEG_QUALITY = 0.78;

export function getInitials(nombre: string): string {
  const words = nombre
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'EM';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function validateProfilePhotoFile(
  file: Pick<File, 'type' | 'size' | 'name'>,
): string | null {
  const mime = (file.type || '').trim().toLowerCase();
  const ext = (file.name || '').split('.').pop()?.toLowerCase() ?? '';

  const mimeValid = mime ? ALLOWED_MIME_TYPES.has(mime) : ALLOWED_EXTENSIONS.has(ext);
  if (!mimeValid) {
    return 'Formato no compatible. Selecciona una imagen JPG, PNG o WEBP.';
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return 'El archivo seleccionado está vacío.';
  }

  if (file.size > MAX_PROFILE_PHOTO_BYTES) {
    return 'La imagen supera el tamaño máximo de 5 MB.';
  }

  return null;
}

export function computeCenterSquareCrop(
  width: number,
  height: number,
): { sx: number; sy: number; size: number } {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const size = Math.min(safeWidth, safeHeight);
  const sx = Math.floor((safeWidth - size) / 2);
  const sy = Math.floor((safeHeight - size) / 2);
  return { sx, sy, size };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

export async function cropAndResizeProfilePhoto(
  file: File,
): Promise<{ blob: Blob; dataUrl: string }> {
  const img = await loadImageFromFile(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const { sx, sy, size } = computeCenterSquareCrop(width, height);

  const canvas = document.createElement('canvas');
  canvas.width = PROFILE_PHOTO_TARGET_PX;
  canvas.height = PROFILE_PHOTO_TARGET_PX;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No fue posible procesar la imagen en este navegador.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PROFILE_PHOTO_TARGET_PX, PROFILE_PHOTO_TARGET_PX);
  ctx.drawImage(
    img,
    sx,
    sy,
    size,
    size,
    0,
    0,
    PROFILE_PHOTO_TARGET_PX,
    PROFILE_PHOTO_TARGET_PX,
  );

  const dataUrl = canvas.toDataURL('image/jpeg', PROFILE_PHOTO_JPEG_QUALITY);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('No se pudo generar la vista previa de la foto.'));
        }
      },
      'image/jpeg',
      PROFILE_PHOTO_JPEG_QUALITY,
    );
  });

  return { blob, dataUrl };
}
