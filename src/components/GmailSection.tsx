import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import type { CartItem } from '../data/menuData';
import {
  getMessageDetail,
  isValidEmail,
  listMessages,
  markMessageRead,
  sendEmail,
  trashMessage,
  type GmailMessageDetail,
  type GmailMessageSummary,
} from '../lib/gmailApi';
import { ConfirmActionModal } from './ConfirmActionModal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GmailSectionProps {
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authError: string | null;
  cart: CartItem[];
  onSignIn: () => void;
  onSignOut: () => void;
  onTokenExpired: () => void;
}

const FULL_MENU_EMAIL_BODY = [
  'Hola, te comparto nuestro menú actualizado de Dulce & Chile:',
  '',
  'MENÚ 1 · GOMITAS',
  '- Gomitas enchiladas (de frutas, panditas, lombrices, aros de durazno y aros de manzana):',
  '  • Bolsa pequeña: $15 MXN',
  '  • Bolsa grande: $20 MXN',
  '- Gomitas sin chile (naturales):',
  '  • Bolsa pequeña: $15 MXN',
  '',
  'MENÚ 2 · ANTOJITOS',
  '- Manzana enchilada sencilla: $35 MXN',
  '- Manzana enchilada con gomitas: $45 MXN',
  '- Besos de nuez: $45 MXN',
  '',
  'Quedo al pendiente de tu pedido.',
].join('\n');

type PendingConfirmAction =
  | {
      type: 'send';
      to: string;
      subject: string;
      body: string;
    }
  | {
      type: 'markRead';
      message: GmailMessageSummary;
      markAsRead: boolean;
    }
  | {
      type: 'trash';
      message: GmailMessageSummary;
    };

export function GmailSection({
  user,
  accessToken,
  isSigningIn,
  authError,
  cart,
  onSignIn,
  onSignOut,
  onTokenExpired,
}: GmailSectionProps) {
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] =
    useState<GmailMessageDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState(
    'Menú de Dulce & Chile — Gomitas y Antojitos',
  );
  const [composeBody, setComposeBody] = useState(FULL_MENU_EMAIL_BODY);
  const [composeError, setComposeError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] =
    useState<PendingConfirmAction | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const fetchInbox = useCallback(
    async (queryText = '') => {
      if (!accessToken) return;
      setLoadingList(true);
      setApiError(null);
      try {
        const items = await listMessages(accessToken, queryText, 8);
        setMessages(items);
      } catch (err: unknown) {
        const e = err as Error & { status?: number };
        if (e.status === 401) {
          onTokenExpired();
        } else {
          setApiError(e.message || 'No se pudieron cargar los correos.');
        }
      } finally {
        setLoadingList(false);
      }
    },
    [accessToken, onTokenExpired],
  );

  useEffect(() => {
    if (accessToken) {
      void fetchInbox('');
      if (user?.email && !composeTo) {
        setComposeTo(user.email);
      }
    } else {
      setMessages([]);
      setSelectedMessage(null);
    }
  }, [accessToken, user?.email, fetchInbox, composeTo]);

  const handleSelectMessage = async (msg: GmailMessageSummary) => {
    if (!accessToken) return;
    setLoadingDetail(true);
    setApiError(null);
    try {
      const detail = await getMessageDetail(accessToken, msg.id);
      setSelectedMessage(detail);
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        onTokenExpired();
      } else {
        setApiError(e.message || 'No se pudo abrir el correo.');
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleLoadCurrentOrder = () => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const lines = [
      'Hola, te comparto este pedido de Dulce & Chile:',
      '',
      ...cart.map(
        (item) =>
          `- ${item.quantity}x ${item.name} (${item.optionLabel}) — $${item.unitPrice * item.quantity} MXN`,
      ),
      '',
      `Total: $${subtotal} MXN`,
    ];
    setComposeSubject(`Pedido Dulce & Chile — $${subtotal} MXN`);
    setComposeBody(lines.join('\n'));
    setComposeError(null);
  };

  const handleReplyWithMenu = (msg: GmailMessageSummary) => {
    const emailMatch = msg.from.match(/<([^>]+)>/);
    const senderEmail = emailMatch ? emailMatch[1] : msg.from;
    if (isValidEmail(senderEmail)) {
      setComposeTo(senderEmail);
    }
    setComposeSubject(
      msg.subject.startsWith('Re:') ? msg.subject : `Re: ${msg.subject}`,
    );
    setComposeBody(FULL_MENU_EMAIL_BODY);
    setComposeError(null);
  };

  const handlePrepareSend = (e: React.FormEvent) => {
    e.preventDefault();
    setComposeError(null);
    if (!isValidEmail(composeTo)) {
      setComposeError('Ingresa un correo destinatario válido.');
      return;
    }
    if (!composeSubject.trim()) {
      setComposeError('Agrega un asunto para el correo.');
      return;
    }
    if (!composeBody.trim()) {
      setComposeError('Escribe el contenido del correo.');
      return;
    }

    setPendingAction({
      type: 'send',
      to: composeTo.trim(),
      subject: composeSubject.trim(),
      body: composeBody.trim(),
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction || !accessToken) return;
    setIsMutating(true);
    setApiError(null);
    setStatusNotice(null);

    try {
      if (pendingAction.type === 'send') {
        await sendEmail(accessToken, {
          to: pendingAction.to,
          subject: pendingAction.subject,
          body: pendingAction.body,
        });
        setStatusNotice(`Correo enviado a ${pendingAction.to}.`);
        await fetchInbox(searchQuery);
      } else if (pendingAction.type === 'markRead') {
        await markMessageRead(
          accessToken,
          pendingAction.message.id,
          pendingAction.markAsRead,
        );
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingAction.message.id
              ? { ...m, isUnread: !pendingAction.markAsRead }
              : m,
          ),
        );
        if (selectedMessage?.id === pendingAction.message.id) {
          setSelectedMessage((prev) =>
            prev ? { ...prev, isUnread: !pendingAction.markAsRead } : null,
          );
        }
        setStatusNotice(
          pendingAction.markAsRead
            ? 'Correo marcado como leído.'
            : 'Correo marcado como no leído.',
        );
      } else if (pendingAction.type === 'trash') {
        await trashMessage(accessToken, pendingAction.message.id);
        setMessages((prev) =>
          prev.filter((m) => m.id !== pendingAction.message.id),
        );
        if (selectedMessage?.id === pendingAction.message.id) {
          setSelectedMessage(null);
        }
        setStatusNotice('Correo movido a la papelera.');
      }
      setPendingAction(null);
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        setPendingAction(null);
        onTokenExpired();
      } else {
        setApiError(e.message || 'No se pudo completar la acción en Gmail.');
      }
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section
      id="gmail"
      className="bg-[#F3F0EB] border-t border-[#E7E3DD] py-12 sm:py-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#B91C1C] tracking-wide">
              Gmail integrado
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#1C1917]">
              Bandeja y envío de pedidos por Gmail
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#57534E] max-w-2xl">
              Conecta tu cuenta de Google para revisar mensajes de clientes y
              enviar el menú con precios o pedidos confirmados por correo.
            </p>
          </div>

          {accessToken && user && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-[#57534E]">
                Conectado como{' '}
                <strong className="text-[#1C1917]">{user.email}</strong>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
        </div>

        {!accessToken ? (
          <div className="bg-white border border-[#E7E3DD] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2 text-[#1C1917]">
                <Mail className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
                <h3 className="font-display text-xl font-semibold">
                  Inicia sesión con Google para usar Gmail
                </h3>
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Podrás consultar tu bandeja de entrada, responder consultas con
                la lista de precios actualizada y enviar pedidos directamente
                desde tu correo.
              </p>
              {authError && (
                <p className="text-xs font-medium text-[#B91C1C]">
                  {authError}
                </p>
              )}
            </div>

            <div className="shrink-0">
              <GoogleSignInButton onClick={onSignIn} loading={isSigningIn} />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {statusNotice && (
              <div
                role="status"
                className="flex items-center gap-2 px-4 py-3 bg-white border border-[#15803D]/30 rounded-xl text-sm font-medium text-[#15803D]"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{statusNotice}</span>
              </div>
            )}

            {apiError && (
              <div
                role="alert"
                className="px-4 py-3 bg-[#FEF2F2] border border-[#B91C1C]/30 rounded-xl text-sm font-medium text-[#B91C1C]"
              >
                {apiError}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Inbox List + Reader */}
              <div className="lg:col-span-7 bg-white border border-[#E7E3DD] rounded-2xl overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[#E7E3DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void fetchInbox(searchQuery);
                    }}
                    className="flex-1 flex items-center gap-2"
                  >
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar correos en Gmail..."
                        aria-label="Buscar correos en Gmail"
                        className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loadingList}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Buscar
                    </button>
                  </form>

                  <button
                    type="button"
                    onClick={() => void fetchInbox(searchQuery)}
                    disabled={loadingList}
                    aria-label="Actualizar bandeja"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-[#FAF9F7] border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Actualizar</span>
                  </button>
                </div>

                {loadingList ? (
                  <div className="p-8 text-center text-sm text-[#57534E]">
                    Cargando mensajes recientes...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#57534E]">
                    No se encontraron correos para mostrar.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F0ECE6] max-h-[340px] overflow-y-auto">
                    {messages.map((msg) => {
                      const isSelected = selectedMessage?.id === msg.id;
                      return (
                        <li key={msg.id}>
                          <button
                            type="button"
                            onClick={() => void handleSelectMessage(msg)}
                            className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#FEF2F2]/60'
                                : 'hover:bg-[#FAF9F7]'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span
                                className={`text-sm truncate ${
                                  msg.isUnread
                                    ? 'font-bold text-[#1C1917]'
                                    : 'font-medium text-[#44403C]'
                                }`}
                              >
                                {msg.subject}
                              </span>
                              {msg.isUnread && (
                                <span className="text-[11px] font-semibold text-[#B91C1C] shrink-0">
                                  Sin leer
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#78716C] truncate mt-0.5">
                              {msg.from}
                            </p>
                            <p className="text-xs text-[#57534E] truncate mt-1">
                              {msg.snippet}
                            </p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {loadingDetail && (
                  <div className="p-5 border-t border-[#E7E3DD] text-xs text-[#57534E]">
                    Abriendo mensaje...
                  </div>
                )}

                {selectedMessage && !loadingDetail && (
                  <div className="p-5 border-t border-[#E7E3DD] bg-[#FAF9F7] space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[#1C1917]">
                          {selectedMessage.subject}
                        </h3>
                        <p className="text-xs text-[#78716C] mt-0.5 break-all">
                          De: {selectedMessage.from}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReplyWithMenu(selectedMessage)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Responder con menú
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              type: 'markRead',
                              message: selectedMessage,
                              markAsRead: selectedMessage.isUnread,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {selectedMessage.isUnread
                            ? 'Marcar leído'
                            : 'Marcar no leído'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              type: 'trash',
                              message: selectedMessage,
                            })
                          }
                          aria-label="Mover correo a papelera"
                          className="p-1.5 rounded-lg bg-white border border-[#E7E3DD] text-[#78716C] hover:text-[#B91C1C] hover:border-[#B91C1C] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <pre className="text-xs text-[#44403C] font-sans whitespace-pre-wrap break-words bg-white border border-[#E7E3DD] rounded-xl p-4 max-h-56 overflow-y-auto leading-relaxed">
                      {selectedMessage.bodyText}
                    </pre>
                  </div>
                )}
              </div>

              {/* Compose / Send Email */}
              <form
                onSubmit={handlePrepareSend}
                className="lg:col-span-5 bg-white border border-[#E7E3DD] rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E7E3DD]">
                  <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                    Enviar por Gmail
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setComposeSubject(
                          'Menú de Dulce & Chile — Gomitas y Antojitos',
                        );
                        setComposeBody(FULL_MENU_EMAIL_BODY);
                        setComposeError(null);
                      }}
                      className="text-xs font-medium text-[#57534E] hover:text-[#B91C1C] underline underline-offset-4 cursor-pointer"
                    >
                      Cargar menú
                    </button>
                    {cart.length > 0 && (
                      <>
                        <span className="text-[#D6D0C6]" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={handleLoadCurrentOrder}
                          className="text-xs font-semibold text-[#B91C1C] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Cargar pedido ({cart.length})
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="gmail-to"
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Para (correo electrónico)
                    </label>
                    <input
                      id="gmail-to"
                      type="email"
                      value={composeTo}
                      onChange={(e) => setComposeTo(e.target.value)}
                      placeholder="cliente@ejemplo.com"
                      required
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gmail-subject"
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Asunto
                    </label>
                    <input
                      id="gmail-subject"
                      type="text"
                      value={composeSubject}
                      onChange={(e) => setComposeSubject(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gmail-body"
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Mensaje
                    </label>
                    <textarea
                      id="gmail-body"
                      rows={8}
                      value={composeBody}
                      onChange={(e) => setComposeBody(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] focus:outline-none focus:border-[#B91C1C] resize-y"
                    />
                  </div>
                </div>

                {composeError && (
                  <p className="text-xs font-medium text-[#B91C1C]">
                    {composeError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Revisar y enviar correo</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      <ConfirmActionModal
        isOpen={pendingAction !== null}
        title={
          pendingAction?.type === 'send'
            ? 'Confirmar envío de correo'
            : pendingAction?.type === 'trash'
              ? 'Mover correo a la papelera'
              : 'Actualizar estado del correo'
        }
        description={
          pendingAction?.type === 'send'
            ? 'Se enviará este correo electrónico usando tu cuenta de Gmail conectada.'
            : pendingAction?.type === 'trash'
              ? `¿Seguro que deseas mover el correo "${pendingAction.message.subject}" a la papelera de Gmail?`
              : pendingAction?.type === 'markRead'
                ? `¿Deseas marcar el correo "${pendingAction.message.subject}" como ${pendingAction.markAsRead ? 'leído' : 'no leído'}?`
                : ''
        }
        previewLines={
          pendingAction?.type === 'send'
            ? [
                { label: 'Para', value: pendingAction.to },
                { label: 'Asunto', value: pendingAction.subject },
                { label: 'Mensaje', value: pendingAction.body },
              ]
            : undefined
        }
        confirmLabel={
          pendingAction?.type === 'send'
            ? 'Confirmar y enviar'
            : pendingAction?.type === 'trash'
              ? 'Mover a papelera'
              : 'Confirmar cambio'
        }
        isDestructive={pendingAction?.type === 'trash'}
        isSubmitting={isMutating}
        onConfirm={() => void executeConfirmedAction()}
        onCancel={() => {
          if (!isMutating) setPendingAction(null);
        }}
      />
    </section>
  );
}
