/**
 * 八字测算 — Bazi Reading Form
 */

const api = require('../../services/api');

Page({
  data: {
    name: '',
    gender: '',
    birthDate: '',
    birthTime: '',
    birthplace: '',
    todayStr: '',
    generating: false,
    canSubmit: false,
  },

  onLoad() {
    const today = new Date();
    this.setData({
      todayStr: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
    });
  },

  onNameInput(e) {
    this.setData({ name: e.detail.value });
    this._checkSubmit();
  },

  selectGender(e) {
    this.setData({ gender: e.currentTarget.dataset.gender });
    this._checkSubmit();
  },

  onDateChange(e) {
    this.setData({ birthDate: e.detail.value });
    this._checkSubmit();
  },

  onTimeChange(e) {
    this.setData({ birthTime: e.detail.value });
    this._checkSubmit();
  },

  onBirthplaceInput(e) {
    this.setData({ birthplace: e.detail.value });
    this._checkSubmit();
  },

  _checkSubmit() {
    const { gender, birthDate, birthTime, birthplace } = this.data;
    const canSubmit = !!(gender && birthDate && birthTime && birthplace.trim());
    this.setData({ canSubmit });
  },

  generateBazi() {
    if (!this.data.canSubmit || this.data.generating) return;

    this.setData({ generating: true });

    const app = getApp();
    if (!app.isLoggedIn()) {
      this._loginThenGenerate();
      return;
    }

    this._doGenerate();
  },

  _loginThenGenerate() {
    const app = getApp();
    wx.login({
      success: (res) => {
        api.login(res.code || 'dev_mock_user').then(data => {
          app.setToken(data.access_token);
          this._doGenerate();
        }).catch(() => {
          api.login('dev_mock_user').then(data => {
            app.setToken(data.access_token);
            this._doGenerate();
          }).catch(() => {
            this.setData({ generating: false });
            wx.showToast({ title: '登录失败', icon: 'none' });
          });
        });
      },
      fail: () => {
        this.setData({ generating: false });
      },
    });
  },

  _doGenerate() {
    const { name, gender, birthDate, birthTime, birthplace } = this.data;

    // First, create birth profile
    api.createBirthProfile({
      name: name || null,
      gender,
      birth_date: birthDate,
      birth_time: birthTime + ':00',
      birthplace: birthplace.trim(),
      calendar_type: 'gregorian',
    }).then(profile => {
      // Then generate report
      return api.generateReport({
        type: 'bazi',
        birth_profile_id: profile.id,
      });
    }).then(report => {
      this.setData({ generating: false });
      wx.navigateTo({
        url: `/pages/report-detail/report-detail?id=${report.id}`,
      });
    }).catch(err => {
      this.setData({ generating: false });
      wx.showToast({
        title: err.message || '生成失败，请重试',
        icon: 'none',
        duration: 3000,
      });
    });
  },
});
