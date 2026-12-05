/**
 * Logik des Kontaktformulars: Prüfen, Aufbereiten und Senden.
 * Bewusst ohne Vue, damit sie einfach testbar bleibt.
 */

export type ReasonValue = "project" | "job" | "other";

export const REASONS: { value: ReasonValue; label: string }[] = [
  { value: "project", label: "Potenzielles Projekt für mich" },
  { value: "job", label: "Jobangebot" },
  { value: "other", label: "Andere" },
];

export interface ContactValues {
  firstName: string;
  lastName: string;
  email: string;
  reason: ReasonValue | "";
  /** nur bei reason = "other" */
  otherReason: string;
  message: string;
  /** Spam-Falle: bleibt bei Menschen leer, Bots füllen sie aus */
  botcheck: boolean;
}

export type ContactField =
  | "firstName"
  | "lastName"
  | "email"
  | "reason"
  | "otherReason"
  | "message";

export type ContactErrors = Partial<Record<ContactField, string>>;

export interface ContactConfig {
  accessKey: string;
  endpoint: string;
  providerName: string;
  fallbackEmail: string;
}

export const LIMITS = {
  name: 60,
  email: 120,
  otherReason: 100,
  messageMin: 10,
  messageMax: 2000,
};

/** Mindestabstand zwischen zwei Nachrichten (Schutz vor Doppelklick und Missbrauch) */
export const THROTTLE_MS = 60_000;

export function emptyValues(): ContactValues {
  return {
    firstName: "",
    lastName: "",
    email: "",
    reason: "",
    otherReason: "",
    message: "",
    botcheck: false,
  };
}

/* ---------- Prüfen ---------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validate(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};

  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const email = values.email.trim();
  const otherReason = values.otherReason.trim();
  const message = values.message.trim();

  if (!firstName) errors.firstName = "Bitte gib deinen Vornamen ein.";
  else if (firstName.length > LIMITS.name) errors.firstName = `Maximal ${LIMITS.name} Zeichen.`;

  if (!lastName) errors.lastName = "Bitte gib deinen Nachnamen ein.";
  else if (lastName.length > LIMITS.name) errors.lastName = `Maximal ${LIMITS.name} Zeichen.`;

  if (!email) errors.email = "Bitte gib deine E-Mail-Adresse ein.";
  else if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.email) {
    errors.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
  }

  if (!REASONS.some((reason) => reason.value === values.reason)) {
    errors.reason = "Bitte wähle einen Grund aus.";
  } else if (values.reason === "other") {
    if (!otherReason) errors.otherReason = "Bitte nenne deinen Grund.";
    else if (otherReason.length < 3) errors.otherReason = "Bitte etwas genauer (mindestens 3 Zeichen).";
    else if (otherReason.length > LIMITS.otherReason) errors.otherReason = `Maximal ${LIMITS.otherReason} Zeichen.`;
  }

  if (message.length < LIMITS.messageMin) {
    errors.message = `Bitte schreibe mindestens ${LIMITS.messageMin} Zeichen.`;
  } else if (message.length > LIMITS.messageMax) {
    errors.message = `Maximal ${LIMITS.messageMax} Zeichen.`;
  }

  return errors;
}

/* ---------- Aufbereiten ---------- */

export function reasonText(values: ContactValues): string {
  if (values.reason === "other") {
    return `Andere: ${values.otherReason.trim()}`;
  }

  return REASONS.find((reason) => reason.value === values.reason)?.label ?? "";
}

export function isConfigured(config: ContactConfig): boolean {
  const key = config.accessKey.trim();

  return key.length > 0 && !key.startsWith("DEIN_");
}

export function buildPayload(values: ContactValues, config: ContactConfig) {
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const reason = reasonText(values);

  return {
    access_key: config.accessKey.trim(),
    subject: `Kontaktformular: ${reason} (${firstName} ${lastName})`,
    from_name: "Portfolio-Kontaktformular",
    name: `${firstName} ${lastName}`,
    email: values.email.trim(),
    vorname: firstName,
    nachname: lastName,
    grund: reason,
    message: values.message.trim(),
  };
}

/** Notfall-Link: öffnet das E-Mail-Programm des Besuchers */
export function buildMailto(values: ContactValues, to: string): string {
  const reason = reasonText(values);

  const body = [
    `Name: ${values.firstName.trim()} ${values.lastName.trim()}`,
    `E-Mail: ${values.email.trim()}`,
    `Grund: ${reason}`,
    "",
    values.message.trim().slice(0, 1500),
  ].join("\n");

  const subject = `Kontaktformular: ${reason}`;

  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* ---------- Schutz vor zu häufigem Senden ---------- */

export function isThrottled(lastSent: number | null, now: number = Date.now()): boolean {
  return lastSent !== null && now - lastSent < THROTTLE_MS;
}

/* ---------- Senden ---------- */

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "not-configured" | "network" | "rejected"; message?: string };

export async function sendContact(
  values: ContactValues,
  config: ContactConfig,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 10_000,
): Promise<SendResult> {
  if (!isConfigured(config)) {
    return { ok: false, reason: "not-configured" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(buildPayload(values, config)),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as {
      success?: boolean;
      message?: string;
    } | null;

    if (response.ok && data?.success === true) {
      return { ok: true };
    }

    return { ok: false, reason: "rejected", message: data?.message };
  } catch {
    return { ok: false, reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}
