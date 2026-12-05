import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  ExternalLink,
  FilePlus2,
  Mail,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem } from '../data/menuData';
import { createGoogleDoc } from '../lib/docsApi';
import { isValidEmail, sendEmail } from '../lib/gmailApi';
import { ConfirmActionModal } from './ConfirmActionModal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface OrderDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  onSignIn: () => void;
  onTokenExpired: () => void;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onClear: () => void;
}

export function OrderDrawer({
  isOpen,
  items,
  user,
  accessToken,
  isSigningIn,
  onSignIn,
  onTokenExpired,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: OrderDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSentNotice, setEmailSentNotice] = useState<string | null>(null);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const [confirmDocOpen, setConfirmDocOpen] = useState(false);
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [savedDocLink, setSavedDocLink] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email && !recipientEmail) {
      setRecipientEmail(user.email);
    }
  }, [user?.email, recipientEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmSendOpen && !confirmDocOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, confirmSendOpen, confirmDocOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const buildOrderSummary = () => {
    const lines = [
      'Hola, te comparto mi pedido de Dulce & Chile:',
      ...items.map(
        (item) =>
          `- ${item.quantity}x ${item.name} (${item.optionLabel}) — $${item.unitPrice * item.quantity} MXN`,
      ),
      `Total: $${subtotal} MXN`,
    ];
    if (customerName.trim()) {
      lines.push(`Nombre: ${customerName.trim()}`);
    }
    if (notes.trim()) {
      lines.push(`Notas: ${notes.trim()}`);
    }
    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildOrderSummary());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleOpenSendConfirm = () => {
    setEmailError(null);
    setEmailSentNotice(null);
    if (!isValidEmail(recipientEmail)) {
      setEmailError('Ingresa un correo electrónico válido para enviar.');
      return;
    }
    setConfirmSendOpen(true);
  };

  const handleConfirmSendOrder = async () => {
    if (!accessToken) return;
    setIsSendingEmail(true);
    setEmailError(null);
    try {
      await sendEmail(accessToken, {
        to: recipientEmail.trim(),
        subject: `Pedido Dulce & Chile — $${subtotal} MXN`,
        body: buildOrderSummary(),
      });
      setConfirmSendOpen(false);
      setEmailSentNotice(`Pedido enviado por Gmail a ${recipientEmail.trim()}.`);
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      setConfirmSendOpen(false);
      if (e.status === 401) {
        onTokenExpired();
      } else {
        setEmailError(e.message || 'No se pudo enviar el correo.');
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleConfirmSaveDoc = async () => {
    if (!accessToken) return;
    setIsSavingDoc(true);
    setDocError(null);
    setSavedDocLink(null);
    try {
      const created = await createGoogleDoc(
        accessToken,
        `Pedido Dulce & Chile — $${subtotal} MXN`,
        buildOrderSummary(),
      );
      setConfirmDocOpen(false);
      setSavedDocLink(created.webViewLink);
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      setConfirmDocOpen(false);
      if (e.status === 401) {
        onTokenExpired();
      } else {
        setDocError(e.message || 'No se pudo guardar en Google Docs.');
      }
    } finally {
      setIsSavingDoc(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !confirmSendOpen) onClose();
      }}
    >
      <div className="flex flex-col w-full max-w-md bg-[#FAF9F7] h-full border-l border-[#E7E3DD]">
        <div className="flex items-center justify-between gap-4 px-6 py-5 bg-white border-b border-[#E7E3DD]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
            <h2
              id="order-drawer-title"
              className="font-display text-xl font-semibold text-[#1C1917]"
            >
              Tu Pedido ({totalCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar pedido"
            className="p-2 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F0EB] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <ShoppingBag
                className="w-10 h-10 mx-auto text-[#A8A29E]"
                aria-hidden="true"
              />
              <p className="text-base font-medium text-[#1C1917]">
                Tu lista de pedido está vacía
              </p>
              <p className="text-sm text-[#57534E] max-w-xs mx-auto">
                Elige tus gomitas ($15 o $20), manzanas enchiladas ($35 o $45) o
                besos de nuez ($45) para calcular el total.
              </p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.cartKey}
                    className="flex items-start justify-between gap-3 p-4 bg-white border border-[#E7E3DD] rounded-xl"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#78716C] mt-0.5">
                        {item.optionLabel} ·{' '}
                        <span className="tabular-nums">${item.unitPrice} c/u</span>
                      </p>

                      <div className="mt-3 inline-flex items-center gap-2 border border-[#E7E3DD] rounded-lg p-1 bg-[#FAF9F7]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, -1)}
                          aria-label={`Quitar uno de ${item.name}`}
                          className="w-7 h-7 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold tabular-nums text-[#1C1917]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.cartKey, 1)}
                          aria-label={`Agregar uno más de ${item.name}`}
                          className="w-7 h-7 flex items-center justify-center rounded-md text-[#1C1917] hover:bg-white transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-3 shrink-0">
                      <span className="font-display text-lg font-semibold text-[#1C1917] tabular-nums">
                        ${item.unitPrice * item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(item.cartKey)}
                        aria-label={`Eliminar ${item.name}`}
                        className="p-1.5 text-[#78716C] hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 pt-2">
                <div>
                  <label
                    htmlFor="order-customer-name"
                    className="block text-xs font-medium text-[#57534E] mb-1"
                  >
                    Tu nombre (opcional)
                  </label>
                  <input
                    id="order-customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Sofía Martínez"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E7E3DD] rounded-xl text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="order-notes"
                    className="block text-xs font-medium text-[#57534E] mb-1"
                  >
                    Notas para tu pedido (opcional)
                  </label>
                  <textarea
                    id="order-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ej. Con extra chamoy, o para recoger mañana"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E7E3DD] rounded-xl text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#B91C1C] resize-none"
                  />
                </div>

                {/* Gmail integration inside order drawer */}
                <div className="pt-3 border-t border-[#E7E3DD] space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                    <Mail className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
                    <span>Enviar pedido por Gmail</span>
                  </div>

                  {!accessToken ? (
                    <div className="space-y-2">
                      <p className="text-xs text-[#57534E]">
                        Inicia sesión con Google para mandar este resumen por
                        correo.
                      </p>
                      <GoogleSignInButton
                        onClick={onSignIn}
                        loading={isSigningIn}
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <input
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => {
                          setRecipientEmail(e.target.value);
                          setEmailError(null);
                        }}
                        placeholder="correo@ejemplo.com"
                        aria-label="Correo destinatario del pedido"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-[#E7E3DD] rounded-xl text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#B91C1C]"
                      />
                      <button
                        type="button"
                        onClick={handleOpenSendConfirm}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Enviar pedido por Gmail</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDocError(null);
                          setSavedDocLink(null);
                          setConfirmDocOpen(true);
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-white border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FilePlus2
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Guardar pedido en Google Docs</span>
                      </button>
                    </div>
                  )}

                  {emailError && (
                    <p className="text-xs font-medium text-[#B91C1C]">
                      {emailError}
                    </p>
                  )}
                  {emailSentNotice && (
                    <p className="text-xs font-medium text-[#15803D]">
                      {emailSentNotice}
                    </p>
                  )}
                  {docError && (
                    <p className="text-xs font-medium text-[#B91C1C]">
                      {docError}
                    </p>
                  )}
                  {savedDocLink && (
                    <a
                      href={savedDocLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      <span>Documento creado — Abrir en Google Docs</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E7E3DD] space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#57534E]">
                Total estimado
              </span>
              <span className="font-display text-3xl font-semibold text-[#1C1917] tabular-nums">
                ${subtotal}{' '}
                <span className="text-sm font-sans text-[#78716C]">MXN</span>
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pedido copiado para enviar</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Copiar pedido con precios</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClear}
                className="w-full py-2 px-4 rounded-xl text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F0EB] transition-colors cursor-pointer"
              >
                Vaciar lista
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmActionModal
        isOpen={confirmSendOpen}
        title="Confirmar envío de pedido por Gmail"
        description="Se enviará el resumen completo de este pedido usando tu cuenta de Gmail."
        previewLines={[
          { label: 'Para', value: recipientEmail.trim() },
          {
            label: 'Asunto',
            value: `Pedido Dulce & Chile — $${subtotal} MXN`,
          },
          { label: 'Detalle', value: buildOrderSummary() },
        ]}
        confirmLabel="Confirmar y enviar"
        isSubmitting={isSendingEmail}
        onConfirm={() => void handleConfirmSendOrder()}
        onCancel={() => {
          if (!isSendingEmail) setConfirmSendOpen(false);
        }}
      />

      <ConfirmActionModal
        isOpen={confirmDocOpen}
        title="Confirmar guardado en Google Docs"
        description="Se creará un documento nuevo en tu Google Drive con el detalle de este pedido."
        previewLines={[
          {
            label: 'Título',
            value: `Pedido Dulce & Chile — $${subtotal} MXN`,
          },
          { label: 'Contenido', value: buildOrderSummary() },
        ]}
        confirmLabel="Confirmar y crear documento"
        isSubmitting={isSavingDoc}
        onConfirm={() => void handleConfirmSaveDoc()}
        onCancel={() => {
          if (!isSavingDoc) setConfirmDocOpen(false);
        }}
      />
    </div>
  );
}
