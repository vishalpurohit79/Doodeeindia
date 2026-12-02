/* ============================================================
   IMAGE UPLOAD HELPERS (Multi-photo + Supabase Storage ready)
   ============================================================ */

export const MAX_IMAGE_DIMENSION = 800; // longest side, in pixels, after resizing
export const MAX_IMAGE_BYTES = 700 * 1024; // ~700KB ceiling per image, after compression
export const JPEG_QUALITY = 0.8;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function fileToOptimizedImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject('No file was selected.');
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      reject('Please choose a valid JPG, PNG, or WEBP image file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject('That file is over 15 MB. Please select a smaller image first.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject("Couldn't read that file. Please try again.");
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject("Couldn't open that image. The file may be corrupted.");
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > height && width > MAX_IMAGE_DIMENSION) {
            height = Math.round(height * (MAX_IMAGE_DIMENSION / width));
            width = MAX_IMAGE_DIMENSION;
          } else if (height > MAX_IMAGE_DIMENSION) {
            width = Math.round(width * (MAX_IMAGE_DIMENSION / height));
            height = MAX_IMAGE_DIMENSION;
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          const approxBytes = Math.round((dataUrl.length - 'data:image/jpeg;base64,'.length) * 0.75);

          if (approxBytes > MAX_IMAGE_BYTES) {
            reject(
              `Image "${file.name}" is still too large after compression (~${Math.round(approxBytes / 1024)} KB). Please choose a smaller photo.`
            );
            return;
          }

          canvas.toBlob(
            (blob) => {
              resolve({
                dataUrl,
                blob,
                sizeKB: Math.round(approxBytes / 1024),
              });
            },
            'image/jpeg',
            JPEG_QUALITY
          );
        } catch {
          reject('Something went wrong processing that image.');
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function fileToOptimizedDataURL(file) {
  const res = await fileToOptimizedImage(file);
  return res.dataUrl;
}

export function estimateDataURLSizeKB(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return 0;
  const base64Part = dataUrl.split(',')[1] || '';
  return Math.round((base64Part.length * 0.75) / 1024);
}
