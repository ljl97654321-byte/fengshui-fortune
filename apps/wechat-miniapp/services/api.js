/**
 * API service layer.
 * All backend communication goes through here.
 * No raw skill files, private prompts, or internal reasoning
 * are ever exposed to the Mini Program frontend.
 */

const app = getApp();

/**
 * Make an authenticated API request.
 */
function request(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const baseUrl = app.getApiBase();
    const headers = {
      'Content-Type': 'application/json',
      ...app.getAuthHeader(),
    };

    wx.request({
      url: `${baseUrl}${path}`,
      method,
      header: headers,
      data: data,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          const msg = (res.data && res.data.detail) || `请求失败 (${res.statusCode})`;
          reject(new Error(msg));
        }
      },
      fail(err) {
        reject(new Error(`网络错误: ${err.errMsg}`));
      },
    });
  });
}

/**
 * Public API methods.
 */
const api = {
  // ── Auth ──────────────────────────────────────
  login(code) {
    return request('POST', '/auth/wechat-login', { code });
  },

  getMe() {
    return request('GET', '/auth/me');
  },

  updateProfile(data) {
    return request('PUT', '/auth/me/profile', data);
  },

  // ── Birth Profiles ────────────────────────────
  createBirthProfile(data) {
    return request('POST', '/birth-profiles', data);
  },

  getMyProfiles() {
    return request('GET', '/birth-profiles/me');
  },

  // ── Reports ───────────────────────────────────
  generateReport(data) {
    return request('POST', '/reports/generate', data);
  },

  listReports(type) {
    let path = '/reports';
    if (type) path += `?type=${type}`;
    return request('GET', path);
  },

  getReport(id) {
    return request('GET', `/reports/${id}`);
  },

  // ── Posters ───────────────────────────────────
  createPoster(reportId) {
    return request('POST', `/reports/${reportId}/poster`);
  },

  getPosters(reportId) {
    return request('GET', `/reports/${reportId}/poster`);
  },

  // ── Compliance ────────────────────────────────
  getDisclaimer() {
    return request('GET', '/compliance/disclaimer');
  },

  submitFeedback(data) {
    return request('POST', '/feedback', data);
  },
};

module.exports = api;
