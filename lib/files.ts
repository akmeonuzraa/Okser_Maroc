/**
 * File validation for uploads (CV + photo).
 * Kept outside the Zod schema so messages stay specific and human-readable.
 */

// 4 MB: Vercel caps request bodies at 4.5 MB, so a 5 MB CV would be
// rejected by the platform before it ever reaches this check.
export const CV_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB

const CV_TYPES: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'Word',
};

const PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WEBP',
};

export type FileLike = {
  size: number;
  type: string;
  name: string;
};

function isFile(value: unknown): value is FileLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'size' in value &&
    'type' in value &&
    'name' in value
  );
}

export type FileErrors = Record<string, string>;

/**
 * Validates the optional/required upload fields.
 * `photo` may be absent; `cv` is required for a job application.
 */
export function validateFiles(
  cv: unknown,
  photo: unknown,
): { errors: FileErrors; cv?: FileLike; photo?: FileLike } {
  const errors: FileErrors = {};
  let cvFile: FileLike | undefined;
  let photoFile: FileLike | undefined;

  if (!isFile(cv) || cv.size === 0) {
    errors.cv = 'Joignez votre CV (PDF ou Word, 4 Mo maximum).';
  } else if (cv.size > CV_MAX_BYTES) {
    errors.cv = 'CV trop lourd : 4 Mo maximum.';
  } else if (!CV_TYPES[cv.type]) {
    errors.cv = 'Format de CV non accepté : PDF ou Word uniquement.';
  } else {
    cvFile = cv;
  }

  if (isFile(photo) && photo.size > 0) {
    if (photo.size > PHOTO_MAX_BYTES) {
      errors.photo = 'Photo trop lourde : 2 Mo maximum.';
    } else if (!PHOTO_TYPES[photo.type]) {
      errors.photo = 'Format de photo non accepté : JPEG, PNG ou WEBP.';
    } else {
      photoFile = photo;
    }
  }

  return { errors, cv: cvFile, photo: photoFile };
}

/**
 * Optional attachment for the candidate message form ("CV + Photo").
 * Absent/empty is fine (the field is not required); a file that IS present
 * must be a CV or photo within the 4 MB request budget.
 */
export function validateMessageFile(file: unknown): {
  errors: FileErrors;
  file?: FileLike;
} {
  if (!isFile(file) || file.size === 0) return { errors: {} };
  if (file.size > CV_MAX_BYTES) {
    return { errors: { cv: 'Fichier trop lourd : 4 Mo maximum.' } };
  }
  if (!CV_TYPES[file.type] && !PHOTO_TYPES[file.type]) {
    return {
      errors: { cv: 'Format non accepté : PDF, Word, JPEG, PNG ou WEBP.' },
    };
  }
  return { errors: {}, file };
}

/** Sanitises a filename for use as a storage object key. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'file';
  const cleaned = base
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(-80);
  return cleaned || 'file';
}

/** 'curriculum-vite.pdf' → 'cv_<timestamp>_curriculum-vite.pdf' */
export function storageKey(
  applicationId: string,
  prefix: 'cv' | 'photo',
  name: string,
): string {
  return `${applicationId}/${prefix}_${Date.now()}_${safeFileName(name)}`;
}
