"use client";

import { useActionState, useState } from "react";
import { saveFirstShowGallery, saveGallery, type AdminState } from "@/lib/admin-actions";
import type { Gallery } from "@/lib/gallery";

type ImageDraft = Gallery["images"][number];
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function AdminGalleryForm({ gallery, kind = "gallery" }: { gallery: Gallery; kind?: "gallery" | "first-show" }) {
  const [state, action, pending] = useActionState(kind === "first-show" ? saveFirstShowGallery : saveGallery, {} satisfies AdminState);
  const [images, setImages] = useState<ImageDraft[]>(gallery.images);
  const [title, setTitle] = useState(gallery.title);
  const [description, setDescription] = useState(gallery.description);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const savedIds = new Set(state.savedImageIds ?? gallery.images.map((image) => image.publicId));

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const selected = Array.from(files);
    setError("");
    setMessage("");
    if (images.length + selected.length > 30) {
      setError("La galería admite hasta 30 fotos.");
      return;
    }
    for (const file of selected) {
      if (!allowedTypes.has(file.type) || file.size < 1 || file.size > 4 * 1024 * 1024) {
        setError(`${file.name}: elegí una imagen JPG, PNG, WebP o AVIF de hasta 4 MB.`);
        return;
      }
    }
    setUploading(true);
    try {
      for (const file of selected) {
        const body = new FormData();
        body.append("file", file);
        body.append("purpose", kind);
        const response = await fetch("/api/admin/images", { method: "POST", body });
        const result: unknown = await response.json();
        if (!response.ok || !result || typeof result !== "object" || !("url" in result) ||
            !("publicId" in result) || typeof result.url !== "string" || typeof result.publicId !== "string") {
          setError(result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error : "No se pudo cargar la foto.");
          break;
        }
        const { url, publicId } = result;
        setImages((current) => [...current, { url, publicId, alt: "Foto de BASURA" }]);
        setMessage("Foto cargada. Guardá la galería para publicar los cambios.");
      }
    } catch (uploadError) {
      console.error("Unable to upload gallery images.", uploadError);
      setError("No se pudo conectar para cargar las fotos.");
    } finally {
      setUploading(false);
    }
  }

  async function removeImage(image: ImageDraft) {
    setError("");
    if (!savedIds.has(image.publicId)) {
      setDeleting(true);
      try {
        const response = await fetch("/api/admin/images", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicId: image.publicId }),
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          setError(result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error : "No se pudo eliminar la foto.");
          return;
        }
      } catch (deleteError) {
        console.error("Unable to delete newly uploaded gallery image.", deleteError);
        setError("No se pudo conectar para eliminar la foto.");
        return;
      } finally {
        setDeleting(false);
      }
    }
    setImages((current) => current.filter((entry) => entry.publicId !== image.publicId));
    setMessage("Foto quitada. Guardá la galería para confirmar los cambios.");
  }

  function moveImage(index: number, offset: number) {
    setImages((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  return (
    <form className="admin-form" action={action}>
      <label>TÍTULO DE LA GALERÍA
        <input name="title" value={title} onChange={(event) => setTitle(event.target.value)} minLength={2} maxLength={100} required />
      </label>
      <label>DESCRIPCIÓN (OPCIONAL)
        <textarea name="description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} />
      </label>
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <label>ELEGIR FOTOS ({images.length}/30)
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple
          disabled={uploading || deleting || pending || images.length >= 30}
          onChange={(event) => { void uploadFiles(event.target.files); event.currentTarget.value = ""; }} />
      </label>
      <p className="admin-hint">JPG, PNG, WebP o AVIF, hasta 4 MB cada una. Podés ordenar y quitar fotos; los cambios se publican al guardar.</p>
      <div className="upload-list">
        {images.map((image, index) => (
          <div className="upload-row" key={image.publicId}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.url} alt="" />
            <input aria-label={`Descripción de la foto ${index + 1}`} value={image.alt} minLength={2} maxLength={160} required
              onChange={(event) => setImages((current) => current.map((entry) => entry.publicId === image.publicId ? { ...entry, alt: event.target.value } : entry))} />
            <button type="button" onClick={() => moveImage(index, -1)} disabled={uploading || deleting || pending || index === 0} aria-label="Mover foto antes">↑</button>
            <button type="button" onClick={() => moveImage(index, 1)} disabled={uploading || deleting || pending || index === images.length - 1} aria-label="Mover foto después">↓</button>
            <button type="button" onClick={() => void removeImage(image)} disabled={uploading || deleting || pending} aria-label={`Quitar foto ${index + 1}`}>✕</button>
          </div>
        ))}
      </div>
      {message && <p className="admin-message admin-success" role="status">{message}</p>}
      {(error || state.error) && <p className="admin-message admin-error" role="alert">{error || state.error}</p>}
      {state.success && <p className="admin-message admin-success" role="status">{state.success}</p>}
      {state.warning && <p className="admin-message admin-error" role="alert">{state.warning}</p>}
      <button className="button button-ink" disabled={pending || uploading || deleting}>
        {pending ? "GUARDANDO…" : "GUARDAR GALERÍA"}
      </button>
    </form>
  );
}
