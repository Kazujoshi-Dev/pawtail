import {Camera, ImagePlus, X} from 'lucide-react';
import React, {useRef, useState} from 'react';

interface AddPhotoSheetProps {
  open: boolean;
  onClose: () => void;
  onSavePhoto: (file: File, caption: string) => Promise<void>;
}

export const AddPhotoSheet: React.FC<AddPhotoSheetProps> = ({open, onClose, onSavePhoto}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleFilePick = (file?: File) => {
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setCaption('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setSaving(true);
    try {
      await onSavePhoto(selectedFile, caption);
      handleClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-3xl border border-[#E4E7E2] bg-white p-5 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#162019]">Dodaj zdjęcie do trasy</h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Anuluj"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#526056] hover:bg-[#F1F3EF]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFilePick(e.target.files?.[0])}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFilePick(e.target.files?.[0])}
        />

        {!previewUrl ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#E4E7E2] bg-[#F7F8F6] p-4 text-sm font-semibold text-[#162019] transition hover:border-[#1B6B4A]"
            >
              <Camera className="h-6 w-6 text-[#1B6B4A]" />
              <span>Zrób zdjęcie</span>
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#E4E7E2] bg-[#F7F8F6] p-4 text-sm font-semibold text-[#162019] transition hover:border-[#1B6B4A]"
            >
              <ImagePlus className="h-6 w-6 text-[#1B6B4A]" />
              <span>Z galerii</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E4E7E2] bg-[#EAECE8]">
              <img src={previewUrl} alt="Podgląd zdjęcia" className="h-full w-full object-cover" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#526056]">
                Opis momentu (opcjonalnie)
              </label>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="np. Przystanek przy stawie w parku"
                maxLength={80}
                className="w-full rounded-xl border border-[#D8DDD5] bg-white px-3.5 py-3 text-sm text-[#162019] focus:border-[#1B6B4A] focus:outline-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewUrl(null);
                }}
                className="min-h-[46px] flex-1 rounded-xl border border-[#D8DDD5] px-4 text-sm font-semibold text-[#162019]"
              >
                Zmień
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] flex-1 rounded-xl bg-[#1B6B4A] px-4 text-sm font-semibold text-white transition hover:bg-[#15543A] disabled:opacity-60"
              >
                {saving ? 'Zapisywanie...' : 'Przypnij do mapy'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
