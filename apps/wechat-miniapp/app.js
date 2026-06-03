/**
 * 知命 — Fengshui Fortune WeChat Mini Program
 * App entry point
 */

App({
  globalData: {
    // Backend API base URL — change for production
    apiBaseUrl: 'http://localhost:8000',

    // Auth token
    token: null,

    // Current user info
    userInfo: null,

    // Saved birth profiles
    birthProfiles: [],

    // Disclaimer agreed
    disclaimerAgreed: false,
  },

  onLaunch() {
    // Check stored token
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
    }

    // Check disclaimer
    const agreed = wx.getStorageSync('disclaimerAgreed');
    if (agreed) {
      this.globalData.disclaimerAgreed = true;
    }

    console.log('知命 App launched');
  },

  /**
   * Get the API base URL
   */
  getApiBase() {
    return this.globalData.apiBaseUrl;
  },

  /**
   * Get auth header for API requests
   */
  getAuthHeader() {
    const token = this.globalData.token;
    if (!token) return {};
    return { 'Authorization': `Bearer ${token}` };
  },

  /**
   * Check if user is logged in
   */
  isLoggedIn() {
    return !!this.globalData.token;
  },

  /**
   * Store login token
   */
  setToken(token) {
    this.globalData.token = token;
    wx.setStorageSync('token', token);
  },

  /**
   * Clear login state
   */
  logout() {
    this.globalData.token = null;
    this.globalData.userInfo = null;
    this.globalData.birthProfiles = [];
    wx.removeStorageSync('token');
  },
});
