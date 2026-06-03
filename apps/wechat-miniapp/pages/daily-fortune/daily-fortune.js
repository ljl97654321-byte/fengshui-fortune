/**
 * 每日运势 — Daily Fortune
 */

const api = require('../../services/api');

Page({
  data: {
    hasProfile: false,
    loading: false,
    saving: false,
    report: null,
    score: '—',

    // Form fields
    name: '',
    gender: '',
    birthDate: '',
    birthTime: '',
    birthplace: '',
    todayStr: '',
    todayLabel: '',
    canSubmit: false,
  },

  onLoad() {
    const today = new Date();
    const y = today.getFullYear();
    const m = today.getMonth() + 1;
    const d = today.getDate();
    this.setData({
      todayStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      todayLabel: `${y}年${m}月${d}日`,
    });
  },

  onShow() {
    this._loadExisting();
  },

  _loadExisting() {
    const app = getApp();
    if (!app.isLoggedIn()) {
      this._autoLogin();
      return;
    }

    // Check for existing profile
    api.getMyProfiles().then(profiles => {
      if (profiles && profiles.length > 0) {
        this.setData({ hasProfile: true });
        this._loadTodayFortune(profiles[0].id);
      }
    }).catch(() => {});
  },

  _autoLogin() {
    wx.login({
      success: (res) => {
        api.login(res.code || 'dev_mock_user').then(data => {
          getApp().setToken(data.access_token);
          this._loadExisting();
        }).catch(() => {});
      },
    });
  },

  _loadTodayFortune(profileId) {
    this.setData({ loading: true });
    api.generateReport({
      type: 'daily_fortune',
      birth_profile_id: profileId,
    }).then(report => {
      // Extract score from first section items
      let score = '—';
      if (report.sections && report.sections[0] && report.sections[0].items) {
        const item = report.sections[0].items[0] || '';
        const match = item.match(/(\d+)/);
        if (match) score = match[1];
      }

      this.setData({
        report,
        score,
        loading: false,
      });
    }).catch(err => {
      this.setData({ loading: false });
      wx.showToast({
        title: err.message || '获取失败',
        icon: 'none',
      });
    });
  },

  saveAndGenerate() {
    if (!this.data.canSubmit || this.data.saving) return;

    this.setData({ saving: true });

    const { name, gender, birthDate, birthTime, birthplace } = this.data;

    api.createBirthProfile({
      name: name || null,
      gender,
      birth_date: birthDate,
      birth_time: birthTime + ':00',
      birthplace: birthplace.trim(),
      calendar_type: 'gregorian',
    }).then(profile => {
      this.setData({ hasProfile: true, saving: false });
      this._loadTodayFortune(profile.id);
    }).catch(err => {
      this.setData({ saving: false });
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    });
  },

  onNameInput(e) { this.setData({ name: e.detail.value }); this._check(); },
  selectGender(e) { this.setData({ gender: e.currentTarget.dataset.gender }); this._check(); },
  onDateChange(e) { this.setData({ birthDate: e.detail.value }); this._check(); },
  onTimeChange(e) { this.setData({ birthTime: e.detail.value }); this._check(); },
  onBirthplaceInput(e) { this.setData({ birthplace: e.detail.value }); this._check(); },

  _check() {
    const { gender, birthDate, birthTime, birthplace } = this.data;
    this.setData({ canSubmit: !!(gender && birthDate && birthTime && birthplace.trim()) });
  },
});
