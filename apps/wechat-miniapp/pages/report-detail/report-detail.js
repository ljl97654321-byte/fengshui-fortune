/**
 * 报告详情 — Report Detail Page
 */

const api = require('../../services/api');

Page({
  data: {
    reportId: '',
    report: null,
    loading: true,
    error: '',
    typeLabel: '',
    createdAt: '',
    canRegenerate: false,
    posterUrl: '',
  },

  onLoad(options) {
    const id = options.id;
    if (!id) {
      this.setData({ loading: false, error: '报告ID缺失' });
      return;
    }
    this.setData({ reportId: id });
    this.loadReport();
  },

  loadReport() {
    this.setData({ loading: true, error: '' });

    api.getReport(this.data.reportId).then(report => {
      const typeLabels = {
        bazi: '八字测算',
        daily_fortune: '每日运势',
        compatibility: '姻缘合盘',
      };

      const d = new Date(report.created_at);
      const dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

      this.setData({
        report,
        loading: false,
        typeLabel: typeLabels[report.type] || report.type,
        createdAt: dateStr,
        canRegenerate: report.type === 'daily_fortune',
      });
    }).catch(err => {
      this.setData({
        loading: false,
        error: err.message || '加载报告失败',
      });
    });
  },

  sharePoster() {
    wx.showLoading({ title: '生成海报中...' });

    api.createPoster(this.data.reportId).then(poster => {
      wx.hideLoading();
      this.setData({ posterUrl: poster.image_url });

      // Show poster preview
      const baseUrl = getApp().getApiBase();
      wx.previewImage({
        urls: [`${baseUrl}${poster.image_url}`],
        current: `${baseUrl}${poster.image_url}`,
      });
    }).catch(err => {
      wx.hideLoading();
      wx.showToast({
        title: '海报生成失败',
        icon: 'none',
      });
    });
  },

  regenerate() {
    if (!this.data.canRegenerate) return;

    wx.showModal({
      title: '重新生成',
      content: '将重新生成今日运势，确定继续吗？',
      success: (res) => {
        if (res.confirm) {
          // Navigate back to daily fortune page
          wx.navigateTo({
            url: '/pages/daily-fortune/daily-fortune',
          });
        }
      },
    });
  },

  onShareAppMessage() {
    const report = this.data.report;
    return {
      title: report ? (report.share_text || report.title) : '知命 · 传统文化娱乐参考',
      path: `/pages/report-detail/report-detail?id=${this.data.reportId}`,
    };
  },
});
