"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import type { ActionState } from "@/lib/action-state";
import { removeLogoAction, uploadLogoAction } from "@/lib/actions/profile";

const MAX_WIDTH = 640;
const MAX_HEIGHT = 240;
const EDGE = 24;
const PLATES = { white: "#ffffff", dark: "#04101f" } as const;
type Plate = keyof typeof PLATES;

/**
 * A logo with a transparent background can be dark or light, and the card is dark. The plate behind it is
 * drawn into the picture, so it stays readable. A light logo starts on the dark one, any other on white.
 */
function plateFor(ctx: CanvasRenderingContext2D, width: number, height: number): Plate | null {
  const { data } = ctx.getImageData(0, 0, width, height);
  let clear = 0;
  let weight = 0;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    if (alpha < 250) clear += 1;
    weight += alpha;
    light += alpha * (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
  }
  if (clear < data.length / 4 / 100) return null;
  return weight && light / weight > 170 ? "dark" : "white";
}

export function LogoEditor({
  cardId = "",
  logoSrc,
  upload = uploadLogoAction,
  remove = removeLogoAction,
}: {
  cardId?: string;
  logoSrc?: string;
  upload?: typeof uploadLogoAction;
  remove?: typeof removeLogoAction;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement | null>(null);
  // Counts picked files. Drawing follows it, so a second choice replaces the first on the canvas.
  const [picked, setPicked] = useState(0);
  const [plate, setPlate] = useState<Plate | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const img = image.current;
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!picked || !img || !node || !ctx) return;
    const edge = plate ? EDGE : 0;
    const scale = Math.min(1, (MAX_WIDTH - 2 * edge) / img.width, (MAX_HEIGHT - 2 * edge) / img.height);
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    node.width = width + 2 * edge;
    node.height = height + 2 * edge;
    if (plate) {
      ctx.fillStyle = PLATES[plate];
      ctx.fillRect(0, 0, node.width, node.height);
    }
    ctx.drawImage(img, edge, edge, width, height);
  }, [picked, plate]);

  function pick(file: File) {
    if (file.size > 8_000_000) {
      setError("That file is too large.");
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const probe = document.createElement("canvas");
      const scale = Math.min(1, 200 / Math.max(img.width, img.height));
      probe.width = Math.max(1, Math.round(img.width * scale));
      probe.height = Math.max(1, Math.round(img.height * scale));
      const ctx = probe.getContext("2d", { willReadFrequently: true });
      ctx?.drawImage(img, 0, 0, probe.width, probe.height);
      image.current = img;
      setPlate(ctx ? plateFor(ctx, probe.width, probe.height) : "white");
      setError("");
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
      if (canvas.current) canvas.current.toBlob(resolve, "image/png");
      else resolve(null);
    });
    if (!blob) {
      setError("That logo could not be prepared. Choose it again.");
      return;
    }
    const data = new FormData();
    data.set("card", cardId);
    data.set("logo", new File([blob], "logo.png", { type: "image/png" }));
    setSaving(true);
    startTransition(async () => {
      const result = (await upload({}, data)) as ActionState | undefined;
      setSaving(false);
      setError(result?.error || "");
    });
  }

  return (
    <section className="panel p-5">
      <h2 className="font-semibold">Company logo</h2>
      <p className="mt-1 text-sm text-nc-muted">Shown on the card under your title, while Company is public.</p>
      {logoSrc ? <img src={logoSrc} alt="Your logo" className="mt-3 h-14 w-auto max-w-full rounded-lg object-contain" /> : null}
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
          {plate ? (
            <fieldset className="mt-3 flex flex-wrap items-center gap-x-4 text-sm">
              <legend>Background</legend>
              {(Object.keys(PLATES) as Plate[]).map((id) => (
                <label key={id} className="flex min-h-11 items-center gap-2">
                  <input type="radio" name="plate" checked={plate === id} onChange={() => setPlate(id)} /> {id === "white" ? "White" : "Dark"}
                </label>
              ))}
            </fieldset>
          ) : null}
          <canvas ref={canvas} className="mt-3 h-auto max-h-24 max-w-full rounded-lg" />
          <button className="btn btn-primary mt-3" type="button" disabled={saving} aria-busy={saving} onClick={save}>{saving ? "Saving…" : "Save logo"}</button>
        </>
      ) : null}
      {error ? <p className="mt-2 text-sm text-nc-danger" role="alert">{error}</p> : null}
      {logoSrc ? (
        <form action={remove} className="mt-3">
          <input type="hidden" name="card" value={cardId} />
          <button className="btn btn-ghost">Remove logo</button>
        </form>
      ) : null}
    </section>
  );
}
