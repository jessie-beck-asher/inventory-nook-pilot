/**
 * Scrambles text so it's useless without the key, and turns it back. Used for the Square tokens in the database.
 * Plain functions with no Nuxt in them, so they can be tested on their own.
 * AES-GCM: The kind of encryption. It also notices if the saved text was changed, and refuses to read it.
 * key: From NUXT_TOKEN_ENCRYPTION_KEY. 32 random bytes, written as text (base64).
 * iv: Random and different every time, so the same token never looks the same twice. Not secret, so it's saved in front.
 */
const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const toBytes = (text: string) =>
  Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));

const readKey = (key: string) =>
  crypto.subtle.importKey("raw", toBytes(key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);

export async function encrypt(text: string, key: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const scrambled = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await readKey(key),
    new TextEncoder().encode(text),
  );
  return `${toText(iv)}.${toText(new Uint8Array(scrambled))}`;
}

export async function decrypt(saved: string, key: string) {
  const [iv = "", scrambled = ""] = saved.split(".");
  const text = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toBytes(iv) },
    await readKey(key),
    toBytes(scrambled),
  );
  return new TextDecoder().decode(text);
}
