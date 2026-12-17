/**
 * Logik des Kontaktformulars: Prüfen, Aufbereiten und Senden.
 * Bewusst ohne Vue, damit sie einfach testbar bleibt.
 */

import emailjs from "@emailjs/browser";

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
  serviceId: string;
  adminTemplateId: string;
  senderTemplateId: string;
  publicKey: string;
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
  else if (firstName.length > LIMITS.name)
    errors.firstName = `Maximal ${LIMITS.name} Zeichen.`;

  if (!lastName) errors.lastName = "Bitte gib deinen Nachnamen ein.";
  else if (lastName.length > LIMITS.name)
    errors.lastName = `Maximal ${LIMITS.name} Zeichen.`;

  if (!email) errors.email = "Bitte gib deine E-Mail-Adresse ein.";
  else if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.email) {
    errors.email = "Bitte gib eine gültige E-Mail-Adresse ein.";
  }

  if (!REASONS.some((reason) => reason.value === values.reason)) {
    errors.reason = "Bitte wähle einen Grund aus.";
  } else if (values.reason === "other") {
    if (!otherReason) errors.otherReason = "Bitte nenne deinen Grund.";
    else if (otherReason.length < 3)
      errors.otherReason = "Bitte etwas genauer (mindestens 3 Zeichen).";
    else if (otherReason.length > LIMITS.otherReason)
      errors.otherReason = `Maximal ${LIMITS.otherReason} Zeichen.`;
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
  return Boolean(
    config.serviceId.trim() &&
    config.adminTemplateId.trim() &&
    config.senderTemplateId.trim() &&
    config.publicKey.trim(),
  );
}

/**
 * Variablen für beide EmailJS-Templates.
 * Template 1: Empfänger (To Email im Dashboard = deine Adresse)
 * Template 2: Absender (To Email im Dashboard = {{email}})
 */
export function buildTemplateParams(values: ContactValues) {
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const reason = reasonText(values);

  return {
    name: `${firstName} ${lastName}`,
    vorname: firstName,
    nachname: lastName,
    email: values.email.trim(),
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

export function isThrottled(
  lastSent: number | null,
  now: number = Date.now(),
): boolean {
  return lastSent !== null && now - lastSent < THROTTLE_MS;
}

/* ---------- Senden über EmailJS ---------- */

export type SendResult =
  | { ok: true; confirmationSent: boolean }
  | { ok: false; reason: "not-configured" | "admin-failed"; message?: string };

export async function sendContact(
  values: ContactValues,
  config: ContactConfig,
): Promise<SendResult> {
  if (!isConfigured(config)) {
    return { ok: false, reason: "not-configured" };
  }

  const templateParams = buildTemplateParams(values);
  const options = { publicKey: config.publicKey.trim() };

  // Zuerst die eigentliche Anfrage an dich senden.
  try {
    await emailjs.send(
      config.serviceId.trim(),
      config.adminTemplateId.trim(),
      templateParams,
      options,
    );
  } catch {
    return {
      ok: false,
      reason: "admin-failed",
      message:
        "Deine Nachricht konnte leider nicht gesendet werden. Bitte versuche es später erneut.",
    };
  }

  // Danach eine Bestätigung an den Besucher senden.
  // Falls nur diese zweite E-Mail fehlschlägt, gilt die Anfrage trotzdem als zugestellt.
  try {
    await emailjs.send(
      config.serviceId.trim(),
      config.senderTemplateId.trim(),
      templateParams,
      options,
    );

    return { ok: true, confirmationSent: true };
  } catch {
    return { ok: true, confirmationSent: false };
  }
}
