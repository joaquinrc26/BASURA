"use client";

import { useActionState, useState } from "react";
import { saveDiscounts, type AdminState } from "@/lib/admin-actions";
import type { Discounts } from "@/lib/discounts";

type Product = { id: string; name: string; published: boolean };

export function AdminDiscountsForm({ discounts, products }: { discounts: Discounts; products: Product[] }) {
  const [state, action, pending] = useActionState(saveDiscounts, {} satisfies AdminState);
  const [draft, setDraft] = useState(() => {
    const ids = new Set(products.map((product) => product.id));
    return {
      automatic: discounts.automatic.filter((entry) => ids.has(entry.productId)),
      coupons: discounts.coupons.map((coupon) => ({ ...coupon, productIds: coupon.productIds.filter((id) => ids.has(id)) })),
    };
  });
  const [message, setMessage] = useState("");

  function updateCoupon(id: string, update: (coupon: Discounts["coupons"][number]) => Discounts["coupons"][number]) {
    setDraft((current) => ({ ...current, coupons: current.coupons.map((coupon) => coupon.id === id ? update(coupon) : coupon) }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    if (draft.coupons.some((coupon) => coupon.productIds.length === 0)) {
      event.preventDefault();
      setMessage("Elegí al menos una prenda para cada código o eliminá el código.");
      return;
    }
    setMessage("");
  }

  return (
    <form className="admin-form" action={action} onSubmit={submit}>
      <p className="admin-hint">Ingresá un porcentaje para cada oferta visible. Dejalo en 0 para quitarla. Los códigos solo afectan a las prendas seleccionadas; si hay una oferta y un código, se aplica el mayor descuento, sin acumular.</p>
      <input type="hidden" name="discounts" value={JSON.stringify(draft)} />
      <div className="discount-product-list">
        {products.map((product) => (
          <label key={product.id}>
            {product.name}{product.published ? "" : " (OCULTA)"} / OFERTA %
            <input type="number" min="0" max="100" step="1" value={draft.automatic.find((entry) => entry.productId === product.id)?.percent ?? 0}
              onChange={(event) => {
                const percent = Number(event.target.value);
                setDraft((current) => ({
                  ...current,
                  automatic: [...current.automatic.filter((entry) => entry.productId !== product.id), ...(percent ? [{ productId: product.id, percent }] : [])],
                }));
              }} />
          </label>
        ))}
        {!products.length && <p className="admin-hint">Primero cargá una prenda para crear descuentos.</p>}
      </div>
      {draft.coupons.map((coupon, index) => (
        <fieldset className="gallery-section-editor" key={coupon.id} disabled={pending}>
          <legend>CÓDIGO {index + 1}</legend>
          <label>CÓDIGO
            <input value={coupon.code} onChange={(event) => updateCoupon(coupon.id, (current) => ({ ...current, code: event.target.value.toUpperCase() }))}
              pattern="[A-Za-z0-9-]{2,30}" maxLength={30} required />
          </label>
          <label>DESCUENTO %
            <input type="number" min="1" max="100" step="1" value={coupon.percent}
              onChange={(event) => updateCoupon(coupon.id, (current) => ({ ...current, percent: Number(event.target.value) }))} required />
          </label>
          <div className="admin-inline">
            <label><input type="checkbox" checked={coupon.active} onChange={(event) => updateCoupon(coupon.id, (current) => ({ ...current, active: event.target.checked }))} /> CÓDIGO ACTIVO</label>
          </div>
          <p className="admin-hint">PRENDAS A LAS QUE SE APLICA</p>
          {products.map((product) => <div className="admin-inline" key={product.id}><label>
            <input type="checkbox" checked={coupon.productIds.includes(product.id)} onChange={(event) => {
              const checked = event.target.checked;
              updateCoupon(coupon.id, (current) => ({ ...current, productIds: checked ? [...current.productIds, product.id] : current.productIds.filter((id) => id !== product.id) }));
            }} /> {product.name}{product.published ? "" : " (OCULTA)"}
          </label></div>)}
          <button type="button" className="button" onClick={() => setDraft((current) => ({ ...current, coupons: current.coupons.filter((entry) => entry.id !== coupon.id) }))}>ELIMINAR CÓDIGO</button>
        </fieldset>
      ))}
      <button type="button" className="button" disabled={pending || !products.length || draft.coupons.length >= 100}
        onClick={() => setDraft((current) => ({ ...current, coupons: [...current.coupons, { id: crypto.randomUUID(), code: "", percent: 10, productIds: [], active: true }] }))}>AGREGAR CÓDIGO</button>
      {(message || state.error) && <p className="admin-message admin-error" role="alert">{message || state.error}</p>}
      {state.success && <p className="admin-message admin-success" role="status">{state.success}</p>}
      <button className="button button-ink" disabled={pending}>{pending ? "GUARDANDO…" : "GUARDAR DESCUENTOS"}</button>
    </form>
  );
}
