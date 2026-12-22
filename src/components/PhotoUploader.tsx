import React, { useRef, useState } from 'react';
import {
  checkPhotoFile,
  GOOD_PHOTO_PX,
  isPhotoUploadConfigured,
  MAX_PHOTO_MB,
  MAX_PHOTOS,
  uploadPhoto,
} from '../lib/photos';

interface Props {
  photos: string[];
  onAdd: (urls: string[]) => void;
  onReplace: (urls: string[]) => void;
  onBusyChange: (busy: boolean) => void;
}

export const PhotoUploader: React.FC<Props> = ({ photos, onAdd, onReplace, onBusyChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const [progress, setProgress] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const room = MAX_PHOTOS - photos.length;

  const handleFiles = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (!files.length || busyRef.current) return;
    const problems: string[] = [];
    const good = files.filter((f) => {
      const problem = checkPhotoFile(f);
      if (problem) problems.push(problem);
      return !problem;
    });
    if (good.length > room) {
      problems.push(`Only ${MAX_PHOTOS} photos fit, so ${good.length - room} got skipped.`);
    }
    const queue = good.slice(0, Math.max(0, room));
    busyRef.current = true;
    onBusyChange(true);
    const done: string[] = [];
    for (const [i, file] of queue.entries()) {
      setProgress(`Uploading ${i + 1} of ${queue.length}…`);
      try {
        const { url, longestSide } = await uploadPhoto(file);
        done.push(url);
        if (longestSide && longestSide < GOOD_PHOTO_PX) {
          problems.push(`"${file.name}" is a bit small (${longestSide}px). ${GOOD_PHOTO_PX}px or more is safer.`);
        }
      } catch (err) {
        problems.push((err as Error).message);
      }
    }
    if (done.length) onAdd(done);
    setNotes(problems);
    setProgress('');
    busyRef.current = false;
    onBusyChange(false);
  };

  return (
    <div className="space-y-2">
      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {photos.map((url, i) => (
            <div key={url} className="rounded-lg overflow-hidden border border-white/10 bg-[#161d2e]">
              <img src={url} alt={`Product photo ${i + 1}`} className="w-full h-24 object-contain bg-white" />
              <div className="flex items-center justify-between px-2 py-1.5 text-[0.65rem]">
                {i === 0 ? (
                  <span className="text-[#c9a84c] font-semibold">Main photo</span>
                ) : (
                  <button
                    type="button"
                    disabled={!!progress}
                    onClick={() => onReplace([url, ...photos.filter((p) => p !== url)])}
                    className="text-[#a8aab8] hover:text-[#c9a84c] bg-transparent border-none p-0 cursor-pointer"
                  >
                    Make main
                  </button>
                )}
                <button
                  type="button"
                  disabled={!!progress}
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => onReplace(photos.filter((p) => p !== url))}
                  className="text-[#7a7d8a] hover:text-[#f56565] bg-transparent border-none p-0 cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isPhotoUploadConfigured && room > 0 && (
        <button
          type="button"
          disabled={!!progress}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`w-full rounded-lg border border-dashed px-3 py-4 text-xs cursor-pointer disabled:cursor-wait text-[#a8aab8] ${
            dragging ? 'border-[#c9a84c] bg-[#c9a84c]/10' : 'border-white/20 bg-[#161d2e] hover:border-[#c9a84c]/50'
          }`}
        >
          {progress || `Add photos (${photos.length}/${MAX_PHOTOS})`}
          <span className="block text-[0.65rem] text-[#7a7d8a] mt-0.5">
            Click or drop them here. JPG, PNG, WebP or HEIC, up to {MAX_PHOTO_MB} MB each.
          </span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        className="hidden"
        onChange={(e) => {
          // handleFiles copies the list before the input is cleared.
          void handleFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <div role="status" className="space-y-0.5">
        {notes.map((n, i) => (
          <div key={i} className="text-[0.65rem] text-[#f6a623]">
            {n}
          </div>
        ))}
      </div>
    </div>
  );
};
