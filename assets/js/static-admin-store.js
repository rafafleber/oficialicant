(() => {
  async function request(action, options = {}) {
    const url = new URL('/api/admin', location.origin);
    url.searchParams.set('action', action);
    for (const [key, value] of Object.entries(options.query || {})) if (value !== undefined && value !== null) url.searchParams.set(key, value);
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const payload = await response.json().catch(() => ({ ok: false, error: 'Resposta inválida do servidor.' }));
    if (!response.ok || payload.ok === false) {
      const error = new Error(payload.error || `Erro ${response.status}`);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }
    return payload;
  }
  window.ICANTAdminAPI = { request };
})();
