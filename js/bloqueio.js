/* Bloqueio opcional por biometria/PIN do aparelho (WebAuthn, autenticador de plataforma).
   É uma trava de interface: não criptografa o cache. Exige HTTPS (ou localhost). */
App.bloqueio = {
  CH: 'painel_bio',
  suportado() { return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext); },
  ativo() { return !!localStorage.getItem(this.CH); },
  _b64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); },
  _buf(b64) { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); },
  _rand(n) { return crypto.getRandomValues(new Uint8Array(n)); },
  async ativar() {
    const c = await navigator.credentials.create({ publicKey: {
      challenge: this._rand(32), rp: { name: 'Painel' },
      user: { id: this._rand(16), name: 'painel', displayName: 'Painel' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      timeout: 60000 } });
    localStorage.setItem(this.CH, this._b64(c.rawId));
  },
  desativar() { localStorage.removeItem(this.CH); },
  /* true se liberado (ou se o bloqueio não está ativo). */
  async verificar() {
    if (!this.ativo()) return true;
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: this._rand(32), userVerification: 'required', timeout: 60000,
        allowCredentials: [{ type: 'public-key', id: this._buf(localStorage.getItem(this.CH)) }] } });
      return true;
    } catch (_) { return false; }
  }
};
