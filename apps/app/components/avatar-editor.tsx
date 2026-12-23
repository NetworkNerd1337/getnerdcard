"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { uploadAvatarAction, removeAvatarAction } from "@/lib/actions/profile";

export function AvatarEditor({
  username,
  cardId = "",
  hasAvatar,
  photoSrc,
  upload = uploadAvatarAction,
  remove = removeAvatarAction,
}: {
  username: string;
  cardId?: string;
  hasAvatar: boolean;
  photoSrc?: string;
  upload?: typeof uploadAvatarAction;
  remove?: typeof removeAvatarAction;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  // Counts picked files. Drawing follows it, so a second choice replaces the first on the canvas.
  const [picked, setPicked] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function draw(nextZoom: number) {
    const img = image.current;
    const node = canvas.current;
    if (!img || !node) return;
    const size = 512;
    node.width = size;
    node.height = size;
    const ctx = node.getContext("2d");
    if (!ctx) return;
    const scale = Math.max(size / img.width, size / img.height) * nextZoom;
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.fillStyle = "#04101f";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  }

  useEffect(() => {
    if (picked) draw(zoom);
  }, [picked, zoom]);

  function pick(file: File) {
    if (file.size > 8_000_000) {
      setError("That file is too large.");
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      image.current = img;
      setError("");
      setZoom(1);
      setPicked((count) => count + 1);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("That file could not be opened as an image. Use a JPEG, PNG, or WebP.");
    };
    img.src = url;
  }

  async function save() {
    const blob = await new Promise<Blob | null>((resolve) => {
      if (canvas.current) canvas.current.toBlob(resolve, "image/jpeg", 0.86);
      else resolve(null);
    });
    if (!blob) {
      setError("That photo could not be prepared. Choose it again.");
      return;
    }
    const data = new FormData();
    data.set("card", cardId);
    data.set("avatar", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
    setSaving(true);
    startTransition(async () => {
      const result = (await upload({}, data)) as ActionState | undefined;
      setSaving(false);
      setError(result?.error || "");
    });
  }

  return (
    <section className="panel p-5">
      <h2 className="font-semibold">Profile image</h2>
      <img
        src={photoSrc || (hasAvatar ? `/api/avatar/${username}` : "/brand/nc-monogram.webp")}
        alt=""
        width={96}
        height={96}
        className="mt-3 h-24 w-24 rounded-full object-cover"
      />
      <label className="mt-3 block text-sm">
        Upload JPEG, PNG, or WebP
        <input
          className="mt-1 block w-full text-sm"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) pick(file);
          }}
        />
      </label>
      {picked ? (
        <>
          <label className="mt-3 block text-sm">Zoom
            <input className="mt-1 w-full" type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
          </label>
          <canvas ref={canvas} className="mt-3 h-40 w-40 rounded-full" />
          <button className="btn btn-primary mt-3" type="button" disabled={saving} aria-busy={saving} onClick={save}>{saving ? "Saving…" : "Save photo"}</button>
        </>
      ) : null}
      {error ? <p className="mt-2 text-sm text-nc-danger" role="alert">{error}</p> : null}
      {hasAvatar ? (
        <form action={remove} className="mt-3">
          <input type="hidden" name="card" value={cardId} />
          <button className="btn btn-ghost">Remove photo</button>
        </form>
      ) : null}
    </section>
  );
}
