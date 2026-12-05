export interface GoogleDocFileSummary {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
}

export interface GoogleDocContent {
  documentId: string;
  title: string;
  text: string;
  webViewLink: string;
}

const DOCS_API_BASE = 'https://docs.googleapis.com/v1/documents';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/files';

function toSafeGoogleDocUrl(documentId: string, rawUrl?: string): string {
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.google.com')) {
        return parsed.toString();
      }
    } catch {
      // fallback below
    }
  }
  return `https://docs.google.com/document/d/${encodeURIComponent(documentId)}/edit`;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

interface DocsParagraphElement {
  textRun?: { content?: string };
}

interface DocsStructuralElement {
  paragraph?: { elements?: DocsParagraphElement[] };
  table?: {
    tableRows?: Array<{
      tableCells?: Array<{
        content?: DocsStructuralElement[];
      }>;
    }>;
  };
}

function extractTextFromElements(elements: DocsStructuralElement[] = []): string {
  const chunks: string[] = [];
  for (const el of elements) {
    if (el.paragraph?.elements) {
      for (const pe of el.paragraph.elements) {
        if (pe.textRun?.content) {
          chunks.push(pe.textRun.content);
        }
      }
    }
    if (el.table?.tableRows) {
      for (const row of el.table.tableRows) {
        for (const cell of row.tableCells ?? []) {
          const cellText = extractTextFromElements(cell.content);
          if (cellText) chunks.push(cellText);
        }
      }
    }
  }
  return chunks.join('');
}

async function workspaceFetch<T>(
  url: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Error de Google Docs (${res.status})`;
    try {
      const errData = (await res.json()) as { error?: { message?: string } };
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // ignore parse failure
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

export async function listGoogleDocs(
  accessToken: string,
  searchQuery = '',
  pageSize = 10,
): Promise<GoogleDocFileSummary[]> {
  let q = "mimeType='application/vnd.google-apps.document' and trashed=false";
  if (searchQuery.trim()) {
    q += ` and name contains '${escapeDriveQueryValue(searchQuery.trim())}'`;
  }

  const params = new URLSearchParams({
    q,
    pageSize: String(pageSize),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,modifiedTime,webViewLink)',
  });

  const data = await workspaceFetch<{
    files?: Array<{
      id: string;
      name: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  }>(`${DRIVE_API_BASE}?${params.toString()}`, accessToken);

  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    modifiedTime: f.modifiedTime ?? '',
    webViewLink: toSafeGoogleDocUrl(f.id, f.webViewLink),
  }));
}

export async function getGoogleDoc(
  accessToken: string,
  documentId: string,
): Promise<GoogleDocContent> {
  const doc = await workspaceFetch<{
    documentId: string;
    title?: string;
    body?: { content?: DocsStructuralElement[] };
  }>(`${DOCS_API_BASE}/${encodeURIComponent(documentId)}`, accessToken);

  return {
    documentId: doc.documentId,
    title: doc.title || 'Sin título',
    text: extractTextFromElements(doc.body?.content).trim(),
    webViewLink: toSafeGoogleDocUrl(doc.documentId),
  };
}

export async function createGoogleDoc(
  accessToken: string,
  title: string,
  textContent: string,
): Promise<GoogleDocContent> {
  const cleanTitle = title.trim() || 'Menú Dulce & Chile';
  const created = await workspaceFetch<{
    documentId: string;
    title: string;
  }>(DOCS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({ title: cleanTitle }),
  });

  if (textContent.trim()) {
    await workspaceFetch(
      `${DOCS_API_BASE}/${encodeURIComponent(created.documentId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: textContent.trim(),
              },
            },
          ],
        }),
      },
    );
  }

  return {
    documentId: created.documentId,
    title: created.title,
    text: textContent.trim(),
    webViewLink: toSafeGoogleDocUrl(created.documentId),
  };
}

export async function appendToGoogleDoc(
  accessToken: string,
  documentId: string,
  textToAppend: string,
): Promise<void> {
  await workspaceFetch(
    `${DOCS_API_BASE}/${encodeURIComponent(documentId)}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              endOfSegmentLocation: { segmentId: '' },
              text: `\n\n${textToAppend.trim()}`,
            },
          },
        ],
      }),
    },
  );
}

export async function trashGoogleDoc(
  accessToken: string,
  documentId: string,
): Promise<void> {
  await workspaceFetch(
    `${DRIVE_API_BASE}/${encodeURIComponent(documentId)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify({ trashed: true }),
    },
  );
}
