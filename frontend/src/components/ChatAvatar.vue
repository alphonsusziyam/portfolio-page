<script setup lang="ts">
import { computed } from "vue";

// Bisherige Bilder für die kleinen Avatare
import idleAvatar from "../assets/ziyam-avatar.png";
import speakingAvatar from "../assets/ziyam-avatar-speaking.gif";

// Neue, breite Bilder für den oberen Widget-Bereich
import heroIdleAvatar from "../assets/ziyam-avatar-hero.png";
import heroSpeakingAvatar from "../assets/ziyam-avatar-hero-speaking.gif";

const props = withDefaults(
  defineProps<{
    speaking?: boolean;
    size?: number;
    alt?: string;
    variant?: "compact" | "hero";
  }>(),
  {
    speaking: false,
    size: 76,
    alt: "Avatar von Ziyam",
    variant: "compact",
  },
);

const avatarSource = computed(() => {
  if (props.variant === "hero") {
    return props.speaking ? heroSpeakingAvatar : heroIdleAvatar;
  }

  return props.speaking ? speakingAvatar : idleAvatar;
});
</script>

<template>
  <div
    class="chat-avatar"
    :class="[`chat-avatar--${variant}`, { 'chat-avatar--speaking': speaking }]"
    :style="
      variant === 'compact' ? { '--avatar-size': `${size}px` } : undefined
    "
    :aria-label="speaking ? 'Avatar spricht' : 'Avatar'"
    role="img"
  >
    <img
      class="chat-avatar__image"
      :src="avatarSource"
      :alt="alt"
      draggable="false"
    />

    <span
      v-if="variant === 'compact'"
      class="chat-avatar__status"
      :class="{ 'is-speaking': speaking }"
    />
  </div>
</template>
