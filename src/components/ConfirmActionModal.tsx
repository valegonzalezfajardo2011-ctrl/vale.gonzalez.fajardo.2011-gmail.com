import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  previewLines?: Array<{ label: string; value: string }>;
  confirmLabel: string;
  isDestructive?: boolean;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionModal({
  isOpen,
  title,
  description,
  previewLines,
  confirmLabel,
  isDestructive = false,
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ConfirmActionModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onCancel();
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#E7E3DD] rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h3
            id="confirm-modal-title"
            className="font-display text-xl font-semibold text-[#1C1917]"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            aria-label="Cerrar confirmación"
            className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3F0EB] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#57534E] leading-relaxed">{description}</p>

        {previewLines && previewLines.length > 0 && (
          <div className="p-3.5 bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl space-y-2 text-xs">
            {previewLines.map((line) => (
              <div key={line.label}>
                <span className="font-semibold text-[#1C1917]">
                  {line.label}:{' '}
                </span>
                <span className="text-[#57534E] whitespace-pre-wrap break-words">
                  {line.value}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-[#E7E3DD] text-[#1C1917] hover:bg-[#F3F0EB] transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
              isDestructive
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#1C1917] hover:bg-[#B91C1C]'
            }`}
          >
            {isSubmitting ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
