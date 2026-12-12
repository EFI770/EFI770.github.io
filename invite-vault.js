'use strict';
window.InviteVault = Object.freeze({
  async open(password) {
    if (!window.crypto?.subtle) throw new Error('secure context required');
    const res = await fetch('invite-contacts.enc.json', {cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'});
    if (!res.ok) throw new Error('encrypted file unavailable');
    const blob = await res.json();
    const bytes = value => Uint8Array.from(atob(value), ch => ch.charCodeAt(0));
    const salt = bytes(blob.s), iv = bytes(blob.i), ciphertext = bytes(blob.c);
    if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16) throw new Error('encrypted file invalid');
    const material = new TextEncoder().encode(password);
    const key = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveKey']);
    material.fill(0);
    const derived = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256'}, key, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
    const clear = new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv}, derived, ciphertext));
    try {
      const data = JSON.parse(new TextDecoder().decode(clear));
      if (!Array.isArray(data) || !data.every(c => c && typeof c.name === 'string' && (!c.phone || /^\d{8,15}$/.test(c.phone)))) throw new Error('contact file invalid');
      return data;
    } finally { clear.fill(0); }
  }
});