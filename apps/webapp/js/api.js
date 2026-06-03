/**
 * API client — mirrors the Mini Program services/api.js
 * All backend communication goes through here.
 */
const API = (() => {
  const BASE = localStorage.getItem('apiBaseUrl') || 'http://localhost:8000';

  function setBase(url) { localStorage.setItem('apiBaseUrl', url); location.reload(); }
  function getBase() { return BASE; }

  function getToken() { return localStorage.getItem('token'); }
  function setToken(t) { localStorage.setItem('token', t); }
  function clearToken() { localStorage.removeItem('token'); }

  async function request(method, path, data = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const opts = { method, headers };
    if (data) opts.body = JSON.stringify(data);

    const res = await fetch(`${BASE}${path}`, opts);
    const json = await res.json();
    if (!res.ok) throw new Error(json.detail || `请求失败 (${res.status})`);
    return json;
  }

  return {
    setBase, getBase, getToken, setToken, clearToken,
    login: code => request('POST', '/auth/wechat-login', { code }),
    getMe: () => request('GET', '/auth/me'),
    updateProfile: d => request('PUT', '/auth/me/profile', d),
    createBirthProfile: d => request('POST', '/birth-profiles', d),
    getMyProfiles: () => request('GET', '/birth-profiles/me'),
    generateReport: d => request('POST', '/reports/generate', d),
    listReports: type => request('GET', `/reports${type ? '?type=' + type : ''}`),
    getReport: id => request('GET', `/reports/${id}`),
    createPoster: reportId => request('POST', `/reports/${reportId}/poster`),
    getDisclaimer: () => request('GET', '/compliance/disclaimer'),
    submitFeedback: d => request('POST', '/feedback', d),
  };
})();
