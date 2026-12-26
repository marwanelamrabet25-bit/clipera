"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, GripVertical, ImagePlus, Images, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { browserClient } from "@/lib/supabase/client";
import { addPhotos, deletePhoto, reorderPhotos } from "@/lib/actions/records";
import { Button } from "../ui/button";
import { Sheet, useConfirm } from "../ui/overlay";
import { EmptyState } from "../ui/misc";
import { useApp } from "../app-context";
import { Thumb } from "../records/bits";
type Photo = { id: string; url: string };

/** Réduit la photo avant l'envoi (2000 px, JPEG) : rapide en 4G, et sans les coordonnées GPS de l'appareil. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height)); const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.85));
}

export function Gallery({ propertyId, photos, editable }: { propertyId: string; photos: Photo[]; editable: boolean }) {
  const [view, setView] = useState<number | null>(null); const [manage, setManage] = useState(false); const main = photos[0];
  return (
    <div>
      {main ? <div className="grid h-56 grid-cols-1 gap-2 overflow-hidden rounded-lg sm:h-80 sm:grid-cols-4 sm:grid-rows-2">{photos.slice(0, 5).map((p, i) => <button key={p.id} type="button" onClick={() => setView(i)} aria-label={`Agrandir la photo ${i + 1}`} className={cn("group relative overflow-hidden", i === 0 ? (photos.length === 1 ? "sm:col-span-4 sm:row-span-2" : photos.length < 5 ? "sm:col-span-3 sm:row-span-2" : "sm:col-span-2 sm:row-span-2") : "max-sm:hidden", photos.length === 2 && i === 1 && "sm:row-span-2", photos.length === 4 && i === 3 && "sm:hidden")}><Thumb src={p.url} alt={`Photo ${i + 1}`} className="size-full rounded-none transition-transform duration-300 group-hover:scale-[1.02]" />{((i === 4 && photos.length > 5) || (i === 2 && photos.length === 4)) && <span className="absolute inset-0 grid place-items-center bg-navy/50 font-medium text-white">+{photos.length - (photos.length === 4 ? 3 : 5) + (photos.length === 4 ? 0 : 0)}</span>}{i === 0 && <span className="num absolute bottom-2 right-2 rounded bg-navy/70 px-2 py-0.5 text-sm text-white sm:hidden">{photos.length}</span>}</button>)}</div>
        : <div className="grid h-40 place-items-center rounded-lg border border-dashed border-line-2 bg-surface"><div className="text-center"><p className="mb-3 text-sm text-muted">Aucune photo pour ce bien</p>{editable && <AddPhotos propertyId={propertyId} count={0} />}</div></div>}
      {main && <div className="mt-2 flex justify-end gap-2"><Button variant="ghost" size="sm" onClick={() => setView(0)}><Images />Voir les photos</Button>{editable && <Button variant="ghost" size="sm" onClick={() => setManage(true)}><GripVertical />Organiser</Button>}</div>}
      {view != null && <Viewer photos={photos} start={view} onClose={() => setView(null)} />}
      <Sheet open={manage} onOpenChange={setManage} title="Photos" description="La première photo illustre le bien partout." width="md:w-[640px]" footer={<Button onClick={() => setManage(false)}>Terminé</Button>}><Manage propertyId={propertyId} photos={photos} /></Sheet>
    </div>
  );
}

function AddPhotos({ propertyId, count }: { propertyId: string; count: number }) {
  const app = useApp(); const router = useRouter(); const input = useRef<HTMLInputElement>(null); const [prog, setProg] = useState<[number, number] | null>(null);
  const send = async (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, 40); if (!files.length) return; const db = browserClient(); const paths: string[] = []; const bad: string[] = []; setProg([0, files.length]);
    for (const [i, f] of files.entries()) { try { const path = `${app.org}/${propertyId}/${crypto.randomUUID()}.jpg`; const { error } = await db.storage.from("photos").upload(path, await shrink(f), { contentType: "image/jpeg" }); if (error) throw error; paths.push(path); } catch { bad.push(f.name); } setProg([i + 1, files.length]); }
    if (paths.length) { const r = await addPhotos(propertyId, paths).catch(() => ({ ok: false as const, error: "Connexion interrompue." })); if (r.ok) toast.success(paths.length > 1 ? `${paths.length} photos ajoutées` : "Photo ajoutée"); else { await db.storage.from("photos").remove(paths); toast.error(r.error); } }
    if (bad.length) toast.error(`${bad.join(", ")} : ce fichier n’a pas pu être envoyé. Utilisez une photo JPEG, PNG ou WebP.`); setProg(null); if (input.current) input.current.value = ""; router.refresh();
  };
  return <><input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => send(e.target.files)} /><Button variant={count ? "secondary" : "primary"} loading={!!prog} onClick={() => input.current?.click()}>{!prog && <ImagePlus />}{prog ? `Envoi ${prog[0]} sur ${prog[1]}` : "Ajouter des photos"}</Button></>;
}

function Manage({ propertyId, photos }: { propertyId: string; photos: Photo[] }) {
  const router = useRouter(); const confirm = useConfirm(); const [order, setOrder] = useState(photos); const [key, setKey] = useState(photos.map((p) => p.id).join()); const now = photos.map((p) => p.id).join(); if (now !== key) { setKey(now); setOrder(photos); }
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const save = async (next: Photo[]) => { const before = order; setOrder(next); const r = await reorderPhotos(propertyId, next.map((p) => p.id)).catch(() => ({ ok: false as const, error: "Connexion interrompue." })); if (r.ok) router.refresh(); else { setOrder(before); toast.error(r.error); } };
  const remove = async (p: Photo) => { if (!(await confirm({ title: "Supprimer cette photo ?", confirm: "Supprimer", danger: true }))) return; const r = await deletePhoto(p.id); if (r.ok) { toast.success("Photo supprimée"); router.refresh(); } else toast.error(r.error); };
  return (
    <div className="space-y-4"><AddPhotos propertyId={propertyId} count={order.length} />{!order.length && <EmptyState icon={Images} title="Aucune photo" />}
      <DndContext id="photos" sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (over && active.id !== over.id) save(arrayMove(order, order.findIndex((p) => p.id === active.id), order.findIndex((p) => p.id === over.id))); }}>
        <SortableContext items={order.map((p) => p.id)} strategy={rectSortingStrategy}><ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{order.map((p, i) => <Item key={p.id} p={p} main={i === 0} onMain={() => save([p, ...order.filter((x) => x.id !== p.id)])} onRemove={() => remove(p)} />)}</ul></SortableContext></DndContext></div>
  );
}
function Item({ p, main, onMain, onRemove }: { p: Photo; main: boolean; onMain: () => void; onRemove: () => void }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: p.id });
  return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("relative overflow-hidden rounded-md border bg-surface", isDragging && "z-10 shadow-pop")}><div {...attributes} {...listeners} aria-label="Déplacer la photo" className="cursor-grab touch-manipulation active:cursor-grabbing"><Thumb src={p.url} className="aspect-[4/3] w-full rounded-none" /></div>{main && <span className="absolute left-2 top-2 rounded bg-navy/80 px-1.5 py-0.5 text-xs text-white">Principale</span>}<div className="flex justify-end gap-1 p-1">{!main && <Button variant="ghost" size="sm" onClick={onMain}><Star />Principale</Button>}<Button variant="ghost" size="iconSm" aria-label="Supprimer la photo" onClick={onRemove}><Trash2 /></Button></div></li>;
}
function Viewer({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start); const n = photos.length; const x0 = useRef(0); const go = (d: number) => setI((v) => (v + d + n) % n);
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === "ArrowRight") setI((v) => (v + 1) % n); if (e.key === "ArrowLeft") setI((v) => (v - 1 + n) % n); }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, [n]);
  const btn = "absolute top-1/2 -translate-y-1/2 text-white hover:bg-white/15 hover:text-white size-12 rounded-full max-sm:hidden";
  return <Dialog.Root open onOpenChange={(o) => !o && onClose()}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#0b111d]/95" /><Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col outline-none" onTouchStart={(e) => { x0.current = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - x0.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}><div className="flex items-center justify-between p-4 text-white"><Dialog.Title className="num text-sm">Photo {i + 1} sur {n}</Dialog.Title><Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Fermer" className="text-white hover:bg-white/15 hover:text-white"><X /></Button></Dialog.Close></div>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <div className="min-h-0 flex-1 p-4 pt-0"><img src={photos[i].url} alt={`Photo ${i + 1}`} className="mx-auto h-full max-w-full object-contain" /></div>{n > 1 && <><Button variant="ghost" className={cn(btn, "left-4")} aria-label="Photo précédente" onClick={() => go(-1)}><ChevronLeft className="!size-6" /></Button><Button variant="ghost" className={cn(btn, "right-4")} aria-label="Photo suivante" onClick={() => go(1)}><ChevronRight className="!size-6" /></Button></>}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
