"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { formatPrice } from "@/lib/format";
import { createWhatsAppOrderUrl } from "@/lib/whatsapp";
import { getWhatsAppNumber } from "@/lib/social";
import { checkoutResponseSchema } from "@/lib/checkout";
import type { z } from "zod";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  variantId: string | null;
  variantName: string | null;
  quantity: number;
  stock: number;
  unitPriceCents: number;
};

type CartContextValue = {
  items: CartItem[];
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addItem: (item: CartItem) => string | null;
  setQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const storageKey = "basura-cart-v1";
const storageEvent = "basura-cart-updated";

function keyOf(item: Pick<CartItem, "productId" | "variantId">) {
  return `${item.productId}:${item.variantId ?? "unico"}`;
}

function parseStoredItems(value: string | null): CartItem[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is CartItem =>
      Boolean(
        item &&
        typeof item.productId === "string" &&
        typeof item.slug === "string" &&
        typeof item.name === "string" &&
        (typeof item.imageUrl === "string" || item.imageUrl === null) &&
        (typeof item.variantId === "string" || item.variantId === null) &&
        (typeof item.variantName === "string" || item.variantName === null) &&
        Number.isInteger(item.stock) && item.stock >= 0 &&
        Number.isInteger(item.unitPriceCents) && item.unitPriceCents >= 0 &&
        Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= 99,
      ),
    );
  } catch {
    return [];
  }
}

function subscribeToCart(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(storageEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(storageEvent, callback);
  };
}

function readCartSnapshot() {
  return window.localStorage.getItem(storageKey) ?? "[]";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const storedItems = useSyncExternalStore(subscribeToCart, readCartSnapshot, () => "[]");
  const items = useMemo(() => parseStoredItems(storedItems), [storedItems]);
  const [isOpen, setOpen] = useState(false);

  const updateItems = useCallback((update: (current: CartItem[]) => CartItem[]) => {
    const current = parseStoredItems(readCartSnapshot());
    window.localStorage.setItem(storageKey, JSON.stringify(update(current)));
    window.dispatchEvent(new Event(storageEvent));
  }, []);

  const addItem = useCallback((item: CartItem) => {
    if (item.stock <= 0) return "Esta prenda está agotada.";
    const key = keyOf(item);
    let error: string | null = null;
    updateItems((current) => {
      const existing = current.find((line) => keyOf(line) === key);
      const nextQuantity = (existing?.quantity ?? 0) + item.quantity;
      if (nextQuantity > item.stock) {
        error = `Solo quedan ${item.stock} unidades disponibles.`;
        return current;
      }
      if (existing) {
        return current.map((line) =>
          keyOf(line) === key
            ? { ...line, quantity: nextQuantity, stock: item.stock }
            : line,
        );
      }
      return [...current, item];
    });
    return error;
  }, [updateItems]);

  const setQuantity = useCallback((key: string, quantity: number) => {
    updateItems((current) =>
      current.map((item) =>
        keyOf(item) === key
          ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock, 99)) }
          : item,
      ),
    );
  }, [updateItems]);

  const removeItem = useCallback((key: string) => {
    updateItems((current) => current.filter((item) => keyOf(item) !== key));
  }, [updateItems]);

  const value = useMemo(
    () => ({ items, isOpen, setOpen, addItem, setQuantity, removeItem }),
    [items, isOpen, addItem, setQuantity, removeItem],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <CartDrawer />
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart debe usarse dentro de CartProvider.");
  return context;
}

function CartDrawer() {
  const { items, isOpen, setOpen, setQuantity, removeItem } = useCart();
  const panelRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [quote, setQuote] = useState<{ key: string; data?: z.infer<typeof checkoutResponseSchema>; error?: string } | null>(null);
  const [quoteAttempt, setQuoteAttempt] = useState(0);
  const requestKey = JSON.stringify({
    items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
    ...(couponCode ? { couponCode } : {}),
  });
  const currentQuote = quote?.key === requestKey ? quote : null;
  const total = currentQuote?.data?.items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
  const whatsappNumber = getWhatsAppNumber();

  useEffect(() => {
    if (!isOpen || !items.length) return;
    const controller = new AbortController();
    async function refreshQuote() {
      try {
        const response = await fetch("/api/checkout/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestKey,
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error : "No se pudo verificar la bolsa.";
          setQuote({ key: requestKey, error: message });
          return;
        }
        const parsed = checkoutResponseSchema.safeParse(result);
        if (!parsed.success) {
          setQuote({ key: requestKey, error: "La respuesta de la bolsa no es válida. Intentá nuevamente." });
          return;
        }
        setQuote({ key: requestKey, data: parsed.data });
      } catch (quoteError) {
        if (controller.signal.aborted) return;
        console.error("Unable to calculate cart prices.", quoteError);
        setQuote({ key: requestKey, error: "No se pudo verificar la bolsa. Revisá tu conexión." });
      }
    }
    void refreshQuote();
    return () => controller.abort();
  }, [isOpen, items.length, requestKey, quoteAttempt]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLButtonElement>(".cart-close")?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus.current?.focus();
    };
  }, [isOpen, setOpen]);

  async function checkout() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/checkout/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity })),
          ...(couponCode ? { couponCode } : {}),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error
            : "No se pudo verificar el carrito. Probá de nuevo.";
        setError(message);
        return;
      }
      const verified = checkoutResponseSchema.safeParse(result);
      if (!verified.success) {
        setError("La respuesta de la bolsa no es válida. Intentá nuevamente.");
        return;
      }
      if (JSON.stringify(verified.data) !== JSON.stringify(currentQuote?.data)) {
        setQuote({ key: requestKey, data: verified.data });
        setError("Los precios o descuentos cambiaron. Revisá el total y volvé a continuar.");
        return;
      }
      const url = createWhatsAppOrderUrl(
        whatsappNumber,
        verified.data.items.map((item) => ({
          name: item.name,
          variant: item.variantName,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
          discountPercent: item.discountPercent,
        })),
        formatPrice,
        verified.data.couponCode,
      );
      window.location.assign(url);
    } catch (checkoutError) {
      console.error("Unable to create the WhatsApp link.", checkoutError);
      setError("No se pudo preparar el enlace. Revisá tu conexión y volvé a intentar.");
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  return (
    <>
      <button className="cart-backdrop" onClick={() => setOpen(false)} aria-label="Cerrar carrito" />
      <aside ref={panelRef} className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabIndex={-1}>
        <div className="cart-head">
          <div>
            <p className="eyebrow">SELECCIÓN EN CURSO</p>
            <h2 id="cart-title">TU BOLSA</h2>
          </div>
          <button className="cart-close" onClick={() => setOpen(false)} aria-label="Cerrar carrito">✕</button>
        </div>
        {items.length ? (
          <>
            <div className="cart-lines">
              {items.map((item) => {
                const key = keyOf(item);
                const verifiedItem = currentQuote?.data?.items.find((entry) => entry.productId === item.productId && entry.variantId === item.variantId);
                return (
                  <article className="cart-line" key={key}>
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="cart-thumb" src={item.imageUrl} alt="" />
                    ) : <div className="cart-thumb image-placeholder" aria-hidden="true">B!</div>}
                    <div>
                      <h3>{item.name}</h3>
                      {item.variantName && <p>{item.variantName}</p>}
                      <p>{verifiedItem ? <>
                        {verifiedItem.discountPercent > 0 && <><s>{formatPrice(verifiedItem.originalPriceCents)}</s>{" "}</>}
                        {formatPrice(verifiedItem.unitPriceCents)}
                        {verifiedItem.discountPercent > 0 && ` · ${verifiedItem.discountPercent}% OFF`}
                      </> : currentQuote?.error ? "PRECIO NO VERIFICADO" : "VERIFICANDO PRECIO"}</p>
                      <div className="quantity-control" aria-label={`Cantidad de ${item.name}`}>
                        <button onClick={() => setQuantity(key, item.quantity - 1)} disabled={loading} aria-label="Restar una unidad">−</button>
                        <span>{item.quantity}</span>
                        <button
                          onClick={() => setQuantity(key, item.quantity + 1)}
                          aria-label="Sumar una unidad"
                          disabled={loading || item.quantity >= item.stock}
                        >+</button>
                      </div>
                    </div>
                    <button className="cart-remove" disabled={loading} onClick={() => removeItem(key)}>QUITAR</button>
                  </article>
                );
              })}
            </div>
            <div className="cart-total">
              <label className="cart-coupon">CÓDIGO DE DESCUENTO
                <input className="field-control" value={codeInput} maxLength={30} onChange={(event) => setCodeInput(event.target.value.toUpperCase())} placeholder="Ingresá tu código" />
              </label>
              <div className="admin-row-actions">
                <button type="button" disabled={loading || !codeInput.trim()} onClick={() => {
                  setError("");
                  const code = codeInput.trim().toUpperCase();
                  if (!/^[A-Z0-9-]{2,30}$/.test(code)) { setError("El código debe tener entre 2 y 30 letras, números o guiones."); return; }
                  setCouponCode(code);
                }}>APLICAR CÓDIGO</button>
                {couponCode && <button type="button" disabled={loading} onClick={() => { setCouponCode(""); setCodeInput(""); setError(""); }}>QUITAR CÓDIGO</button>}
              </div>
              {couponCode && currentQuote?.data && <p className="coupon-status" role="status">CÓDIGO {couponCode} APLICADO. SE USA EL MEJOR DESCUENTO POR PRENDA.</p>}
              <p><span>TOTAL ESTIMADO</span><span>{total === undefined ? currentQuote?.error ? "NO DISPONIBLE" : "VERIFICANDO…" : formatPrice(total)}</span></p>
              <p className="whatsapp-note">Disponibilidad, pago y entrega se confirman por WhatsApp.</p>
              {currentQuote?.error && <p className="cart-error" role="alert">{currentQuote.error}</p>}
              {currentQuote?.error && <button type="button" className="cart-retry" onClick={() => { setQuote(null); setQuoteAttempt((count) => count + 1); }}>VOLVER A VERIFICAR</button>}
              {error && <p className="cart-error" role="alert">{error}</p>}
              <button className="button button-ink" onClick={checkout} disabled={loading || !currentQuote?.data}>
                {loading ? "VERIFICANDO…" : "LLEVAR ESTO A WHATSAPP"} <span aria-hidden="true">↗</span>
              </button>
            </div>
          </>
        ) : (
          <div className="cart-empty">
            <p>TODAVÍA NO HAY NADA ACÁ.</p>
            <p>Encontrá algo que merezca otra vida.</p>
            <button className="button button-ink" onClick={() => setOpen(false)}>VOLVER A EMPARCHADAS</button>
          </div>
        )}
      </aside>
    </>
  );
}
