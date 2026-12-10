function copyViaTextareaSync(text: string): boolean {
  if (typeof document === "undefined" || !text) {
    return false;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";

  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }

  return copied;
}

/**
 * Synchronous-first clipboard write for 1-tap "Copy & Open Link" buttons so the
 * clipboard is populated before mobile Safari / Chrome opens a new browser tab.
 */
export function copyTextSyncFirst(text: string): boolean {
  if (!text) return false;

  const synced = copyViaTextareaSync(text);

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    navigator.clipboard.writeText(text).catch(() => {
      // Synchronous copy already attempted above
    });
    return true;
  }

  return synced;
}

/**
 * Copies text to clipboard using the modern Clipboard API with a fallback
 * textarea selection for mobile QR scanner in-app browsers.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy execCommand fallback
    }
  }

  return copyViaTextareaSync(text);
}
