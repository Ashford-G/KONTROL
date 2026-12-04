/**
 * KONTROL 3D Motion & Specular Glare Engine
 * Pure client-side UI enhancement — zero backend or database side effects.
 * Adds smooth 3D perspective tilt and dynamic specular spotlight tracking
 * to elevated cards, modals, and the login showcase.
 */

const TILT_SELECTOR =
  ".stat-card, .resource-card, .report-card, .control-stats > div, .auth-preview, .auth-form-wrap, .plan-card";

const MAX_TILT_DEG = 7;

export function init3DInteractions(): () => void {
  if (typeof window === "undefined") return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");

  if (reducedMotion.matches || coarsePointer.matches) {
    return () => {};
  }

  let activeCard: HTMLElement | null = null;
  let rafId = 0;

  const resetCard = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
    el.style.removeProperty("--mx");
    el.style.removeProperty("--my");
    el.classList.remove("is-tilting");
  };

  const onPointerMove = (event: PointerEvent) => {
    const target = event.target as HTMLElement | null;
    const card = target?.closest<HTMLElement>(TILT_SELECTOR) ?? null;

    if (card !== activeCard) {
      resetCard(activeCard);
      activeCard = card;
    }

    if (!card) return;

    const clientX = event.clientX;
    const clientY = event.clientY;

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = (clientX - rect.left) / rect.width;
      const relY = (clientY - rect.top) / rect.height;

      const isLarge = rect.width > 420 || card.classList.contains("auth-form-wrap");
      const limit = isLarge ? 3.5 : MAX_TILT_DEG;

      const rotateY = (relX - 0.5) * (limit * 2);
      const rotateX = (0.5 - relY) * (limit * 2);

      card.classList.add("is-tilting");
      card.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(relX * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(relY * 100).toFixed(1)}%`);
    });
  };

  const onPointerLeave = () => {
    if (rafId) cancelAnimationFrame(rafId);
    resetCard(activeCard);
    activeCard = null;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave, { passive: true });
  window.addEventListener("blur", onPointerLeave);

  return () => {
    if (rafId) cancelAnimationFrame(rafId);
    resetCard(activeCard);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("blur", onPointerLeave);
  };
}
