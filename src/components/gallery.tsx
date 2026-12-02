"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { upload } from "@vercel/blob/client";
import { ArrowUpRight, ImagePlus, LoaderCircle, Pencil, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { GalleryImage } from "@/components/gallery-types";
import { IMAGE_TYPES, MAX_IMAGE_SIZE } from "@/lib/gallery";

type GalleryProps = { initialImages: GalleryImage[]; databaseError: string };
type FormValues = { title: string; description: string; file: File | null };
const emptyForm: FormValues = { title: "", description: "", file: null };

export function Gallery({ initialImages, databaseError }: GalleryProps) {
  const [images, setImages] = useState(initialImages);
  const [query, setQuery] = useState("");
  const [activeImage, setActiveImage] = useState<GalleryImage | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [previewUrl, setPreviewUrl] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!previewUrl.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const filteredImages = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("es");
    return term ? images.filter((image) => image.title.toLocaleLowerCase("es").includes(term)) : images;
  }, [images, query]);

  function openCreate() {
    if (fileInput.current) fileInput.current.value = "";
    setActiveImage(null);
    setForm(emptyForm);
    setPreviewUrl("");
    setModalOpen(true);
  }

  function openEdit(image: GalleryImage) {
    if (fileInput.current) fileInput.current.value = "";
    setActiveImage(image);
    setForm({ title: image.title, description: image.description, file: null });
    setPreviewUrl(`/api/images/${image.id}`);
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    if (fileInput.current) fileInput.current.value = "";
    setModalOpen(false);
    setForm(emptyForm);
    setPreviewUrl("");
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Elige una imagen JPG, PNG, WebP o GIF.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("La imagen no puede superar los 5 MB.");
      event.target.value = "";
      return;
    }
    setForm((current) => ({ ...current, file }));
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description.trim();
    if (!title) return toast.error("Escribe un título para la imagen.");
    if (!activeImage && !form.file) return toast.error("Selecciona una imagen desde tu dispositivo.");

    setSaving(true);
    try {
      let imageUrl = activeImage?.imageUrl ?? "";
      if (form.file) {
        const blob = await upload(`gallery/${crypto.randomUUID()}-${form.file.name}`, form.file, {
          access: "private",
          handleUploadUrl: "/api/upload",
          contentType: form.file.type,
        });
        imageUrl = blob.url;
      }
      const response = await fetch(activeImage ? `/api/images/${activeImage.id}` : "/api/images", {
        method: activeImage ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, imageUrl }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar la imagen.");
      if (activeImage) {
        setImages((current) => current.map((image) => image.id === data.id ? data : image));
        if (data.warning) toast.warning(data.warning);
        else toast.success("Cambios guardados.");
      } else {
        setImages((current) => [data, ...current]);
        toast.success("Imagen añadida a tu galería.");
      }
      if (fileInput.current) fileInput.current.value = "";
      setModalOpen(false);
      setForm(emptyForm);
      setPreviewUrl("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ocurrió un error inesperado.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteImage(image: GalleryImage) {
    if (!window.confirm(`¿Eliminar “${image.title}” de la galería?`)) return;
    try {
      const response = await fetch(`/api/images/${image.id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        if (response.status === 502) setImages((current) => current.filter((entry) => entry.id !== image.id));
        throw new Error(data.error ?? "No se pudo eliminar la imagen.");
      }
      setImages((current) => current.filter((entry) => entry.id !== image.id));
      toast.success("Imagen eliminada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar la imagen.");
    }
  }

  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[#fbfaf7]">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link className="flex items-center gap-2.5" href="/" aria-label="Lumen, inicio">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--green)] text-white"><Sparkles size={18} strokeWidth={1.8} /></span>
            <span className="text-[19px] font-semibold tracking-[-0.06em]">lumen<span className="text-[#8f9b88]">.</span></span>
          </Link>
          <span className="hidden text-[11px] font-medium uppercase tracking-[0.19em] text-[#858b82] sm:block">Archivo visual personal</span>
          <button type="button" onClick={openCreate} className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--green)] px-4 text-[13px] font-semibold text-white transition hover:bg-[#194632] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--green)]">
            <Plus size={16} /><span className="hidden sm:inline">Añadir imagen</span><span className="sm:hidden">Añadir</span>
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] px-5 pb-20 pt-12 sm:px-8 sm:pt-16 lg:px-12 lg:pt-[76px]">
        <div className="mb-9 flex flex-col justify-between gap-7 md:mb-12 md:flex-row md:items-end">
          <div className="max-w-[620px]">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.21em] text-[#71816f]">Colección · 01</p>
            <h1 className="text-[43px] font-medium leading-[1.05] tracking-[-0.065em] sm:text-[62px]">Un lugar para <span className="font-serif italic text-[var(--green)]">mirar.</span></h1>
            <p className="mt-4 max-w-[430px] text-[14px] leading-6 text-[var(--muted)] sm:text-[15px]">Guarda las imágenes que cuentan algo. Tus referencias, momentos e ideas, en un solo lugar.</p>
          </div>
          <label className="relative block w-full md:max-w-[270px]">
            <Search size={17} className="pointer-events-none absolute left-0 top-[13px] text-[#838b82]" />
            <input aria-label="Buscar por título" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar en la colección" className="h-11 w-full border-b border-[#daddd4] bg-transparent pl-7 pr-2 text-[13px] outline-none transition placeholder:text-[#999e96] focus:border-[var(--green)]" />
          </label>
        </div>

        {databaseError ? <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-900"><strong className="font-semibold">La galería necesita configuración.</strong> {databaseError} Revisa `.env.local` y ejecuta la migración SQL descrita en el README.</div> : null}

        <div className="mb-5 flex items-center justify-between border-t border-[var(--line)] pt-4">
          <p className="text-[12px] text-[#7b827a]">{query ? `${filteredImages.length} resultado${filteredImages.length === 1 ? "" : "s"}` : `${images.length} ${images.length === 1 ? "imagen" : "imágenes"}`}</p>
          <span className="text-[11px] uppercase tracking-[0.15em] text-[#a0a49d]">Más recientes</span>
        </div>

        {filteredImages.length ? (
          <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
            {filteredImages.map((image, index) => (
              <article key={image.id} className="gallery-enter group min-w-0" style={{ animationDelay: `${Math.min(index % 8, 4) * 45}ms` }}>
                <div className="relative aspect-[4/4.7] overflow-hidden rounded-[5px] bg-[#e8e8e1]">
                  <Image src={`/api/images/${image.id}`} alt={image.title} fill unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw" className="object-cover transition duration-700 ease-out group-hover:scale-[1.035]" />
                  <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/15" />
                  <div className="absolute right-3 top-3 flex translate-y-1 gap-1 opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
                    <button type="button" onClick={() => openEdit(image)} aria-label={`Editar ${image.title}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#344139] shadow-sm hover:bg-white"><Pencil size={15} /></button>
                    <button type="button" onClick={() => void deleteImage(image)} aria-label={`Eliminar ${image.title}`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#8b3c35] shadow-sm hover:bg-white"><Trash2 size={15} /></button>
                  </div>
                  <button type="button" onClick={() => openEdit(image)} aria-label={`Ver y editar ${image.title}`} className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#344139] opacity-0 shadow-sm transition group-hover:opacity-100"><ArrowUpRight size={16} /></button>
                </div>
                <div className="flex items-start justify-between gap-3 pt-3.5">
                  <div className="min-w-0"><h2 className="truncate text-[14px] font-semibold tracking-[-0.025em]">{image.title}</h2>{image.description ? <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[12px] leading-[1.65] text-[#818780]">{image.description}</p> : null}</div>
                  <span className="shrink-0 pt-0.5 text-[10px] tabular-nums text-[#a0a49d]">{new Date(image.createdAt).toLocaleDateString("es", { day: "2-digit", month: "short" })}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[310px] flex-col items-center justify-center border border-dashed border-[#d7dcd3] px-6 text-center">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#e9ede6] text-[var(--green)]">{query ? <Search size={19} /> : <ImagePlus size={20} />}</span>
            <h2 className="text-[17px] font-medium tracking-[-0.03em]">{query ? "No encontramos coincidencias" : "Tu colección empieza aquí"}</h2>
            <p className="mt-2 max-w-[330px] text-[13px] leading-5 text-[#858c83]">{query ? "Prueba con otro título o revisa la búsqueda." : "Añade una imagen desde tu dispositivo y dale un título."}</p>
            {!query && <button type="button" onClick={openCreate} className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#cfd8ce] px-4 py-2.5 text-[12px] font-semibold text-[var(--green)] transition hover:bg-[#eaf0e8]"><Plus size={15} /> Añadir primera imagen</button>}
          </div>
        )}

        <footer className="mt-20 flex flex-col gap-2 border-t border-[var(--line)] pt-5 text-[11px] text-[#949991] sm:flex-row sm:items-center sm:justify-between"><span>Hecho para coleccionar lo que inspira.</span><span>Lumen · Galería personal</span></footer>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#17201c]/50 p-4 backdrop-blur-[3px]" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="gallery-modal-title" className="my-auto w-full max-w-[570px] animate-[gallery-enter_180ms_ease_both] rounded-[10px] bg-[#fbfaf7] p-5 shadow-[0_24px_90px_rgba(14,32,23,0.22)] sm:p-7">
            <div className="mb-6 flex items-start justify-between"><div><p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7f8e7c]">{activeImage ? "Editar colección" : "Nueva pieza"}</p><h2 id="gallery-modal-title" className="text-[23px] font-medium tracking-[-0.055em]">{activeImage ? "Actualiza tu imagen" : "Añade a tu colección"}</h2></div><button type="button" onClick={closeModal} disabled={saving} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center rounded-full text-[#717970] transition hover:bg-[#eceee8] disabled:opacity-50"><X size={18} /></button></div>
            <form onSubmit={(event) => void onSubmit(event)}>
              <input ref={fileInput} type="file" accept={IMAGE_TYPES.join(",")} onChange={onFileChange} className="hidden" />
              <button type="button" onClick={() => fileInput.current?.click()} className="group relative mb-5 flex aspect-[2/1] w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-[#cbd3c8] bg-[#f0f1eb] text-[#647563] transition hover:border-[#8aa08a]">
                {previewUrl ? <><Image src={previewUrl} alt="Vista previa de la imagen" fill unoptimized sizes="570px" className="object-cover" /><span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-medium text-[#344139] shadow-sm">Cambiar imagen</span></> : <span className="flex flex-col items-center"><ImagePlus size={23} strokeWidth={1.5} /><span className="mt-2 text-[12px] font-medium">Elige una imagen de tu dispositivo</span><span className="mt-1 text-[10px] text-[#93998f]">JPG, PNG, WebP o GIF · hasta 5 MB</span></span>}
              </button>
              <label className="mb-4 block"><span className="mb-1.5 block text-[11px] font-semibold text-[#505b52]">Título <span className="text-[#9b6b5c]">*</span></span><input autoFocus required maxLength={120} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="Un título para recordar" className="h-11 w-full rounded-md border border-[#dfe2da] bg-white px-3.5 text-[13px] outline-none transition placeholder:text-[#abb0a8] focus:border-[#68846d]" /></label>
              <label className="mb-6 block"><span className="mb-1.5 block text-[11px] font-semibold text-[#505b52]">Descripción <span className="font-normal text-[#9b9f98]">(opcional)</span></span><textarea rows={3} maxLength={500} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="¿Qué te gustaría recordar de esta imagen?" className="w-full resize-none rounded-md border border-[#dfe2da] bg-white px-3.5 py-3 text-[13px] leading-5 outline-none transition placeholder:text-[#abb0a8] focus:border-[#68846d]" /></label>
              <div className="flex justify-end gap-2.5 border-t border-[#e7e8e1] pt-4"><button type="button" onClick={closeModal} disabled={saving} className="h-10 rounded-full px-4 text-[12px] font-semibold text-[#687168] transition hover:bg-[#eff0eb] disabled:opacity-50">Cancelar</button><button type="submit" disabled={saving} className="inline-flex h-10 min-w-[125px] items-center justify-center gap-2 rounded-full bg-[var(--green)] px-4 text-[12px] font-semibold text-white transition hover:bg-[#194632] disabled:cursor-wait disabled:opacity-75">{saving ? <LoaderCircle size={15} className="animate-spin" /> : null}{saving ? "Guardando…" : activeImage ? "Guardar cambios" : "Añadir imagen"}</button></div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
