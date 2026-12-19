"use client";

import { useEffect, useState } from "react";
import { products } from "@/config/store";
import { createEmptyDraft, isProductId, ORDER_STORAGE_KEY, sanitizeDraft, type OrderDraft } from "@/lib/order";

export function useOrderDraft({ preselectFromUrl = false }: { preselectFromUrl?: boolean } = {}) {
  const [draft, setDraft] = useState<OrderDraft>(createEmptyDraft);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let next = createEmptyDraft();
    try {
      const saved = window.localStorage.getItem(ORDER_STORAGE_KEY);
      if (saved) next = sanitizeDraft(JSON.parse(saved));
    } catch {
      // Browsers can block storage; checkout still works for this visit.
    }
    const selected = preselectFromUrl ? new URLSearchParams(window.location.search).get("product") : null;
    if (isProductId(selected) && products.find((product) => product.id === selected)?.inStock && !next.quantities[selected]) {
      next.quantities[selected] = 1;
    }
    // A microtask avoids a synchronous render inside an effect. The cleanup
    // also keeps a Strict Mode replay from consuming the product deep link.
    queueMicrotask(() => {
      if (cancelled) return;
      setDraft(next);
      setReady(true);
      if (selected) window.history.replaceState(window.history.state, "", "/order");
    });
    return () => { cancelled = true; };
  }, [preselectFromUrl]);

  useEffect(() => {
    if (!ready) return;
    try { window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(draft)); } catch { /* Storage unavailable. */ }
  }, [draft, ready]);

  function saveNow() {
    try { window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(draft)); } catch { /* Storage unavailable. */ }
  }

  function clearDraft() {
    setReady(false);
    try { window.localStorage.removeItem(ORDER_STORAGE_KEY); } catch { /* Storage unavailable. */ }
  }

  return { draft, setDraft, ready, saveNow, clearDraft };
}
