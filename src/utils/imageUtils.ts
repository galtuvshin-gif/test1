const MAX_PHOTO_DIMENSION = 960;
const PHOTO_JPEG_QUALITY = 0.82;

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Зөвхөн зураг (JPG, PNG, WEBP) файл сонгоно уу.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Зургийг уншихад алдаа гарлаа.'));
      image.src = objectUrl;
    });

    let { width, height } = img;
    if (width > MAX_PHOTO_DIMENSION || height > MAX_PHOTO_DIMENSION) {
      if (width >= height) {
        height = Math.round((height * MAX_PHOTO_DIMENSION) / width);
        width = MAX_PHOTO_DIMENSION;
      } else {
        width = Math.round((width * MAX_PHOTO_DIMENSION) / height);
        height = MAX_PHOTO_DIMENSION;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Зураг боловсруулах боломжгүй байна.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', PHOTO_JPEG_QUALITY);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageFiles(files: FileList | File[]): Promise<string[]> {
  const list = Array.from(files);
  if (list.length === 0) return [];
  return Promise.all(list.map(compressImageFile));
}

export interface AssetPhotoHolder {
  photoDataUrl?: string;
  photoDataUrl2?: string;
  photos?: string[];
}

export function getNormalizedAssetPhotos(
  item?: AssetPhotoHolder | null
): string[] {
  if (!item) return [];
  const merged: string[] = [];
  const seen = new Set<string>();
  const add = (url?: string) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    merged.push(url);
  };
  if (Array.isArray(item.photos)) {
    for (const p of item.photos) add(p);
  }
  add(item.photoDataUrl);
  add(item.photoDataUrl2);
  return merged;
}

export function withSyncedPhotoFields<T extends AssetPhotoHolder>(
  item: T,
  nextPhotos: string[]
): T {
  const cleaned = nextPhotos.filter(Boolean);
  return {
    ...item,
    photos: cleaned.length > 0 ? cleaned : undefined,
    photoDataUrl: cleaned[0],
    photoDataUrl2: cleaned[1],
  };
}
