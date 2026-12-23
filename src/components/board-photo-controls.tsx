"use client";

import { useRef, useState, useTransition } from "react";
import { removeGamePhoto, setGamePhoto } from "@/app/actions";
import { BOARD_PHOTO_BUCKET } from "@/lib/photos";
import { getBrowserClient } from "@/lib/supabase/client";
import { CameraIcon } from "@/components/catan";
import { Notice } from "@/components/notice";

const MAX_EDGE = 1920;
const QUALITY = 0.82;

/**
 * Shrink a photo to at most 1920px on its long edge and re-encode it as JPEG.
 * Keeps uploads small, and re-encoding drops metadata such as GPS location.
 */
async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode(); // browsers apply the camera's EXIF rotation here
    const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    if (!blob) throw new Error();
    return blob;
  } catch {
    throw new Error("Couldn't read that photo. Try a JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function BoardPhotoControls({ gameId, hasPhoto }: { gameId: string; hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || status !== null;

  async function upload(file: File) {
    setError(null);
    try {
      setStatus("Preparing photo…");
      const photo = await shrinkPhoto(file);
      setStatus("Uploading…");
      const path = `${gameId}/${crypto.randomUUID()}.jpg`;
      const { error: uploadError } = await getBrowserClient()
        .storage.from(BOARD_PHOTO_BUCKET)
        .upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
      if (uploadError) {
        throw new Error(
          /row-level security|unauthorized/i.test(uploadError.message)
            ? "Only players in this game (or whoever recorded it) can add its photo."
            : `Upload failed: ${uploadError.message}`,
        );
      }
      setStatus("Saving…");
      startTransition(async () => {
        const result = await setGamePhoto(gameId, path);
        if (result.error) setError(result.error);
        setStatus(null);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus(null);
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  function remove() {
    if (!confirm("Remove the board photo?")) return;
    setError(null);
    startTransition(async () => {
      const result = await removeGamePhoto(gameId);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className={hasPhoto ? "mt-2" : ""}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      {hasPhoto ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-secondary !py-1.5 text-sm"
            disabled={busy}
            onClick={() => input.current?.click()}
          >
            {status ?? "Replace photo"}
          </button>
          <button type="button" className="btn btn-danger !py-1.5 text-sm" disabled={busy} onClick={remove}>
            Remove photo
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sand bg-cream/50 px-4 py-5 text-sm font-semibold text-wood transition hover:border-wood disabled:opacity-60"
        >
          <CameraIcon className="h-5 w-5" />
          {status ?? (
            <span>
              Add a photo of the final board <span className="font-normal text-ink-soft">(optional)</span>
            </span>
          )}
        </button>
      )}
      <Notice className="mt-2">{error}</Notice>
    </div>
  );
}
