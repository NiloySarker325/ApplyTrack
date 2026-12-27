import type { EmailSnippet } from './pageCapture';

declare const chrome: {
  identity: {
    getAuthToken: (
      details: { interactive: boolean },
      callback: (token?: string) => void,
    ) => void;
    removeCachedAuthToken?: (
      details: { token: string },
      callback?: () => void,
    ) => void;
  };
  runtime: {
    lastError?: { message?: string };
  };
};

interface GmailMessageRef {
  id?: string;
}

interface GmailHeader {
  name?: string;
  value?: string;
}

interface GmailListResponse {
  messages?: GmailMessageRef[];
}

interface GmailDetailResponse {
  snippet?: string;
  payload?: {
    headers?: GmailHeader[];
  };
}

function escapeGmailQueryTerm(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"').trim();
}

function evictCachedToken(token: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof chrome.identity.removeCachedAuthToken !== 'function') {
      resolve();
      return;
    }
    chrome.identity.removeCachedAuthToken({ token }, () => resolve());
  });
}

async function fetchGmailJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    await evictCachedToken(token);
    throw new Error('Gmail session expired. Please click Auto-Sync Gmail again to sign in.');
  }
  if (!res.ok) {
    throw new Error(`Gmail API request failed (HTTP ${res.status}).`);
  }

  return (await res.json()) as T;
}

export async function fetchGmailViaApi(companyNames: readonly string[]): Promise<EmailSnippet[]> {
  const cleanedNames = companyNames
    .map(escapeGmailQueryTerm)
    .filter((name) => name.length >= 2)
    .slice(0, 15);

  if (cleanedNames.length === 0) return [];

  // Prompts Google login the first time, then reuses the cached token
  const token = await new Promise<string>((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive: true }, (authToken) => {
      if (chrome.runtime.lastError || !authToken) {
        reject(new Error(chrome.runtime.lastError?.message || 'Gmail login failed.'));
      } else {
        resolve(authToken);
      }
    });
  });

  // Search Gmail only for emails mentioning your tracked companies
  const query = cleanedNames.map((name) => `"${name}"`).join(' OR ');
  const listData = await fetchGmailJson<GmailListResponse>(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=${encodeURIComponent(query)}`,
    token,
  );

  if (!Array.isArray(listData.messages) || listData.messages.length === 0) {
    return [];
  }

  const emails: EmailSnippet[] = [];
  for (const msg of listData.messages) {
    if (!msg.id) continue;
    const encodedId = encodeURIComponent(msg.id);
    const detail = await fetchGmailJson<GmailDetailResponse>(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodedId}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      token,
    );
    const headers = Array.isArray(detail.payload?.headers) ? detail.payload.headers : [];
    const getHeader = (name: string) =>
      headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';

    emails.push({
      sender: getHeader('From'),
      subject: getHeader('Subject'),
      snippet: detail.snippet ?? '',
      date: getHeader('Date'),
    });
  }

  return emails;
}
