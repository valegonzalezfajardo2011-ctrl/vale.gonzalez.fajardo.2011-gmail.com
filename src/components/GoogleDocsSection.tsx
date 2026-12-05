import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  FilePlus2,
  FileText,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { CartItem } from '../data/menuData';
import {
  appendToGoogleDoc,
  createGoogleDoc,
  getGoogleDoc,
  listGoogleDocs,
  trashGoogleDoc,
  type GoogleDocContent,
  type GoogleDocFileSummary,
} from '../lib/docsApi';
import { ConfirmActionModal } from './ConfirmActionModal';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleDocsSectionProps {
  user: User | null;
  accessToken: string | null;
  isSigningIn: boolean;
  authError: string | null;
  cart: CartItem[];
  onSignIn: () => void;
  onSignOut: () => void;
  onTokenExpired: () => void;
}

const FULL_MENU_DOC_TEXT = [
  'DULCE & CHILE — MENÚ Y PRECIOS',
  '========================================',
  '',
  'MENÚ 1 · GOMITAS (Siempre disponible)',
  '- Gomitas enchiladas (de frutas, panditas, lombrices, aros de durazno y aros de manzana):',
  '  • Bolsa pequeña: $15 MXN',
  '  • Bolsa grande: $20 MXN',
  '- Gomitas sin chile (naturales):',
  '  • Bolsa pequeña: $15 MXN',
  '',
  'MENÚ 2 · ANTOJITOS (Por temporadas o bajo pedido)',
  '- Manzana enchilada sencilla: $35 MXN',
  '- Manzana enchilada con gomitas: $45 MXN',
  '- Besos de nuez: $45 MXN',
].join('\n');

type PendingDocsAction =
  | {
      type: 'create';
      title: string;
      content: string;
    }
  | {
      type: 'append';
      doc: GoogleDocContent;
      content: string;
    }
  | {
      type: 'trash';
      doc: GoogleDocFileSummary;
    };

export function GoogleDocsSection({
  user,
  accessToken,
  isSigningIn,
  authError,
  cart,
  onSignIn,
  onSignOut,
  onTokenExpired,
}: GoogleDocsSectionProps) {
  const [docs, setDocs] = useState<GoogleDocFileSummary[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<GoogleDocContent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [docTitle, setDocTitle] = useState('Menú Dulce & Chile — Precios');
  const [docBody, setDocBody] = useState(FULL_MENU_DOC_TEXT);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] =
    useState<PendingDocsAction | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const fetchDocs = useCallback(
    async (queryText = '') => {
      if (!accessToken) return;
      setLoadingList(true);
      setApiError(null);
      try {
        const items = await listGoogleDocs(accessToken, queryText, 10);
        setDocs(items);
      } catch (err: unknown) {
        const e = err as Error & { status?: number };
        if (e.status === 401) {
          onTokenExpired();
        } else {
          setApiError(
            e.message || 'No se pudieron cargar tus documentos de Google Docs.',
          );
        }
      } finally {
        setLoadingList(false);
      }
    },
    [accessToken, onTokenExpired],
  );

  useEffect(() => {
    if (accessToken) {
      void fetchDocs('');
    } else {
      setDocs([]);
      setSelectedDoc(null);
    }
  }, [accessToken, fetchDocs]);

  const handleOpenDoc = async (doc: GoogleDocFileSummary) => {
    if (!accessToken) return;
    setLoadingDoc(true);
    setApiError(null);
    try {
      const content = await getGoogleDoc(accessToken, doc.id);
      setSelectedDoc({
        ...content,
        webViewLink: doc.webViewLink || content.webViewLink,
      });
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        onTokenExpired();
      } else {
        setApiError(e.message || 'No se pudo leer el documento.');
      }
    } finally {
      setLoadingDoc(false);
    }
  };

  const handleLoadOrderPreset = () => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const lines = [
      `PEDIDO DULCE & CHILE — TOTAL $${subtotal} MXN`,
      '----------------------------------------',
      ...cart.map(
        (item) =>
          `• ${item.quantity}x ${item.name} (${item.optionLabel}) — $${item.unitPrice * item.quantity} MXN`,
      ),
      '',
      `Total a pagar: $${subtotal} MXN`,
    ];
    setDocTitle(`Pedido Dulce & Chile — $${subtotal} MXN`);
    setDocBody(lines.join('\n'));
    setFormError(null);
  };

  const handlePrepareCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!docTitle.trim()) {
      setFormError('Escribe un título para el documento.');
      return;
    }
    if (!docBody.trim()) {
      setFormError('Escribe el contenido del documento.');
      return;
    }
    setPendingAction({
      type: 'create',
      title: docTitle.trim(),
      content: docBody.trim(),
    });
  };

  const handlePrepareAppend = () => {
    if (!selectedDoc) return;
    setFormError(null);
    if (!docBody.trim()) {
      setFormError('Escribe el texto que deseas agregar al documento.');
      return;
    }
    setPendingAction({
      type: 'append',
      doc: selectedDoc,
      content: docBody.trim(),
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction || !accessToken) return;
    setIsMutating(true);
    setApiError(null);
    setStatusNotice(null);

    try {
      if (pendingAction.type === 'create') {
        const created = await createGoogleDoc(
          accessToken,
          pendingAction.title,
          pendingAction.content,
        );
        setSelectedDoc(created);
        setStatusNotice(`Documento "${created.title}" creado en Google Docs.`);
        await fetchDocs(searchQuery);
      } else if (pendingAction.type === 'append') {
        await appendToGoogleDoc(
          accessToken,
          pendingAction.doc.documentId,
          pendingAction.content,
        );
        const updated = await getGoogleDoc(
          accessToken,
          pendingAction.doc.documentId,
        );
        setSelectedDoc(updated);
        setStatusNotice(
          `Contenido agregado a "${pendingAction.doc.title || updated.title}".`,
        );
      } else if (pendingAction.type === 'trash') {
        await trashGoogleDoc(accessToken, pendingAction.doc.id);
        setDocs((prev) => prev.filter((d) => d.id !== pendingAction.doc.id));
        if (selectedDoc?.documentId === pendingAction.doc.id) {
          setSelectedDoc(null);
        }
        setStatusNotice(
          `Documento "${pendingAction.doc.name}" movido a la papelera.`,
        );
      }
      setPendingAction(null);
    } catch (err: unknown) {
      const e = err as Error & { status?: number };
      if (e.status === 401) {
        setPendingAction(null);
        onTokenExpired();
      } else {
        setApiError(
          e.message || 'No se pudo completar la operación en Google Docs.',
        );
      }
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <section
      id="google-docs"
      className="bg-[#FAF9F7] border-t border-[#E7E3DD] py-12 sm:py-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#B91C1C] tracking-wide">
              Google Docs integrado
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-semibold text-[#1C1917]">
              Menú y registro de pedidos en Google Docs
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#57534E] max-w-2xl">
              Guarda tu menú de precios o notas de pedidos en Google Docs para
              imprimirlos, editarlos o consultar tus documentos recientes.
            </p>
          </div>

          {accessToken && user && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-[#57534E]">
                Cuenta{' '}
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
                <FileText
                  className="w-5 h-5 text-[#B91C1C]"
                  aria-hidden="true"
                />
                <h3 className="font-display text-xl font-semibold">
                  Conecta Google para usar Google Docs
                </h3>
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Podrás crear documentos con la lista de precios de gomitas y
                antojitos, guardar pedidos y consultar tus archivos de Google
                Docs.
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
              {/* Create / Append Doc */}
              <form
                onSubmit={handlePrepareCreate}
                className="lg:col-span-5 bg-white border border-[#E7E3DD] rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E7E3DD]">
                  <h3 className="font-display text-xl font-semibold text-[#1C1917]">
                    Guardar en Google Docs
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDocTitle('Menú Dulce & Chile — Precios');
                        setDocBody(FULL_MENU_DOC_TEXT);
                        setFormError(null);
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
                          onClick={handleLoadOrderPreset}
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
                      htmlFor="gdocs-title"
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Título del documento
                    </label>
                    <input
                      id="gdocs-title"
                      type="text"
                      value={docTitle}
                      onChange={(e) => setDocTitle(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gdocs-body"
                      className="block text-xs font-medium text-[#57534E] mb-1"
                    >
                      Contenido
                    </label>
                    <textarea
                      id="gdocs-body"
                      rows={8}
                      value={docBody}
                      onChange={(e) => setDocBody(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E7E3DD] rounded-xl text-[#1C1917] focus:outline-none focus:border-[#B91C1C] resize-y"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs font-medium text-[#B91C1C]">
                    {formError}
                  </p>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Crear documento nuevo</span>
                  </button>

                  {selectedDoc && (
                    <button
                      type="button"
                      onClick={handlePrepareAppend}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-white border border-[#E7E3DD] text-[#1C1917] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors cursor-pointer"
                    >
                      Agregar al documento abierto («{selectedDoc.title}»)
                    </button>
                  )}
                </div>
              </form>

              {/* Docs Browser + Reader */}
              <div className="lg:col-span-7 bg-white border border-[#E7E3DD] rounded-2xl overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[#E7E3DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void fetchDocs(searchQuery);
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
                        placeholder="Buscar documentos de Google Docs..."
                        aria-label="Buscar documentos de Google Docs"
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
                    onClick={() => void fetchDocs(searchQuery)}
                    disabled={loadingList}
                    aria-label="Actualizar lista de documentos"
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
                    Cargando documentos...
                  </div>
                ) : docs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#57534E]">
                    No se encontraron documentos en Google Docs.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F0ECE6] max-h-[300px] overflow-y-auto">
                    {docs.map((doc) => {
                      const isSelected = selectedDoc?.documentId === doc.id;
                      const formattedDate = doc.modifiedTime
                        ? new Date(doc.modifiedTime).toLocaleDateString('es-MX', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })
                        : '';
                      return (
                        <li
                          key={doc.id}
                          className={`flex items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                            isSelected ? 'bg-[#FEF2F2]/60' : 'hover:bg-[#FAF9F7]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void handleOpenDoc(doc)}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p className="text-sm font-semibold text-[#1C1917] truncate">
                              {doc.name}
                            </p>
                            {formattedDate && (
                              <p className="text-xs text-[#78716C] mt-0.5">
                                Editado el {formattedDate}
                              </p>
                            )}
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={doc.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${doc.name} en Google Docs`}
                              className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFECE6] transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ type: 'trash', doc })
                              }
                              aria-label={`Mover ${doc.name} a la papelera`}
                              className="p-1.5 rounded-lg text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {loadingDoc && (
                  <div className="p-5 border-t border-[#E7E3DD] text-xs text-[#57534E]">
                    Leyendo documento...
                  </div>
                )}

                {selectedDoc && !loadingDoc && (
                  <div className="p-5 border-t border-[#E7E3DD] bg-[#FAF9F7] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-[#1C1917]">
                        {selectedDoc.title}
                      </h3>
                      <a
                        href={selectedDoc.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1C1917] text-white hover:bg-[#B91C1C] transition-colors whitespace-nowrap"
                      >
                        <span>Abrir en Google Docs</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>

                    <pre className="text-xs text-[#44403C] font-sans whitespace-pre-wrap break-words bg-white border border-[#E7E3DD] rounded-xl p-4 max-h-56 overflow-y-auto leading-relaxed">
                      {selectedDoc.text || '(Documento sin texto)'}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmActionModal
        isOpen={pendingAction !== null}
        title={
          pendingAction?.type === 'create'
            ? 'Confirmar creación en Google Docs'
            : pendingAction?.type === 'append'
              ? 'Confirmar actualización de documento'
              : 'Mover documento a la papelera'
        }
        description={
          pendingAction?.type === 'create'
            ? 'Se creará un nuevo documento en tu Google Drive con este contenido.'
            : pendingAction?.type === 'append'
              ? `Se agregará este texto al final del documento "${pendingAction.doc.title}".`
              : pendingAction?.type === 'trash'
                ? `¿Seguro que deseas mover "${pendingAction.doc.name}" a la papelera de Google Drive?`
                : ''
        }
        previewLines={
          pendingAction?.type === 'create'
            ? [
                { label: 'Título', value: pendingAction.title },
                { label: 'Contenido', value: pendingAction.content },
              ]
            : pendingAction?.type === 'append'
              ? [
                  { label: 'Documento', value: pendingAction.doc.title },
                  { label: 'Texto a agregar', value: pendingAction.content },
                ]
              : undefined
        }
        confirmLabel={
          pendingAction?.type === 'create'
            ? 'Confirmar y crear'
            : pendingAction?.type === 'append'
              ? 'Confirmar y agregar'
              : 'Mover a papelera'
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
