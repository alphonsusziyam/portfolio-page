<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { RouterLink } from "vue-router";
import ChatAvatar from "./ChatAvatar.vue";

import { FALLBACK, GREETING, faq } from "../data/faq";
import type { FaqLink } from "../data/faq";
import { findAnswer } from "../utils/faqMatcher";

interface ChatMessage {
  id: number;
  role: "bot" | "user";
  text: string;
  links?: FaqLink[];
}

const open = ref(false);
const draft = ref("");
const typing = ref(false);
const speaking = ref(false);
const soundEnabled = ref(true);
const availableVoices = ref<SpeechSynthesisVoice[]>([]);
const selectedVoiceURI = ref("");
const messages = ref<ChatMessage[]>([{ id: 1, role: "bot", text: GREETING }]);
const askedIds = ref<string[]>([]);

const listElement = ref<HTMLElement | null>(null);
const inputElement = ref<HTMLInputElement | null>(null);
const fabElement = ref<HTMLButtonElement | null>(null);

let nextId = 2;
let replyTimer: number | undefined;
let activeUtterance: SpeechSynthesisUtterance | null = null;

const suggestions = computed(() =>
  faq.filter((entry) => !askedIds.value.includes(entry.id)).slice(0, 6),
);

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isPhone(): boolean {
  return window.matchMedia("(max-width: 700px)").matches;
}

function scrollToEnd() {
  void nextTick(() => {
    if (listElement.value)
      listElement.value.scrollTop = listElement.value.scrollHeight;
  });
}

function push(role: ChatMessage["role"], text: string, links?: FaqLink[]) {
  messages.value.push({ id: nextId++, role, text, links });
  scrollToEnd();
}

function stopSpeech() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
  speaking.value = false;
}

// Browser stellen kein verlässliches Geschlechtsmerkmal bereit.
// Deshalb werden bekannte weibliche Voice-Namen aus der Liste ausgefiltert.
const femaleVoiceNamePattern =
  /female|woman|weiblich|frau|sandra|anna|petra|helena|katja|sabine|monika|julia|lisa|laura|maria|sophie|clara|eva|nicole| kerstin/i;

function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  availableVoices.value = window.speechSynthesis
    .getVoices()
    .filter(
      (voice) =>
        voice.lang.toLowerCase().startsWith("de") &&
        !femaleVoiceNamePattern.test(voice.name),
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  if (
    !availableVoices.value.some(
      (voice) => voice.voiceURI === selectedVoiceURI.value,
    )
  ) {
    const preferred = availableVoices.value.find((voice) =>
      /male|masculine|männlich|markus|hans|stefan|thomas|daniel|david|alexander|bernd|rainer|klaus|ralf|andreas/i.test(
        voice.name,
      ),
    );
    selectedVoiceURI.value =
      preferred?.voiceURI ?? availableVoices.value[0]?.voiceURI ?? "";
  }
}

function getSelectedVoice(): SpeechSynthesisVoice | null {
  return (
    availableVoices.value.find(
      (voice) => voice.voiceURI === selectedVoiceURI.value,
    ) ?? null
  );
}

function playUtterance(utterance: SpeechSynthesisUtterance) {
  utterance.onstart = () => {
    activeUtterance = utterance;
    speaking.value = true;
  };
  const finish = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
      speaking.value = false;
    }
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  activeUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

function previewVoice() {
  if (!("speechSynthesis" in window)) return;
  stopSpeech();
  const utterance = new SpeechSynthesisUtterance(
    "Hallo! Schön, dass du da bist. Wie kann ich dir helfen?",
  );
  const voice = getSelectedVoice();
  utterance.lang = voice?.lang ?? "de-CH";
  utterance.rate = 0.96;
  utterance.pitch = 0.9;
  if (voice) utterance.voice = voice;
  playUtterance(utterance);
}

function speakAnswer(text: string) {
  stopSpeech();
  if (!soundEnabled.value || !("speechSynthesis" in window)) return;

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = getSelectedVoice();
  utterance.lang = voice?.lang ?? "de-CH";
  utterance.rate = 0.96;
  utterance.pitch = 0.9;
  utterance.volume = 1;
  if (voice) utterance.voice = voice;
  playUtterance(utterance);
}

function onVoiceChange(event: Event) {
  selectedVoiceURI.value = (event.target as HTMLSelectElement).value;
  try {
    localStorage.setItem("chat-selected-voice", selectedVoiceURI.value);
  } catch {
    // Lokaler Speicher kann im Browser deaktiviert sein.
  }
}

function toggleSound() {
  soundEnabled.value = !soundEnabled.value;
  if (!soundEnabled.value) stopSpeech();
}

function ask(question: string, faqId?: string) {
  const text = question.trim();
  if (!text || typing.value) return;

  push("user", text);
  draft.value = "";
  typing.value = true;
  stopSpeech();
  scrollToEnd();

  const entry = faqId
    ? (faq.find((item) => item.id === faqId) ?? null)
    : findAnswer(text, faq);

  replyTimer = window.setTimeout(
    () => {
      typing.value = false;
      if (entry) {
        askedIds.value.push(entry.id);
        push("bot", entry.answer, entry.links);
        speakAnswer(entry.answer);
      } else {
        push("bot", FALLBACK.text, FALLBACK.links);
        speakAnswer(FALLBACK.text);
      }
    },
    prefersReducedMotion() ? 0 : 500,
  );
}

async function toggle() {
  open.value = !open.value;
  if (open.value) {
    await nextTick();
    scrollToEnd();
    if (!isPhone()) inputElement.value?.focus();
  } else {
    fabElement.value?.focus();
  }
}

function close() {
  stopSpeech();
  if (open.value) void toggle();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") close();
}

watch(open, (isOpen) => {
  document.body.style.overflow = isOpen && isPhone() ? "hidden" : "";
});

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
  if ("speechSynthesis" in window) {
    try {
      selectedVoiceURI.value =
        localStorage.getItem("chat-selected-voice") ?? "";
    } catch {
      // Lokaler Speicher kann im Browser deaktiviert sein.
    }
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
  if ("speechSynthesis" in window) {
    window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
  }
  window.clearTimeout(replyTimer);
  stopSpeech();
  document.body.style.overflow = "";
});
</script>

<template>
  <div class="chat">
    <Transition name="chat-fade">
      <div v-if="open" class="chat-backdrop" @click="close"></div>
    </Transition>

    <Transition name="chat">
      <section
        v-if="open"
        id="chat-panel"
        class="chat-panel"
        role="dialog"
        aria-label="Fragen und Antworten"
      >
        <header class="chat-header">
          <div class="chat-header-copy">
            <h2>Fragen &amp; Antworten</h2>
            <p>
              <span
                class="chat-online-indicator"
                :class="{ 'is-speaking': typing || speaking }"
              ></span>
              {{
                typing
                  ? "Schreibt gerade ..."
                  : speaking
                    ? "Spricht ..."
                    : "Automatischer Assistent"
              }}
            </p>
          </div>

          <div class="chat-header-actions">
            <label class="chat-voice-picker" title="Sprechstimme auswählen">
              <span class="sr-only">Sprechstimme</span>
              <select
                :value="selectedVoiceURI"
                aria-label="Sprechstimme auswählen"
                @change="onVoiceChange"
              >
                <option v-if="!availableVoices.length" value="">
                  Keine passende deutsche Stimme
                </option>
                <option
                  v-for="voice in availableVoices"
                  :key="voice.voiceURI"
                  :value="voice.voiceURI"
                >
                  {{ voice.name }} ({{ voice.lang }})
                </option>
              </select>
            </label>
            <button
              class="chat-voice-test"
              type="button"
              :disabled="!availableVoices.length"
              title="Stimme testen"
              aria-label="Stimme testen"
              @click="previewVoice"
            >
              Test
            </button>
            <button
              class="chat-sound-toggle"
              type="button"
              :aria-label="
                soundEnabled
                  ? 'Sprachausgabe ausschalten'
                  : 'Sprachausgabe einschalten'
              "
              :aria-pressed="soundEnabled"
              :title="
                soundEnabled
                  ? 'Sprachausgabe ausschalten'
                  : 'Sprachausgabe einschalten'
              "
              @click="toggleSound"
            >
              <svg v-if="soundEnabled" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
              </svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                <path d="m17 9 5 6m0-6-5 6" />
              </svg>
            </button>
            <button
              class="chat-close"
              type="button"
              aria-label="Chat schliessen"
              @click="close"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </header>

        <div class="chat-hero">
          <ChatAvatar
            :speaking="typing || speaking"
            variant="hero"
            alt="Virtueller Assistent"
          />
          <div class="chat-hero-decoration" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
        </div>

        <div ref="listElement" class="chat-messages" aria-live="polite">
          <div
            v-for="message in messages"
            :key="message.id"
            class="chat-message-row"
            :class="`chat-message-row--${message.role}`"
          >
            <ChatAvatar
              v-if="message.role === 'bot'"
              :speaking="
                speaking && message.id === messages[messages.length - 1]?.id
              "
              :size="48"
            />
            <div class="chat-bubble" :class="message.role">
              <p>{{ message.text }}</p>
              <div v-if="message.links?.length" class="chat-links">
                <template v-for="link in message.links" :key="link.label">
                  <RouterLink
                    v-if="link.to"
                    :to="link.to"
                    class="chat-link"
                    @click="close"
                  >
                    {{ link.label }} →
                  </RouterLink>
                  <a
                    v-else
                    :href="link.href"
                    class="chat-link"
                    target="_blank"
                    rel="noopener noreferrer"
                    >{{ link.label }} ↗</a
                  >
                </template>
              </div>
            </div>
          </div>

          <div v-if="typing" class="chat-message-row chat-message-row--bot">
            <ChatAvatar :speaking="true" :size="48" />
            <div
              class="chat-bubble bot chat-typing"
              aria-label="Der Assistent schreibt"
            >
              <span></span><span></span><span></span>
            </div>
          </div>
        </div>

        <div v-if="suggestions.length" class="chat-suggestions">
          <button
            v-for="item in suggestions"
            :key="item.id"
            type="button"
            class="chat-chip"
            @click="ask(item.question, item.id)"
          >
            {{ item.question }}
          </button>
        </div>

        <form class="chat-form" @submit.prevent="ask(draft)">
          <input
            ref="inputElement"
            v-model="draft"
            type="text"
            placeholder="Frage stellen ..."
            aria-label="Deine Frage"
            autocomplete="off"
            maxlength="200"
            enterkeyhint="send"
          />
          <button
            class="chat-send"
            type="submit"
            aria-label="Frage senden"
            :disabled="!draft.trim()"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </form>
      </section>
    </Transition>

    <button
      ref="fabElement"
      class="chat-fab"
      type="button"
      :aria-expanded="open"
      aria-controls="chat-panel"
      :aria-label="open ? 'Chat schliessen' : 'Fragen stellen'"
      @click="toggle"
    >
      <svg v-if="!open" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M21 11.5a8.5 8.5 0 0 1-12.4 7.55L3 20.5l1.45-5.2A8.5 8.5 0 1 1 21 11.5z"
        />
      </svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </div>
</template>
