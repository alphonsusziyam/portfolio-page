/**
 * Einstellungen für das Kontaktformular (ContactModal.vue).
 * Der Versand erfolgt über EmailJS, damit sowohl der Empfänger
 * als auch der Absender eine E-Mail erhalten können.
 */

import type { ContactConfig } from "../utils/contact";

export const CONTACT_CONFIG: ContactConfig = {
  /** EmailJS: Email Services -> Service ID */
  serviceId: "service_cgvwhj2",

  /** EmailJS: Template für die Nachricht an dich */
  adminTemplateId: "template_r8flksf",

  /** EmailJS: Template für die Bestätigung an den Besucher */
  senderTemplateId: "template_vqtzqlr",

  /** EmailJS: Account -> Public Key */
  publicKey: "HjgE79YMSxMRb9b3g",

  /** Name des Versanddienstes (Datenschutz-Hinweis im Formular) */
  providerName: "EmailJS",

  /** Optionaler Notfall-Link; leer = deaktiviert */
  fallbackEmail: "",
};
