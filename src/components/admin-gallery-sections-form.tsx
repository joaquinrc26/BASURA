"use client";

import { useActionState, useState } from "react";
import { saveGallery, type AdminState } from "@/lib/admin-actions";
import type { SectionedGallery } from "@/lib/gallery";

type Section = SectionedGallery["sections"][number];
type Image = Section["images"][number];
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export function AdminGallerySectionsForm({ gallery }: { gallery: SectionedGallery }) {
  const [state, action, pending] = useActionState(saveGallery, {} satisfies AdminState);
  const [draft, setDraft] = useState(gallery);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const savedIds = new Set(state.savedImageIds ?? gallery.sections.flatMap((section) => section.images.map((image) => image.publicId)));

  function updateSection(id: string, update: (section: Section) => Section) {
    setDraft((current) => ({ ...current, sections: current.sections.map((section) => section.id === id ? update(section) : section) }));
  }

  async function uploadFiles(id: string, files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setMessage("");
    const section = draft.sections.find((entry) => entry.id === id);
    if (!section) return;
    const selected = Array.from(files);
    if (section.images.length + selected.length > 30) {
      setError("Cada apartado admite hasta 30 fotos.");
      return;
    }
    for (const file of selected) {
      if (!allowedTypes.has(file.type) || file.size < 1 || file.size > 4 * 1024 * 1024) {
        setError(`${file.name}: elegí una imagen JPG, PNG, WebP o AVIF de hasta 4 MB.`);
        return;
      }
    }
    setBusy(true);
    try {
      for (const file of selected) {
        const body = new FormData();
        body.append("file", file);
        body.append("purpose", "gallery");
        const response = await fetch("/api/admin/images", { method: "POST", body });
        const result: unknown = await response.json();
        if (!response.ok || !result || typeof result !== "object" || !("url" in result) ||
          !("publicId" in result) || typeof result.url !== "string" || typeof result.publicId !== "string") {
          setError(result && typeof result === "object" && "error" in result && typeof result.error === "string"
            ? result.error : "No se pudo cargar la foto.");
          break;
        }
        const image = { url: result.url, publicId: result.publicId, alt: "Foto de BASURA" };
        updateSection(id, (current) => ({ ...current, images: [...current.images, image] }));
        setMessage("Foto cargada. Guardá la galería para publicar los cambios.");
      }
    } catch (uploadError) {
      console.error("Unable to upload gallery images.", uploadError);
      setError("No se pudo conectar para cargar las fotos.");
    } finally {
      setBusy(false);
    }
  }

  async function removeImage(sectionId: string, image: Image) {
    setError("");
    if (!savedIds.has(image.publicId)) {
      setBusy(true);
      try {
        const response = await fetch("/api/admin/images", {
          method: "DELETE", headers: { "Content-Type": "application/json" },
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
        setBusy(false);
      }
    }
    updateSection(sectionId, (section) => ({ ...section, images: section.images.filter((entry) => entry.publicId !== image.publicId) }));
    setMessage("Foto quitada. Guardá la galería para confirmar los cambios.");
  }

  function moveImage(sectionId: string, index: number, offset: number) {
    updateSection(sectionId, (section) => {
      const target = index + offset;
      if (target < 0 || target >= section.images.length) return section;
      const images = [...section.images];
      [images[index], images[target]] = [images[target], images[index]];
      return { ...section, images };
    });
  }

  function moveToSection(sourceId: string, image: Image, targetId: string) {
    setError("");
    const target = draft.sections.find((section) => section.id === targetId);
    if (!target || target.images.length >= 30) {
      setError("El apartado elegido ya tiene 30 fotos.");
      return;
    }
    setDraft((current) => ({
      ...current,
      sections: current.sections.map((section) => {
        if (section.id === sourceId) return { ...section, images: section.images.filter((entry) => entry.publicId !== image.publicId) };
        if (section.id === targetId) return { ...section, images: [...section.images, image] };
        return section;
      }),
    }));
  }

  return (
    <form className="admin-form" action={action}>
      <label>TÍTULO DE LA GALERÍA
        <input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} minLength={2} maxLength={100} required />
      </label>
      <label>DESCRIPCIÓN (OPCIONAL)
        <textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} maxLength={500} />
      </label>
      <input type="hidden" name="gallery" value={JSON.stringify(draft)} />
      <p className="admin-hint">Podés crear hasta 20 apartados y cargar hasta 30 fotos en cada uno. Guardá para publicar. Para eliminar un apartado, primero mové o quitá sus fotos.</p>
      {draft.sections.map((section, sectionIndex) => (
        <fieldset className="gallery-section-editor" key={section.id} disabled={busy || pending}>
          <legend>APARTADO {sectionIndex + 1}</legend>
          <label>TÍTULO
            <input value={section.title} onChange={(event) => updateSection(section.id, (current) => ({ ...current, title: event.target.value }))} minLength={2} maxLength={100} required />
          </label>
          <label>ELEGIR FOTOS ({section.images.length}/30)
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={section.images.length >= 30}
              onChange={(event) => { void uploadFiles(section.id, event.target.files); event.currentTarget.value = ""; }} />
          </label>
          <div className="upload-list">
            {section.images.map((image, index) => (
              <div className="gallery-section-image" key={image.publicId}>
                <div className="upload-row">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt="" />
                  <input aria-label={`Descripción de foto ${index + 1} de ${section.title}`} value={image.alt} minLength={2} maxLength={160} required
                    onChange={(event) => updateSection(section.id, (current) => ({ ...current, images: current.images.map((entry) => entry.publicId === image.publicId ? { ...entry, alt: event.target.value } : entry) }))} />
                  <button type="button" onClick={() => moveImage(section.id, index, -1)} disabled={index === 0} aria-label="Mover foto antes">↑</button>
                  <button type="button" onClick={() => moveImage(section.id, index, 1)} disabled={index === section.images.length - 1} aria-label="Mover foto después">↓</button>
                  <button type="button" onClick={() => void removeImage(section.id, image)} aria-label={`Quitar foto ${index + 1}`}>✕</button>
                </div>
                {draft.sections.length > 1 && <label>MOVER A OTRO APARTADO
                  <select value={section.id} onChange={(event) => moveToSection(section.id, image, event.target.value)}>
                    {draft.sections.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
                  </select>
                </label>}
              </div>
            ))}
          </div>
          <div className="admin-row-actions">
            <button type="button" disabled={sectionIndex === 0} onClick={() => setDraft((current) => {
              const sections = [...current.sections]; [sections[sectionIndex - 1], sections[sectionIndex]] = [sections[sectionIndex], sections[sectionIndex - 1]]; return { ...current, sections };
            })}>SUBIR APARTADO</button>
            <button type="button" disabled={sectionIndex === draft.sections.length - 1} onClick={() => setDraft((current) => {
              const sections = [...current.sections]; [sections[sectionIndex], sections[sectionIndex + 1]] = [sections[sectionIndex + 1], sections[sectionIndex]]; return { ...current, sections };
            })}>BAJAR APARTADO</button>
            <button type="button" disabled={section.images.length > 0} onClick={() => setDraft((current) => ({ ...current, sections: current.sections.filter((entry) => entry.id !== section.id) }))}>ELIMINAR APARTADO VACÍO</button>
          </div>
        </fieldset>
      ))}
      <button type="button" className="button" disabled={busy || pending || draft.sections.length >= 20} onClick={() => setDraft((current) => ({
        ...current, sections: [...current.sections, { id: crypto.randomUUID(), title: "NUEVO APARTADO", images: [] }],
      }))}>AGREGAR APARTADO</button>
      {message && <p className="admin-message admin-success" role="status">{message}</p>}
      {(error || state.error) && <p className="admin-message admin-error" role="alert">{error || state.error}</p>}
      {state.success && <p className="admin-message admin-success" role="status">{state.success}</p>}
      {state.warning && <p className="admin-message admin-error" role="alert">{state.warning}</p>}
      <button className="button button-ink" disabled={pending || busy}>{pending ? "GUARDANDO…" : "GUARDAR GALERÍA"}</button>
    </form>
  );
}
