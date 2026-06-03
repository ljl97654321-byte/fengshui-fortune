/**
 * 知命 Web App — Main Router & App Logic
 */
const App = (() => {
  let currentTab = 'home';
  let navStack = [];

  // ── Init ──────────────────────────────────────
  function init() {
    document.getElementById('header-date').textContent = Pages.fmtDate(new Date());
    // Tab bar clicks
    document.querySelectorAll('.tab-item').forEach(el => {
      el.onclick = () => switchTab(el.dataset.tab);
    });
    // Module card clicks
    document.querySelectorAll('.module-card').forEach(el => {
      el.onclick = () => navigate(el.dataset.nav);
    });
    // Section header "查看全部"
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.onclick = () => navigate(el.dataset.nav);
    });
    // Menu items
    document.getElementById('feedback-btn').onclick = () => feedback();
    document.getElementById('about-btn').onclick = () => about();
    document.getElementById('profile-edit-btn').onclick = () => navigate('bazi');
    // Profile empty state
    document.getElementById('profile-empty').onclick = () => navigate('bazi');

    loadHome();
    switchTab('home');
  }

  // ── Navigation ─────────────────────────────────
  function switchTab(tab) {
    currentTab = tab;
    navStack = [];
    // Hide all pages
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    // Show tab page
    const pageId = tab === 'home' ? 'page-home' : tab === 'reports' ? 'page-reports' : 'page-profile';
    document.getElementById(pageId).style.display = 'block';
    // Update tab bar
    document.querySelectorAll('.tab-item').forEach(el => el.classList.remove('active'));
    document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

    if (tab === 'home') loadHome();
    else if (tab === 'reports') loadReports();
    else if (tab === 'profile') loadProfile();
  }

  function navigate(page, data) {
    // Hide all tab pages
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.getElementById('tabbar').style.display = 'none';

    let pageId;
    if (page === 'bazi') {
      pageId = 'page-bazi';
      navStack = ['bazi'];
      Pages.renderBaziForm(document.getElementById('bazi-form'));
    } else if (page === 'daily') {
      pageId = 'page-daily';
      navStack = ['daily'];
      Pages.renderDailyContent(document.getElementById('daily-content'));
    } else if (page === 'compatibility') {
      pageId = 'page-compatibility';
      navStack = ['compatibility'];
      Pages.renderCompatForm(document.getElementById('compat-form'));
    } else if (page === 'report') {
      pageId = 'page-report-detail';
      navStack = ['report', data];
      Pages.renderReportDetail(document.getElementById('report-detail-content'), data);
    } else if (page === 'disclaimer') {
      pageId = 'page-disclaimer';
      navStack = ['disclaimer'];
      Pages.renderDisclaimer(document.getElementById('disclaimer-content'));
    } else if (page === 'back') {
      document.getElementById('tabbar').style.display = 'flex';
      switchTab(currentTab);
      return;
    }
    document.getElementById(pageId).style.display = 'block';
  }

  // Handle back buttons
  document.addEventListener('click', e => {
    if (e.target.dataset.nav === 'back') {
      document.getElementById('tabbar').style.display = 'flex';
      document.querySelectorAll('.subpage').forEach(p => p.style.display = 'none');
      switchTab(currentTab);
    }
  });

  // Handle reports list click (dynamic elements)
  document.getElementById('report-list').addEventListener('click', e => {
    const item = e.target.closest('.report-item');
    if (item) navigate('report', item.dataset.id);
  });

  // ── Auth ───────────────────────────────────────
  async function ensureLogin() {
    if (API.getToken()) return;
    await API.login('dev_web_user_' + Date.now()).then(d => API.setToken(d.access_token));
  }

  // ── Home ────────────────────────────────────────
  async function loadHome() {
    if (!API.getToken()) {
      try { await ensureLogin(); } catch(e) {}
    }
    try {
      const me = await API.getMe();
      const greeting = document.getElementById('greeting');
      if (me.nickname) greeting.textContent = `你好，${me.nickname}`;
    } catch(e) {}

    try {
      const reports = await API.listReports();
      if (reports && reports.length > 0) {
        const r = reports[0];
        document.getElementById('recent-section').style.display = 'block';
        document.getElementById('home-empty').style.display = 'none';
        document.getElementById('recent-card').innerHTML = `
          <div class="recent-type"><span class="tag">${Pages.TYPE_LABELS[r.type] || r.type}</span></div>
          <div class="recent-title text-title">${r.title}</div>
          <div class="recent-summary text-small text-secondary">${r.summary}</div>`;
        document.getElementById('recent-card').onclick = () => navigate('report', r.id);
      }
    } catch(e) {}
  }

  // ── Reports ──────────────────────────────────────
  async function loadReports(filterType) {
    const list = document.getElementById('report-list');
    const empty = document.getElementById('reports-empty');
    const loading = document.getElementById('reports-loading');
    list.innerHTML = ''; empty.style.display = 'none'; loading.style.display = 'block';

    if (!API.getToken()) {
      try { await ensureLogin(); } catch(e) {}
    }

    try {
      const reports = await API.listReports(filterType || undefined);
      loading.style.display = 'none';
      if (!reports || reports.length === 0) { empty.style.display = 'flex'; return; }
      list.innerHTML = reports.map(r => {
        const d = new Date(r.created_at);
        return `<div class="report-item" data-id="${r.id}">
          <div class="report-item-header"><span class="tag">${Pages.TYPE_LABELS[r.type] || r.type}</span><span class="text-caption text-secondary">${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}</span></div>
          <div class="report-item-title text-title">${r.title}</div>
          <div class="report-item-summary text-small text-secondary">${r.summary}</div>
        </div>`;
      }).join('');
    } catch(e) { loading.style.display = 'none'; empty.style.display = 'flex'; }
  }

  // Report filter clicks
  document.getElementById('report-filters').addEventListener('click', e => {
    if (e.target.classList.contains('filter-item')) {
      document.querySelectorAll('#report-filters .filter-item').forEach(el => el.classList.remove('active'));
      e.target.classList.add('active');
      loadReports(e.target.dataset.filter || undefined);
    }
  });

  // ── Profile ──────────────────────────────────────
  async function loadProfile() {
    if (!API.getToken()) {
      try { await ensureLogin(); } catch(e) { return; }
    }
    try {
      const me = await API.getMe();
      document.getElementById('profile-nickname').textContent = me.nickname || '未设置昵称';
      document.getElementById('profile-id').textContent = 'ID: ' + (me.id || '').slice(0, 8);
    } catch(e) {}

    try {
      const profiles = await API.getMyProfiles();
      if (profiles && profiles.length > 0) {
        const p = profiles[0];
        document.getElementById('profile-card').style.display = 'block';
        document.getElementById('profile-empty').style.display = 'none';
        document.getElementById('profile-edit-btn').textContent = '编辑';
        document.getElementById('profile-card').innerHTML = `
          <div class="profile-row"><span class="text-small text-secondary">姓名</span><span class="text-body">${p.name || '未填写'}</span></div>
          <div class="profile-row"><span class="text-small text-secondary">性别</span><span class="text-body">${p.gender === 'male' ? '男' : '女'}</span></div>
          <div class="profile-row"><span class="text-small text-secondary">出生日期</span><span class="text-body">${p.birth_date}</span></div>
          <div class="profile-row"><span class="text-small text-secondary">出生时间</span><span class="text-body">${p.birth_time}</span></div>
          <div class="profile-row"><span class="text-small text-secondary">出生地点</span><span class="text-body">${p.birthplace}</span></div>`;
      }
    } catch(e) {}

    // Stats
    try {
      const reports = await API.listReports();
      const bazi = reports.filter(r => r.type === 'bazi').length;
      const daily = reports.filter(r => r.type === 'daily_fortune').length;
      const compat = reports.filter(r => r.type === 'compatibility').length;
      document.getElementById('profile-stats').innerHTML = `
        <div class="stat-item"><span class="stat-num">${reports.length}</span><span class="stat-label text-caption text-secondary">总报告</span></div>
        <div class="stat-item"><span class="stat-num">${bazi}</span><span class="stat-label text-caption text-secondary">八字</span></div>
        <div class="stat-item"><span class="stat-num">${daily}</span><span class="stat-label text-caption text-secondary">每日</span></div>
        <div class="stat-item"><span class="stat-num">${compat}</span><span class="stat-label text-caption text-secondary">合盘</span></div>`;
    } catch(e) {}
  }

  // ── Feedback ─────────────────────────────────────
  function feedback() {
    const overlay = document.getElementById('modal-overlay');
    document.getElementById('modal-box').innerHTML = `
      <h3>意见反馈</h3>
      <textarea id="fb-text" style="width:100%;height:100px;border:1px solid var(--color-divider);border-radius:8px;padding:12px;font-size:14px;resize:none" placeholder="请输入您的反馈意见..."></textarea>
      <button class="btn btn-primary mt-md" id="fb-submit">提交</button>
      <button class="btn btn-outline mt-sm" id="fb-cancel">取消</button>`;
    overlay.style.display = 'flex';
    document.getElementById('fb-cancel').onclick = () => overlay.style.display = 'none';
    document.getElementById('fb-submit').onclick = async () => {
      const text = document.getElementById('fb-text').value.trim();
      if (!text) return;
      try { await ensureLogin(); await API.submitFeedback({ content: text }); overlay.style.display = 'none'; toast('感谢您的反馈'); } catch(e) { toast('提交失败'); }
    };
  }

  function about() {
    document.getElementById('modal-box').innerHTML = `<h3>关于知命</h3><p>知命是一款传统文化娱乐和自省工具。通过八字测算、每日运势和姻缘合盘，帮助您从传统视角了解自我。</p><p style="font-size:12px;color:#9CA3AF">所有内容仅供娱乐和传统文化参考，不构成现实决策建议。</p><button class="btn btn-primary" id="about-ok">我知道了</button>`;
    document.getElementById('modal-overlay').style.display = 'flex';
    document.getElementById('about-ok').onclick = () => document.getElementById('modal-overlay').style.display = 'none';
  }
  document.getElementById('modal-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.style.display = 'none'; });

  // ── Utilities ───────────────────────────────────
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2000);
  }

  function showLoading(show) {
    document.getElementById('loading-overlay').style.display = show ? 'flex' : 'none';
  }

  return { init, navigate, switchTab, ensureLogin, toast, showLoading };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
