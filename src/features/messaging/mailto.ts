const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(normalizeEmail(value));
}

export interface MailRecipients {
  to: string[];
  bcc: string[];
}

// A single recipient goes in To; for several, To stays empty and everyone is in Bcc so parents do not see each other.
export function splitRecipients(addresses: string[]): MailRecipients {
  const unique = [...new Set(addresses.map(normalizeEmail))];
  return unique.length <= 1 ? { to: unique, bcc: [] } : { to: [], bcc: unique };
}

export function buildMailto({ to, bcc }: MailRecipients, subject: string, body: string): string {
  const params = [`subject=${encodeURIComponent(subject)}`, `body=${encodeURIComponent(body)}`];
  if (bcc.length > 0) params.unshift(`bcc=${bcc.map(encodeURIComponent).join(",")}`);
  return `mailto:${to.map(encodeURIComponent).join(",")}?${params.join("&")}`;
}

// Mail clients and browsers truncate or reject very long links.
export const MAILTO_LENGTH_WARNING = 1800;
