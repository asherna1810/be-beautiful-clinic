/* B.E Beautiful – API client */
window.API = (function () {
  const DEFAULT_BASE = 'https://be-beautiful-api.asherna.workers.dev';
  let base = localStorage.getItem('be_api_base') || DEFAULT_BASE;
  const CT = 'be_client_token', AT = 'be_admin_token';

  async function req(path, opts) {
    opts = opts || {};
    const headers = { 'content-type': 'application/json' };
    const token = opts.admin ? sessionStorage.getItem(AT) : localStorage.getItem(CT);
    if (opts.auth !== false && token) headers.authorization = 'Bearer ' + token;
    let res;
    try {
      res = await fetch(base + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
    } catch (e) {
      const err = new Error('אין חיבור לשרת. בדקי את החיבור לאינטרנט ונסי שוב.'); err.network = true; throw err;
    }
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) { const err = new Error(data.error || 'שגיאה (' + res.status + ')'); err.status = res.status; err.data = data; throw err; }
    return data;
  }
  return {
    get base() { return base; },
    get: (p, o) => req(p, Object.assign({ method: 'GET' }, o)),
    post: (p, body, o) => req(p, Object.assign({ method: 'POST', body }, o)),
    put: (p, body, o) => req(p, Object.assign({ method: 'PUT', body }, o)),
    del: (p, o) => req(p, Object.assign({ method: 'DELETE' }, o)),
    clientToken: () => localStorage.getItem(CT),
    setClientToken: t => t ? localStorage.setItem(CT, t) : localStorage.removeItem(CT),
    adminToken: () => sessionStorage.getItem(AT),
    setAdminToken: t => t ? sessionStorage.setItem(AT, t) : sessionStorage.removeItem(AT),
    waLink: (text, phone) => 'https://wa.me/' + (phone || '972507391996') + '?text=' + encodeURIComponent(text || '')
  };
})();
