/** Board photos live in the public "board-photos" Storage bucket at <game id>/<file>. */
export const BOARD_PHOTO_BUCKET = "board-photos";

export function boardPhotoUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${BOARD_PHOTO_BUCKET}/${encoded}`;
}

export function isBoardPhotoPathFor(gameId: string, path: string) {
  return /^[0-9a-f-]{36}\/[\w.-]{1,100}$/i.test(path) && path.startsWith(`${gameId}/`);
}
