/** Build a click-to-chat link. Returns null when no valid number is configured. */
export function whatsappLink(number: string, message?: string): string | null {
  const digits = (number || "").replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  const q = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${q}`;
}
