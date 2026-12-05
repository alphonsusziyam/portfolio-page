/**
 * Einstellungen für das Kontaktformular (ContactModal.vue).
 *
 * GitLab Pages / GitHub Pages können selbst keine E-Mails verschicken.
 * Deshalb sendet das Formular die Daten an den Dienst Web3Forms, der sie
 * als E-Mail an dich weiterleitet (kostenlos, 250 Nachrichten pro Monat).
 *
 * Einrichten (2 Minuten):
 *  1. https://web3forms.com öffnen, deine E-Mail-Adresse eingeben
 *  2. Den "Access Key" aus der Mail hier unten bei accessKey eintragen
 *  3. Optional im Web3Forms-Dashboard die erlaubte Domain eintragen
 *
 * Der Access Key ist dafür gemacht, öffentlich im Code zu stehen. Er zeigt
 * nicht deine E-Mail-Adresse, nur der Dienst kennt das Ziel.
 */

import type { ContactConfig } from "../utils/contact";

export const CONTACT_CONFIG: ContactConfig = {
  /** Dein Web3Forms Access Key */
  accessKey: "fe200603-4038-4c65-aacf-a99144fc4e65",

  /** Adresse des Versanddienstes */
  endpoint: "https://api.web3forms.com/submit",

  /** Name des Dienstes (steht im Datenschutz-Hinweis des Formulars) */
  providerName: "Web3Forms",

  /**
   * Nur für den Notfall: Wenn der Versand nicht klappt, kann der Besucher
   * die Nachricht stattdessen mit seinem E-Mail-Programm senden.
   * Leer lassen ("") = kein Notfall-Link. Achtung: Eine hier eingetragene
   * Adresse steht für alle sichtbar im Quelltext.
   */
  fallbackEmail: "",
};
