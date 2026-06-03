/**
 * 报告 — Reports List Page
 */

const api = require('../../services/api');

Page({
  data: {
    reports: [],
    activeFilter: '',
    loading: true,
  },

  onShow() {
    this.loadReports();
  },

  loadReports() {
    const app = getApp();
    if (!app.isLoggedIn()) {
      wx.login({
        success: (res) => {
          api.login(res.code || 'dev_mock_user').then(data => {
            app.setToken(data.access_token);
            this._fetchReports();
          }).catch(() => {
            this.setData({ loading: false });
          });
        },
      });
      return;
    }
    this._fetchReports();
  },

  _fetchReports() {
    this.setData({ loading: true });

    const filter = this.data.activeFilter || undefined;
    api.listReports(filter).then(reports => {
      const typeLabels = {
        bazi: '八字测算',
        daily_fortune: '每日运势',
        compatibility: '姻缘合盘',
      };

      const items = (reports || []).map(r => {
        const d = new Date(r.created_at);
        return {
          ...r,
          typeLabel: typeLabels[r.type] || r.type,
          dateStr: `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`,
        };
      });

      this.setData({ reports: items, loading: false });
    }).catch(() => {
      this.setData({ reports: [], loading: false });
    });
  },

  setFilter(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ activeFilter: type });
    this._fetchReports();
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/report-detail/report-detail?id=${id}`,
    });
  },

  goHome() {
    wx.switchTab({ url: '/pages/home/home' });
  },
});
