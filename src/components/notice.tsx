/** A message about something the person just did: an error by default, or a success. */
export function Notice({
  tone = "error",
  className = "",
  children,
}: {
  tone?: "error" | "success";
  className?: string;
  children: React.ReactNode;
}) {
  if (!children) return null;
  const color =
    tone === "error" ? "border-brick/40 bg-brick/10 text-brick-dark" : "border-forest/40 bg-forest/10 text-forest";
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2 text-sm ${color} ${className}`}
    >
      {children}
    </p>
  );
}
