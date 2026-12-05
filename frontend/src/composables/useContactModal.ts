import { readonly, ref } from "vue";

/**
 * Steuert das Kontakt-Popup. Von überall aufrufbar:
 *
 *   const { openContact } = useContactModal();
 *   <button @click="openContact">Nachricht schreiben</button>
 */

const open = ref(false);

/** Element, das das Popup geöffnet hat (bekommt beim Schliessen den Fokus zurück) */
let opener: HTMLElement | null = null;

export function useContactModal() {
  function openContact() {
    opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    open.value = true;
  }

  function closeContact() {
    open.value = false;

    opener?.focus();
    opener = null;
  }

  return { isOpen: readonly(open), openContact, closeContact };
}
