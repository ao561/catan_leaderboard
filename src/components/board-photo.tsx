import Image from "next/image";
import { boardPhotoUrl } from "@/lib/photos";
import { BoardPhotoControls } from "@/components/board-photo-controls";

/** The game's board photo, plus add / replace / remove controls for people who can edit the game. */
export function BoardPhoto({
  gameId,
  path,
  editable,
  alt,
}: {
  gameId: string;
  path: string | null;
  editable: boolean;
  alt: string;
}) {
  if (!path && !editable) return null;
  if (!path) {
    return (
      <div className="mt-6">
        <BoardPhotoControls gameId={gameId} hasPhoto={false} />
      </div>
    );
  }
  const url = boardPhotoUrl(path);
  return (
    <div className="mt-6">
      <h2 className="panel-title mb-2 text-xl">The board</h2>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title="Open full size"
        className="block overflow-hidden rounded-xl border-4 border-wood bg-wood shadow-md"
      >
        <Image
          src={url}
          alt={alt}
          width={1600}
          height={1200}
          sizes="(max-width: 768px) 100vw, 720px"
          className="h-auto w-full"
        />
      </a>
      {editable ? <BoardPhotoControls gameId={gameId} hasPhoto /> : null}
    </div>
  );
}
