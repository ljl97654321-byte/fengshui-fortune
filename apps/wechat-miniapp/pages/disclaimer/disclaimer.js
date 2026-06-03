/**
 * 免责声明 — Disclaimer Page
 */

const api = require('../../services/api');

Page({
  data: {
    disclaimerText: '',
    paragraphs: [],
    agreed: false,
  },

  onLoad() {
    const agreed = wx.getStorageSync('disclaimerAgreed');
    this.setData({ agreed: !!agreed });

    api.getDisclaimer().then(data => {
      const text = data.text || '';
      // Split into paragraphs
      const paragraphs = text
        .split('\n')
        .map(p => p.trim())
        .filter(p => p.length > 0);

      this.setData({
        disclaimerText: text,
        paragraphs,
      });
    }).catch(() => {
      // Fallback disclaimer
      const fallback = '本小程序提供的所有内容仅供娱乐和传统文化参考，不构成任何形式的现实决策建议。';
      this.setData({
        disclaimerText: fallback,
        paragraphs: [fallback],
      });
    });
  },

  agreeDisclaimer() {
    wx.setStorageSync('disclaimerAgreed', true);
    getApp().globalData.disclaimerAgreed = true;
    this.setData({ agreed: true });

    wx.showToast({
      title: '已确认',
      icon: 'success',
    });

    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 1000);
  },
});
