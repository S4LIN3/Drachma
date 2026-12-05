import React from 'react';
import { Download } from 'lucide-react';
import { Modal, Button } from './ui';

export const ReceiptLightboxModal = ({
  isOpen,
  imageSrc,
  title = 'Receipt attachment',
  onClose,
}) => {
  const isSafeDataUri =
    typeof imageSrc === 'string' &&
    /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(imageSrc.trim());
  const isSafeHttpUri =
    typeof imageSrc === 'string' && /^https?:\/\//i.test(imageSrc.trim());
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
    <Modal
      isOpen={isOpen && !!imageSrc}
      onClose={onClose}
      title={title}
      size="lg"
      showCloseX
      footer={
        isSafeImage ? (
          <Button variant="secondary" onClick={handleDownload}>
            <Download size={16} strokeWidth={1.75} />
            <span>Download</span>
          </Button>
        ) : null
      }
    >
      <div className="flex items-center justify-center rounded-sm bg-sunken p-4">
        {isSafeImage ? (
          <img
            src={imageSrc}
            alt={title}
            className="max-h-[65vh] w-auto max-w-full object-contain rounded-sm"
          />
        ) : (
          <p className="text-sub text-danger py-8">
            Blocked untrusted receipt attachment format.
          </p>
        )}
      </div>
    </Modal>
  );
};
