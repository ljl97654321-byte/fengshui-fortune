/**
 * 首页 — Home Page
 */

const api = require('../../services/api');

Page({
  data: {
    todayDate: '',
    userName: '',
    recentReport: null,
  },

  onLoad() {
    this.setData({
      todayDate: this._formatDate(new Date()),
    });
  },

  onShow() {
    // Refresh data when page shows
    this._loadData();
  },

  _loadData() {
    const app = getApp();
    if (!app.isLoggedIn()) {
      this._doLogin();
      return;
    }

    // Load user info
    api.getMe().then(user => {
      this.setData({ userName: user.nickname || '' });
    }).catch(() => {});

    // Load recent report
    api.listReports().then(reports => {
      if (reports && reports.length > 0) {
        const latest = reports[0];
        const typeLabels = {
          bazi: '八字测算',
          daily_fortune: '每日运势',
          compatibility: '姻缘合盘',
        };
        this.setData({
          recentReport: {
            id: latest.id,
            title: latest.title,
            summary: latest.summary,
            typeLabel: typeLabels[latest.type] || latest.type,
          },
        });
      }
    }).catch(() => {});
  },

  _doLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          api.login(res.code).then(data => {
            getApp().setToken(data.access_token);
            this._loadData();
          }).catch(() => {
            // Retry with mock code
            api.login('dev_mock_user').then(data => {
              getApp().setToken(data.access_token);
              this._loadData();
            }).catch(() => {});
          });
        }
      },
    });
  },

  _formatDate(d) {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    const w = weekDays[d.getDay()];
    return `${y}年${m}月${day}日 星期${w}`;
  },

  goBazi() {
    wx.navigateTo({ url: '/pages/bazi-form/bazi-form' });
  },

  goDailyFortune() {
    wx.navigateTo({ url: '/pages/daily-fortune/daily-fortune' });
  },

  goCompatibility() {
    wx.navigateTo({ url: '/pages/compatibility-form/compatibility-form' });
  },

  goReports() {
    wx.switchTab({ url: '/pages/reports/reports' });
  },

  goReportDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/report-detail/report-detail?id=${id}` });
  },
});
