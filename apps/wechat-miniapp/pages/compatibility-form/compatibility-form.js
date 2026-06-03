/**
 * 姻缘合盘 — Relationship Compatibility
 */

const api = require('../../services/api');

Page({
  data: {
    // Person A
    genderA: '',
    birthDateA: '',
    birthTimeA: '',
    birthplaceA: '',

    // Person B
    genderB: '',
    birthDateB: '',
    birthTimeB: '',
    birthplaceB: '',

    relType: 'romantic',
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

  selectGenderA(e) { this.setData({ genderA: e.currentTarget.dataset.gender }); this._check(); },
  selectGenderB(e) { this.setData({ genderB: e.currentTarget.dataset.gender }); this._check(); },
  onDateAChange(e) { this.setData({ birthDateA: e.detail.value }); this._check(); },
  onDateBChange(e) { this.setData({ birthDateB: e.detail.value }); this._check(); },
  onTimeAChange(e) { this.setData({ birthTimeA: e.detail.value }); this._check(); },
  onTimeBChange(e) { this.setData({ birthTimeB: e.detail.value }); this._check(); },
  onPlaceAInput(e) { this.setData({ birthplaceA: e.detail.value }); this._check(); },
  onPlaceBInput(e) { this.setData({ birthplaceB: e.detail.value }); this._check(); },
  selectRelType(e) { this.setData({ relType: e.currentTarget.dataset.type }); },

  _check() {
    const { genderA, birthDateA, birthTimeA, birthplaceA, genderB, birthDateB, birthTimeB, birthplaceB } = this.data;
    const canSubmit = !!(
      genderA && birthDateA && birthTimeA && birthplaceA.trim() &&
      genderB && birthDateB && birthTimeB && birthplaceB.trim()
    );
    this.setData({ canSubmit });
  },

  generateCompatibility() {
    if (!this.data.canSubmit || this.data.generating) return;
    this.setData({ generating: true });

    const app = getApp();
    const doGenerate = () => {
      const { genderA, birthDateA, birthTimeA, birthplaceA, relType } = this.data;

      // Save person A as birth profile first
      api.createBirthProfile({
        gender: genderA,
        birth_date: birthDateA,
        birth_time: birthTimeA + ':00',
        birthplace: birthplaceA.trim(),
        calendar_type: 'gregorian',
      }).then(profile => {
        return api.generateReport({
          type: 'compatibility',
          birth_profile_id: profile.id,
          partner_birth_date: this.data.birthDateB,
          partner_birth_time: this.data.birthTimeB + ':00',
          partner_gender: this.data.genderB,
          partner_birthplace: this.data.birthplaceB.trim(),
          relationship_type: relType,
        });
      }).then(report => {
        this.setData({ generating: false });
        wx.navigateTo({
          url: `/pages/report-detail/report-detail?id=${report.id}`,
        });
      }).catch(err => {
        this.setData({ generating: false });
        wx.showToast({
          title: err.message || '分析失败，请重试',
          icon: 'none',
          duration: 3000,
        });
      });
    };

    if (!app.isLoggedIn()) {
      wx.login({
        success: (res) => {
          api.login(res.code || 'dev_mock_user').then(data => {
            app.setToken(data.access_token);
            doGenerate();
          }).catch(() => {
            this.setData({ generating: false });
          });
        },
      });
    } else {
      doGenerate();
    }
  },
});
