/** Two letters for a player's badge: "Alice" → AL, "Anna Olsen" → AO. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = (word = "") => Array.from(word);
  const two =
    words.length > 1 ? [letters(words[0])[0], letters(words[words.length - 1])[0]] : letters(words[0]).slice(0, 2);
  return two.join("").toUpperCase();
}
