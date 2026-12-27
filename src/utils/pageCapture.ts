declare const chrome: {
  tabs: {
    query: (queryInfo: { active: boolean; currentWindow: boolean }) => Promise<Array<{ id?: number; url?: string }>>;
  };
  scripting: {
    executeScript: <T>(injection: {
      target: { tabId: number };
      func: () => T;
    }) => Promise<Array<{ result: T }>>;
  };
};

export interface CapturedPageData {
  url: string;
  title: string;
  text: string;
  resumeFile?: string;
  notesSnippet?: string;
}

export interface EmailSnippet {
  sender: string;
  subject: string;
  snippet: string;
  date: string;
}

export function isCapturableUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// 1. Grab text, URL, uploaded resume filename, and non-sensitive form answers
export async function captureActiveJobPage(): Promise<CapturedPageData> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !isCapturableUrl(tab.url)) {
    throw new Error('Open a standard http(s) job webpage first.');
  }

  const results = await chrome.scripting.executeScript<CapturedPageData>({
    target: { tabId: tab.id },
    func: () => {
      // Detect any uploaded resume filename
      let resumeFile = '';
      const fileInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="file"]'));
      for (const input of fileInputs) {
        if (input.files && input.files.length > 0) {
          resumeFile = input.files[0].name;
          break;
        }
      }

      // Skip values that look like passwords, API keys, tokens, or SSNs
      const sensitivePattern =
        /(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{16,}|ghp_[0-9A-Za-z]{20,}|password\s*[:=]|bearer\s+[a-z0-9._-]{16,}|\b\d{3}-\d{2}-\d{4}\b)/i;

      // Grab non-sensitive filled textarea answers (e.g., "Why are you interested?")
      const textareas = Array.from(document.querySelectorAll<HTMLTextAreaElement>('textarea'))
        .filter((ta) => {
          const hint = `${ta.name} ${ta.id} ${ta.getAttribute('aria-label') ?? ''}`.toLowerCase();
          if (/password|secret|token|ssn|card|cvv|routing|account/.test(hint)) return false;
          const val = ta.value.trim();
          return val.length > 15 && !sensitivePattern.test(val);
        })
        .map((ta) => ta.value.trim())
        .slice(0, 3);

      const rawText = (document.body?.innerText ?? '').slice(0, 3500);
      const sanitizedText = rawText.replace(
        /(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{16,}|ghp_[0-9A-Za-z]{20,})/g,
        '[REDACTED]',
      );

      return {
        url: window.location.href,
        title: document.title,
        text: sanitizedText,
        resumeFile: resumeFile || undefined,
        notesSnippet: textareas.length > 0 ? textareas.join(' | ').slice(0, 400) : undefined,
      };
    },
  });

  const captured = results?.[0]?.result;
  if (!captured) {
    throw new Error('Could not read content from the active page.');
  }
  return captured;
}

// 2. Read visible emails directly from an open mail.google.com tab
export async function scanOpenGmailTab(): Promise<EmailSnippet[]> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) {
    throw new Error('Please open Gmail (mail.google.com) in your active tab first.');
  }

  let isGmail = false;
  try {
    isGmail = new URL(tab.url).hostname === 'mail.google.com';
  } catch {
    isGmail = false;
  }

  if (!isGmail) {
    throw new Error('Please open Gmail (mail.google.com) in your active tab first.');
  }

  const results = await chrome.scripting.executeScript<EmailSnippet[]>({
    target: { tabId: tab.id },
    func: () => {
      const rows = Array.from(document.querySelectorAll('tr.zA')).slice(0, 30);
      return rows.map((row) => {
        const sender = row.querySelector('.yW span')?.textContent?.trim() || '';
        const subject = row.querySelector('.bog')?.textContent?.trim() || '';
        const snippet = row.querySelector('.y2')?.textContent?.replace(/^\s*-\s*/, '').trim() || '';
        const date = row.querySelector('.xW span')?.getAttribute('title') || '';
        return { sender, subject, snippet, date };
      });
    },
  });

  return results?.[0]?.result ?? [];
}
