<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";

import { CONTACT_CONFIG } from "../data/contactConfig";
import { useContactModal } from "../composables/useContactModal";
import {
  LIMITS,
  REASONS,
  buildMailto,
  emptyValues,
  isThrottled,
  sendContact,
  validate,
} from "../utils/contact";
import type {
  ContactErrors,
  ContactField,
  ContactValues,
} from "../utils/contact";

/* =========================================
   KONTAKT-POPUP
   Geöffnet wird es mit useContactModal().openContact()
========================================= */

const { isOpen, openContact, closeContact } = useContactModal();

type Status = "idle" | "sending" | "success" | "error";

const values = reactive<ContactValues>(emptyValues());
const errors = ref<ContactErrors>({});
const status = ref<Status>("idle");
const errorMessage = ref("");

const dialogElement = ref<HTMLElement | null>(null);
const firstNameInput = ref<HTMLInputElement | null>(null);

const THROTTLE_KEY = "contact:lastSent";

const hasFallback = computed(() => CONTACT_CONFIG.fallbackEmail.trim() !== "");
const mailtoHref = computed(() =>
  buildMailto(values, CONTACT_CONFIG.fallbackEmail),
);

/* id jedes Feldes, damit bei Fehlern das erste fehlerhafte fokussiert wird */

const FIELD_IDS: Record<ContactField, string> = {
  firstName: "cf-first-name",
  lastName: "cf-last-name",
  email: "cf-email",
  reason: "cf-reason",
  otherReason: "cf-other-reason",
  message: "cf-message",
};

function isPhone(): boolean {
  return window.matchMedia("(max-width: 700px)").matches;
}

function readLastSent(): number | null {
  try {
    const raw = sessionStorage.getItem(THROTTLE_KEY);

    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

function writeLastSent() {
  try {
    sessionStorage.setItem(THROTTLE_KEY, String(Date.now()));
  } catch {
    /* Speicher nicht verfügbar – ignorieren */
  }
}

function resetForm() {
  Object.assign(values, emptyValues());

  errors.value = {};
  errorMessage.value = "";
  status.value = "idle";
}

function focusField(field: ContactField) {
  document.getElementById(FIELD_IDS[field])?.focus();
}

async function submit() {
  if (status.value === "sending") {
    return;
  }

  errors.value = validate(values);

  const firstInvalid = (Object.keys(errors.value) as ContactField[])[0];

  if (firstInvalid) {
    focusField(firstInvalid);

    return;
  }

  /* Spam-Falle: Bots füllen das versteckte Feld aus. Sie sehen "Erfolg", es wird nichts gesendet. */

  if (values.botcheck) {
    status.value = "success";

    return;
  }

  if (isThrottled(readLastSent())) {
    status.value = "error";
    errorMessage.value =
      "Bitte warte kurz, bevor du eine weitere Nachricht sendest.";

    return;
  }

  status.value = "sending";
  errorMessage.value = "";

  const result = await sendContact(values, CONTACT_CONFIG);

  if (result.ok) {
    writeLastSent();

    status.value = "success";

    return;
  }

  status.value = "error";

  if (result.reason === "not-configured") {
    errorMessage.value =
      "Das Formular ist noch nicht eingerichtet. Bitte versuche es später erneut.";
  } else if (result.reason === "admin-failed") {
    errorMessage.value =
      "Der Versanddienst konnte die Nachricht nicht annehmen. Bitte versuche es später erneut.";
  } else {
    errorMessage.value =
      result.message ??
      "Beim Versand ist ein Fehler aufgetreten. Bitte versuche es erneut.";
  }
}

function finish() {
  resetForm();
  closeContact();
}

/* ---------- Öffnen / Schliessen ---------- */

watch(isOpen, async (open) => {
  document.body.style.overflow = open ? "hidden" : "";

  if (!open) {
    return;
  }

  /* Nach erfolgreichem Senden startet ein neues Öffnen mit leerem Formular */

  if (status.value === "success") {
    resetForm();
  }

  await nextTick();

  /* Tastatur am Handy nicht automatisch öffnen */

  if (!isPhone()) {
    firstNameInput.value?.focus();
  }
});

/* Escape schliesst, Tab bleibt im Popup (Fokus-Falle) */

function onKeydown(event: KeyboardEvent) {
  if (!isOpen.value) {
    return;
  }

  if (event.key === "Escape") {
    closeContact();

    return;
  }

  if (event.key !== "Tab" || !dialogElement.value) {
    return;
  }

  const focusable = Array.from(
    dialogElement.value.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled])',
    ),
  );

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (!first || !last) {
    return;
  }

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Jedes Element mit dem Attribut data-contact-open öffnet das Popup,
 * zum Beispiel: <button type="button" data-contact-open>Kontakt</button>
 * Dafür braucht der Button weder Import noch Funktion.
 */

function onDocumentClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) {
    return;
  }

  if (event.target.closest("[data-contact-open]")) {
    event.preventDefault();

    openContact();
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  document.addEventListener("click", onDocumentClick);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  document.removeEventListener("click", onDocumentClick);

  document.body.style.overflow = "";
});
</script>

<template>
  <Teleport to="body">
    <Transition name="contact">
      <div
        v-if="isOpen"
        class="contact-modal"
        role="presentation"
        @click.self="closeContact"
      >
        <div
          ref="dialogElement"
          class="contact-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-title"
        >
          <header class="contact-header">
            <div>
              <p class="contact-eyebrow">KONTAKT</p>

              <h2 id="contact-title">Schreib mir eine Nachricht</h2>
            </div>

            <button
              type="button"
              class="contact-close"
              aria-label="Kontaktformular schliessen"
              @click="closeContact"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <!-- Erfolg -->
          <div
            v-if="status === 'success'"
            class="contact-success"
            role="status"
          >
            <span class="contact-success-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>

            <h3>
              Danke{{ values.firstName ? `, ${values.firstName.trim()}` : "" }}!
            </h3>

            <p>
              Deine Nachricht wurde gesendet. Ich melde mich so bald wie möglich
              bei dir.
            </p>

            <button type="button" class="button primary" @click="finish">
              Schliessen
            </button>
          </div>

          <!-- Formular -->
          <form v-else class="contact-form" novalidate @submit.prevent="submit">
            <div v-if="status === 'error'" class="contact-alert" role="alert">
              {{ errorMessage }}

              <a
                v-if="hasFallback"
                :href="mailtoHref"
                class="contact-alert-link"
              >
                Stattdessen mit dem E-Mail-Programm senden
              </a>
            </div>

            <div class="cf-row">
              <div class="cf-field" :class="{ invalid: errors.firstName }">
                <label for="cf-first-name">Vorname</label>

                <input
                  id="cf-first-name"
                  ref="firstNameInput"
                  v-model="values.firstName"
                  type="text"
                  autocomplete="given-name"
                  :maxlength="LIMITS.name"
                  :aria-invalid="!!errors.firstName"
                  :aria-describedby="
                    errors.firstName ? 'cf-first-name-error' : undefined
                  "
                />

                <p
                  v-if="errors.firstName"
                  id="cf-first-name-error"
                  class="cf-error"
                >
                  {{ errors.firstName }}
                </p>
              </div>

              <div class="cf-field" :class="{ invalid: errors.lastName }">
                <label for="cf-last-name">Nachname</label>

                <input
                  id="cf-last-name"
                  v-model="values.lastName"
                  type="text"
                  autocomplete="family-name"
                  :maxlength="LIMITS.name"
                  :aria-invalid="!!errors.lastName"
                  :aria-describedby="
                    errors.lastName ? 'cf-last-name-error' : undefined
                  "
                />

                <p
                  v-if="errors.lastName"
                  id="cf-last-name-error"
                  class="cf-error"
                >
                  {{ errors.lastName }}
                </p>
              </div>
            </div>

            <div class="cf-field" :class="{ invalid: errors.email }">
              <label for="cf-email">E-Mail-Adresse</label>

              <input
                id="cf-email"
                v-model="values.email"
                type="email"
                inputmode="email"
                autocomplete="email"
                :maxlength="LIMITS.email"
                :aria-invalid="!!errors.email"
                :aria-describedby="errors.email ? 'cf-email-error' : undefined"
              />

              <p v-if="errors.email" id="cf-email-error" class="cf-error">
                {{ errors.email }}
              </p>
            </div>

            <div class="cf-field" :class="{ invalid: errors.reason }">
              <label for="cf-reason">Grund der Anfrage</label>

              <div class="cf-select">
                <select
                  id="cf-reason"
                  v-model="values.reason"
                  :aria-invalid="!!errors.reason"
                  :aria-describedby="
                    errors.reason ? 'cf-reason-error' : undefined
                  "
                >
                  <option value="" disabled>Bitte wählen …</option>

                  <option
                    v-for="reason in REASONS"
                    :key="reason.value"
                    :value="reason.value"
                  >
                    {{ reason.label }}
                  </option>
                </select>

                <svg class="cf-chevron" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>

              <p v-if="errors.reason" id="cf-reason-error" class="cf-error">
                {{ errors.reason }}
              </p>
            </div>

            <!-- Erscheint nur bei "Andere" -->
            <Transition name="cf-expand">
              <div v-if="values.reason === 'other'" class="cf-extra">
                <div>
                  <div
                    class="cf-field"
                    :class="{ invalid: errors.otherReason }"
                  >
                    <label for="cf-other-reason">Dein Grund</label>

                    <input
                      id="cf-other-reason"
                      v-model="values.otherReason"
                      type="text"
                      placeholder="Worum geht es?"
                      :maxlength="LIMITS.otherReason"
                      :aria-invalid="!!errors.otherReason"
                      :aria-describedby="
                        errors.otherReason ? 'cf-other-reason-error' : undefined
                      "
                    />

                    <p
                      v-if="errors.otherReason"
                      id="cf-other-reason-error"
                      class="cf-error"
                    >
                      {{ errors.otherReason }}
                    </p>
                  </div>
                </div>
              </div>
            </Transition>

            <div class="cf-field" :class="{ invalid: errors.message }">
              <label for="cf-message">Nachricht</label>

              <textarea
                id="cf-message"
                v-model="values.message"
                rows="5"
                :maxlength="LIMITS.messageMax"
                :aria-invalid="!!errors.message"
                :aria-describedby="
                  errors.message ? 'cf-message-error' : undefined
                "
              ></textarea>

              <div class="cf-meta">
                <p v-if="errors.message" id="cf-message-error" class="cf-error">
                  {{ errors.message }}
                </p>

                <span class="cf-counter">
                  {{ values.message.length }} / {{ LIMITS.messageMax }}
                </span>
              </div>
            </div>

            <!-- Spam-Falle: für Menschen unsichtbar -->
            <div class="cf-hp" aria-hidden="true">
              <label>
                Nicht ausfüllen
                <input
                  v-model="values.botcheck"
                  type="checkbox"
                  tabindex="-1"
                  autocomplete="off"
                />
              </label>
            </div>

            <p class="cf-note">
              Deine Angaben werden über den Dienst
              {{ CONTACT_CONFIG.providerName }}
              per E-Mail an mich übermittelt und nur zur Beantwortung deiner
              Anfrage verwendet.
            </p>

            <div class="cf-actions">
              <button
                type="button"
                class="button secondary"
                @click="closeContact"
              >
                Abbrechen
              </button>

              <button
                type="submit"
                class="button primary"
                :disabled="status === 'sending'"
              >
                <span
                  v-if="status === 'sending'"
                  class="cf-spinner"
                  aria-hidden="true"
                ></span>

                {{
                  status === "sending" ? "Wird gesendet …" : "Nachricht senden"
                }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
