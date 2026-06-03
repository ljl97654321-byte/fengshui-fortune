/**
 * 我的 — Profile Page
 */

const api = require('../../services/api');

Page({
  data: {
    userId: '',
    nickname: '',
    hasProfile: false,
    profileName: '',
    profileGender: '',
    profileBirthDate: '',
    profileBirthTime: '',
    profileBirthplace: '',
    reportCount: 0,
    baziCount: 0,
    dailyCount: 0,
    compatCount: 0,
  },

  onShow() {
    this._loadData();
  },

  _loadData() {
    const app = getApp();
    if (!app.isLoggedIn()) {
      wx.login({
        success: (res) => {
          api.login(res.code || 'dev_mock_user').then(data => {
            app.setToken(data.access_token);
            this._fetchData();
          }).catch(() => {});
        },
      });
      return;
    }
    this._fetchData();
  },

  _fetchData() {
    // Load user info
    api.getMe().then(user => {
      this.setData({
        userId: (user.id || '').slice(0, 8),
        nickname: user.nickname || '',
      });
    }).catch(() => {});

    // Load birth profile
    api.getMyProfiles().then(profiles => {
      if (profiles && profiles.length > 0) {
        const p = profiles[0];
        this.setData({
          hasProfile: true,
          profileName: p.name || '',
          profileGender: p.gender,
          profileBirthDate: p.birth_date,
          profileBirthTime: p.birth_time,
          profileBirthplace: p.birthplace,
        });
      }
    }).catch(() => {});

    // Load report stats
    api.listReports().then(reports => {
      if (!reports) return;
      const bazi = reports.filter(r => r.type === 'bazi').length;
      const daily = reports.filter(r => r.type === 'daily_fortune').length;
      const compat = reports.filter(r => r.type === 'compatibility').length;

      this.setData({
        reportCount: reports.length,
        baziCount: bazi,
        dailyCount: daily,
        compatCount: compat,
      });
    }).catch(() => {});
  },

  editProfile() {
    // Navigate to bazi form which has the birth profile form
    wx.navigateTo({
      url: '/pages/bazi-form/bazi-form',
    });
  },

  goDisclaimer() {
    wx.navigateTo({
      url: '/pages/disclaimer/disclaimer',
    });
  },

  goFeedback() {
    wx.showModal({
      title: '意见反馈',
      editable: true,
      placeholderText: '请输入您的反馈意见...',
      success: (res) => {
        if (res.confirm && res.content) {
          api.submitFeedback({
            content: res.content,
          }).then(() => {
            wx.showToast({ title: '感谢您的反馈', icon: 'success' });
          }).catch(() => {
            wx.showToast({ title: '提交失败', icon: 'none' });
          });
        }
      },
    });
  },

  aboutApp() {
    wx.showModal({
      title: '关于知命',
      content: '知命是一款传统文化娱乐和自省工具。通过八字测算、每日运势和姻缘合盘，帮助您从传统视角了解自我。\n\n所有内容仅供娱乐和传统文化参考，不构成现实决策建议。',
      showCancel: false,
      confirmText: '我知道了',
    });
  },
});
