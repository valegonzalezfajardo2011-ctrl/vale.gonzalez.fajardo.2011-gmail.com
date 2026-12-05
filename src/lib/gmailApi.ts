export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  isUnread: boolean;
  labelIds: string[];
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeRfc2047Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function decodeBase64Url(data: string): string {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

function extractPlainTextFromPayload(payload?: GmailPart): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (payload.parts && payload.parts.length > 0) {
    for (const part of payload.parts) {
      const found = extractPlainTextFromPayload(part);
      if (found) return found;
    }
  }
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    const html = decodeBase64Url(payload.body.data);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.body.textContent?.trim() ?? '';
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

function getHeader(
  headers: Array<{ name: string; value: string }> | undefined,
  target: string,
): string {
  const found = headers?.find(
    (h) => h.name.toLowerCase() === target.toLowerCase(),
  );
  return found?.value ?? '';
}

async function gmailFetch<T>(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${GMAIL_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Error de Gmail (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: { message?: string } };
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // Ignore parse errors
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export async function listMessages(
  accessToken: string,
  query = '',
  maxResults = 8,
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({
    maxResults: String(maxResults),
  });
  if (query.trim()) {
    params.set('q', query.trim());
  }

  const listData = await gmailFetch<{ messages?: Array<{ id: string; threadId: string }> }>(
    `/messages?${params.toString()}`,
    accessToken,
  );

  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map(async (ref) => {
      const msg = await gmailFetch<{
        id: string;
        threadId: string;
        snippet?: string;
        labelIds?: string[];
        payload?: { headers?: Array<{ name: string; value: string }> };
      }>(
        `/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        accessToken,
      );

      const headers = msg.payload?.headers;
      const labelIds = msg.labelIds ?? [];
      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: getHeader(headers, 'Subject') || '(Sin asunto)',
        from: getHeader(headers, 'From') || 'Remitente desconocido',
        date: getHeader(headers, 'Date'),
        snippet: msg.snippet ?? '',
        isUnread: labelIds.includes('UNREAD'),
        labelIds,
      };
    }),
  );

  return details;
}

export async function getMessageDetail(
  accessToken: string,
  messageId: string,
): Promise<GmailMessageDetail> {
  const msg = await gmailFetch<{
    id: string;
    threadId: string;
    snippet?: string;
    labelIds?: string[];
    payload?: GmailPart & { headers?: Array<{ name: string; value: string }> };
  }>(`/messages/${encodeURIComponent(messageId)}?format=full`, accessToken);

  const headers = msg.payload?.headers;
  const labelIds = msg.labelIds ?? [];
  const bodyText = extractPlainTextFromPayload(msg.payload) || msg.snippet || '';

  return {
    id: msg.id,
    threadId: msg.threadId,
    subject: getHeader(headers, 'Subject') || '(Sin asunto)',
    from: getHeader(headers, 'From') || 'Remitente desconocido',
    date: getHeader(headers, 'Date'),
    snippet: msg.snippet ?? '',
    isUnread: labelIds.includes('UNREAD'),
    labelIds,
    bodyText,
  };
}

export async function sendEmail(
  accessToken: string,
  params: { to: string; subject: string; body: string },
): Promise<{ id: string }> {
  const cleanTo = sanitizeHeaderValue(params.to);
  if (!isValidEmail(cleanTo)) {
    throw new Error('Ingresa un correo electrónico válido.');
  }
  const cleanSubject = sanitizeHeaderValue(params.subject);

  const rawMime = [
    `To: ${cleanTo}`,
    `Subject: ${encodeRfc2047Utf8(cleanSubject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.body,
  ].join('\r\n');

  return gmailFetch<{ id: string }>('/messages/send', accessToken, {
    method: 'POST',
    body: JSON.stringify({ raw: toBase64Url(rawMime) }),
  });
}

export async function markMessageRead(
  accessToken: string,
  messageId: string,
  markAsRead: boolean,
): Promise<void> {
  await gmailFetch(`/messages/${encodeURIComponent(messageId)}/modify`, accessToken, {
    method: 'POST',
    body: JSON.stringify(
      markAsRead
        ? { removeLabelIds: ['UNREAD'] }
        : { addLabelIds: ['UNREAD'] },
    ),
  });
}

export async function trashMessage(
  accessToken: string,
  messageId: string,
): Promise<void> {
  await gmailFetch(`/messages/${encodeURIComponent(messageId)}/trash`, accessToken, {
    method: 'POST',
  });
}
