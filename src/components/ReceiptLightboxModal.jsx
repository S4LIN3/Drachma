import React, { useEffect } from 'react';
import { X, Download } from 'lucide-react';

export const ReceiptLightboxModal = ({ isOpen, imageSrc, title = 'Receipt Attachment', onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !imageSrc) return null;

  const isSafeDataUri = typeof imageSrc === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(imageSrc.trim());
  const isSafeHttpUri = typeof imageSrc === 'string' && /^https?:\/\//i.test(imageSrc.trim());
  const isSafeImage = isSafeDataUri || isSafeHttpUri;

  const handleDownload = () => {
    if (!isSafeImage) {
      console.warn('Blocked download of untrusted image source scheme');
      return;
    }
    const a = document.createElement('a');
    a.href = imageSrc;
    a.download = `receipt_${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 animate-fade-in-scale">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-w-3xl w-full flex flex-col items-center"
      >
        <div className="w-full flex items-center justify-between p-2 text-white mb-2">
          <span className="text-xs font-semibold">{title}</span>
          <div className="flex items-center gap-1.5">
            {isSafeImage && (
              <button
                type="button"
                onClick={handleDownload}
                title="Download Receipt"
                aria-label="Download Receipt"
                className="p-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-white transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close"
              aria-label="Close"
              className="p-1.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[80vh] overflow-auto rounded-lg border border-neutral-700 bg-neutral-900 flex items-center justify-center p-2">
          {isSafeImage ? (
            <img
              src={imageSrc}
              alt={title}
              className="max-h-[75vh] w-auto max-w-full object-contain rounded"
            />
          ) : (
            <p className="text-xs text-neutral-300 px-4 py-8">
              Blocked untrusted receipt attachment format.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
