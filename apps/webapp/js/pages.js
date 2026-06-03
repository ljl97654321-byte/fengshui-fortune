/**
 * Page rendering functions.
 * Each function renders content into a container element.
 */
const Pages = (() => {

  const TYPE_LABELS = { bazi: '八字测算', daily_fortune: '每日运势', compatibility: '姻缘合盘' };

  function fmtDate(d) {
    const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
    const w = ['日','一','二','三','四','五','六'][d.getDay()];
    return `${y}年${m}月${day}日 星期${w}`;
  }

  // ── Bazi Form ────────────────────────────────
  function renderBaziForm(container) {
    const today = new Date().toISOString().split('T')[0];
    container.innerHTML = `
      <div class="form-group">
        <div class="form-label">姓名（选填）</div>
        <input class="form-input" id="bazi-name" placeholder="如何称呼你" maxlength="20">
      </div>
      <div class="form-group">
        <div class="form-label">性别</div>
        <div class="gender-select" id="bazi-gender">
          <div class="gender-option" data-v="male">男</div>
          <div class="gender-option" data-v="female">女</div>
        </div>
      </div>
      <div class="form-group">
        <div class="form-label">出生日期（公历）</div>
        <input class="form-input" type="date" id="bazi-date" max="${today}">
      </div>
      <div class="form-group">
        <div class="form-label">出生时间</div>
        <input class="form-input" type="time" id="bazi-time" value="12:00">
      </div>
      <div class="form-group">
        <div class="form-label">出生地点</div>
        <input class="form-input" id="bazi-place" placeholder="例如：四川成都" maxlength="50">
      </div>`;
    bindBaziForm();
  }

  function bindBaziForm() {
    const btn = document.getElementById('bazi-submit');
    const check = () => {
      const g = document.querySelector('#bazi-gender .active');
      const d = document.getElementById('bazi-date').value;
      const t = document.getElementById('bazi-time').value;
      const p = document.getElementById('bazi-place').value.trim();
      btn.disabled = !(g && d && t && p);
    };
    document.getElementById('bazi-gender').onclick = e => {
      if (e.target.classList.contains('gender-option')) {
        document.querySelectorAll('#bazi-gender .gender-option').forEach(el => el.classList.remove('active'));
        e.target.classList.add('active');
        check();
      }
    };
    document.getElementById('bazi-date').onchange = check;
    document.getElementById('bazi-time').onchange = check;
    document.getElementById('bazi-place').oninput = check;
    btn.onclick = async () => {
      if (btn.disabled) return;
      App.showLoading(true);
      btn.disabled = true; btn.textContent = '生成中...';
      try {
        await App.ensureLogin();
        const g = document.querySelector('#bazi-gender .active').dataset.v;
        const profile = await API.createBirthProfile({
          name: document.getElementById('bazi-name').value || null,
          gender: g,
          birth_date: document.getElementById('bazi-date').value,
          birth_time: document.getElementById('bazi-time').value + ':00',
          birthplace: document.getElementById('bazi-place').value.trim(),
          calendar_type: 'gregorian',
        });
        const report = await API.generateReport({ type: 'bazi', birth_profile_id: profile.id });
        App.showLoading(false);
        App.navigate('report', report.id);
      } catch (e) {
        App.showLoading(false);
        btn.textContent = '生成八字报告'; check();
        App.toast(e.message);
      }
    };
  }

  // ── Daily Fortune ─────────────────────────────
  async function renderDailyContent(container) {
    App.showLoading(true);
    try {
      await App.ensureLogin();
      const profiles = await API.getMyProfiles();
      if (!profiles || profiles.length === 0) {
        renderDailyForm(container);
        App.showLoading(false);
        return;
      }
      const report = await API.generateReport({ type: 'daily_fortune', birth_profile_id: profiles[0].id });
      let score = '—';
      if (report.sections?.[0]?.items?.[0]) {
        const m = report.sections[0].items[0].match(/(\d+)/);
        if (m) score = m[1];
      }
      const today = new Date();
      container.innerHTML = `
        <div class="score-section">
          <div class="date-label">${today.getFullYear()}年${today.getMonth()+1}月${today.getDate()}日</div>
          <div class="score-badge"><span class="score-text">${score}</span></div>
          <div class="score-outof text-secondary text-small">综合运势</div>
        </div>
        <div class="report-content">
          ${(report.sections || []).map(s => `
            <div class="report-block">
              <div class="section-title">${s.title}</div>
              ${s.body ? `<div class="section-body">${s.body}</div>` : ''}
              ${(s.items || []).map(i => `<div class="section-item">${i}</div>`).join('')}
            </div>`).join('')}
        </div>
        <div class="disclaimer-text">${report.disclaimer || ''}</div>
        <div class="refresh-section"><span class="text-caption text-secondary">今日运势每日仅生成一次</span></div>`;
    } catch (e) {
      App.toast(e.message);
      renderDailyForm(container);
    }
    App.showLoading(false);
  }

  function renderDailyForm(container) {
    const today = new Date().toISOString().split('T')[0];
    container.innerHTML = `
      <div class="empty-container"><div class="empty-icon">🔮</div><div class="empty-text">需要先保存出生信息<br/>才能查看每日运势</div></div>
      <div class="form-group"><div class="form-label">姓名（选填）</div><input class="form-input" id="df-name" placeholder="如何称呼你"></div>
      <div class="form-group"><div class="form-label">性别</div><div class="gender-select" id="df-gender"><div class="gender-option" data-v="male">男</div><div class="gender-option" data-v="female">女</div></div></div>
      <div class="form-group"><div class="form-label">出生日期</div><input class="form-input" type="date" id="df-date" max="${today}"></div>
      <div class="form-group"><div class="form-label">出生时间</div><input class="form-input" type="time" id="df-time" value="12:00"></div>
      <div class="form-group"><div class="form-label">出生地点</div><input class="form-input" id="df-place" placeholder="例如：北京"></div>
      <button class="btn btn-primary btn-block" id="df-submit" disabled>保存并查看今日运势</button>`;
    bindDailyForm();
  }

  function bindDailyForm() {
    const btn = document.getElementById('df-submit');
    const check = () => {
      const g = document.querySelector('#df-gender .active');
      const d = document.getElementById('df-date').value;
      const t = document.getElementById('df-time').value;
      const p = document.getElementById('df-place').value.trim();
      btn.disabled = !(g && d && t && p);
    };
    document.getElementById('df-gender').onclick = e => {
      if (e.target.classList.contains('gender-option')) {
        document.querySelectorAll('#df-gender .gender-option').forEach(el => el.classList.remove('active'));
        e.target.classList.add('active'); check();
      }
    };
    document.getElementById('df-date').onchange = check;
    document.getElementById('df-time').onchange = check;
    document.getElementById('df-place').oninput = check;
    btn.onclick = async () => {
      if (btn.disabled) return;
      App.showLoading(true);
      btn.disabled = true; btn.textContent = '保存中...';
      try {
        await App.ensureLogin();
        const g = document.querySelector('#df-gender .active').dataset.v;
        await API.createBirthProfile({
          name: document.getElementById('df-name').value || null,
          gender: g, birth_date: document.getElementById('df-date').value,
          birth_time: document.getElementById('df-time').value + ':00',
          birthplace: document.getElementById('df-place').value.trim(),
          calendar_type: 'gregorian',
        });
        await renderDailyContent(document.getElementById('daily-content'));
      } catch (e) { App.toast(e.message); }
      App.showLoading(false);
      btn.textContent = '保存并查看今日运势'; check();
    };
  }

  // ── Compatibility ──────────────────────────────
  function renderCompatForm(container) {
    const today = new Date().toISOString().split('T')[0];
    container.innerHTML = `
      <div class="person-section">
        <div class="person-label">我的信息</div>
        <div class="form-group"><div class="form-label">性别</div><div class="gender-select" id="cp-gender-a"><div class="gender-option" data-v="male">男</div><div class="gender-option" data-v="female">女</div></div></div>
        <div class="form-group"><div class="form-label">出生日期</div><input class="form-input" type="date" id="cp-date-a" max="${today}"></div>
        <div class="form-group"><div class="form-label">出生时间</div><input class="form-input" type="time" id="cp-time-a" value="12:00"></div>
        <div class="form-group"><div class="form-label">出生地点</div><input class="form-input" id="cp-place-a" placeholder="例如：北京"></div>
      </div>
      <div class="divider"></div>
      <div class="person-section">
        <div class="person-label">对方信息</div>
        <div class="form-group"><div class="form-label">性别</div><div class="gender-select" id="cp-gender-b"><div class="gender-option" data-v="male">男</div><div class="gender-option" data-v="female">女</div></div></div>
        <div class="form-group"><div class="form-label">出生日期</div><input class="form-input" type="date" id="cp-date-b" max="${today}"></div>
        <div class="form-group"><div class="form-label">出生时间</div><input class="form-input" type="time" id="cp-time-b" value="12:00"></div>
        <div class="form-group"><div class="form-label">出生地点</div><input class="form-input" id="cp-place-b" placeholder="例如：上海"></div>
      </div>
      <div class="form-group"><div class="form-label">关系类型</div><div class="rel-type-select" id="cp-rel"><div class="rel-option active" data-v="romantic">感情</div><div class="rel-option" data-v="friendship">友谊</div><div class="rel-option" data-v="business">合作</div></div></div>
      <button class="btn btn-primary btn-block" id="cp-submit" disabled>生成合盘报告</button>
      <div class="form-tip text-caption text-secondary text-center">双方信息仅用于本次合盘分析，不会单独存储对方数据</div>`;
    bindCompatForm();
  }

  function bindCompatForm() {
    const btn = document.getElementById('cp-submit');
    const check = () => {
      const ga = document.querySelector('#cp-gender-a .active');
      const gb = document.querySelector('#cp-gender-b .active');
      const da = document.getElementById('cp-date-a').value, db = document.getElementById('cp-date-b').value;
      const ta = document.getElementById('cp-time-a').value, tb = document.getElementById('cp-time-b').value;
      const pa = document.getElementById('cp-place-a').value.trim(), pb = document.getElementById('cp-place-b').value.trim();
      btn.disabled = !(ga && gb && da && db && ta && tb && pa && pb);
    };
    ['cp-gender-a','cp-gender-b'].forEach(id => {
      document.getElementById(id).onclick = e => {
        if (e.target.classList.contains('gender-option')) {
          document.querySelectorAll(`#${id} .gender-option`).forEach(el => el.classList.remove('active'));
          e.target.classList.add('active'); check();
        }
      };
    });
    document.getElementById('cp-rel').onclick = e => {
      if (e.target.classList.contains('rel-option')) {
        document.querySelectorAll('#cp-rel .rel-option').forEach(el => el.classList.remove('active'));
        e.target.classList.add('active');
      }
    };
    ['cp-date-a','cp-date-b','cp-time-a','cp-time-b'].forEach(id => document.getElementById(id).onchange = check);
    ['cp-place-a','cp-place-b'].forEach(id => document.getElementById(id).oninput = check);
    btn.onclick = async () => {
      if (btn.disabled) return;
      App.showLoading(true);
      btn.disabled = true; btn.textContent = '分析中...';
      try {
        await App.ensureLogin();
        const ga = document.querySelector('#cp-gender-a .active').dataset.v;
        const gb = document.querySelector('#cp-gender-b .active').dataset.v;
        const rel = document.querySelector('#cp-rel .active').dataset.v;
        const profile = await API.createBirthProfile({
          gender: ga, birth_date: document.getElementById('cp-date-a').value,
          birth_time: document.getElementById('cp-time-a').value + ':00',
          birthplace: document.getElementById('cp-place-a').value.trim(),
          calendar_type: 'gregorian',
        });
        const report = await API.generateReport({
          type: 'compatibility', birth_profile_id: profile.id,
          partner_birth_date: document.getElementById('cp-date-b').value,
          partner_birth_time: document.getElementById('cp-time-b').value + ':00',
          partner_gender: gb,
          partner_birthplace: document.getElementById('cp-place-b').value.trim(),
          relationship_type: rel,
        });
        App.showLoading(false);
        App.navigate('report', report.id);
      } catch (e) {
        App.showLoading(false);
        btn.textContent = '生成合盘报告'; check();
        App.toast(e.message);
      }
    };
  }

  // ── Report Detail ──────────────────────────────
  async function renderReportDetail(container, reportId) {
    App.showLoading(true);
    try {
      await App.ensureLogin();
      const report = await API.getReport(reportId);
      const d = new Date(report.created_at);
      const dateStr = `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;
      container.innerHTML = `
        <div class="report-header">
          <div class="header-meta">
            <span class="tag">${TYPE_LABELS[report.type] || report.type}</span>
            <span class="text-caption text-secondary">${dateStr}</span>
          </div>
          <div class="report-title">${report.title}</div>
          <div class="report-summary text-secondary">${report.summary}</div>
        </div>
        <div class="divider"></div>
        <div class="sections">
          ${(report.sections || []).map(s => `
            <div class="report-block">
              <div class="section-title">${s.title}</div>
              ${s.body ? `<div class="section-body">${s.body}</div>` : ''}
              ${(s.items || []).map(i => `<div class="section-item">${i}</div>`).join('')}
            </div>`).join('')}
        </div>
        <div class="tags-section">${(report.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}</div>
        <div class="disclaimer-text">${report.disclaimer || ''}</div>
        <div class="actions" style="margin-top:24px">
          <button class="btn btn-outline btn-block" id="share-poster-btn">生成分享海报</button>
          ${report.type === 'daily_fortune' ? '<button class="btn btn-gold btn-block mt-sm" id="regenerate-btn">重新生成</button>' : ''}
        </div>`;
      document.getElementById('share-poster-btn').onclick = async () => {
        App.showLoading(true);
        try {
          const poster = await API.createPoster(reportId);
          App.showLoading(false);
          window.open(`${API.getBase()}${poster.image_url}`, '_blank');
        } catch(e) { App.showLoading(false); App.toast('海报生成失败'); }
      };
      const regen = document.getElementById('regenerate-btn');
      if (regen) regen.onclick = () => App.navigate('daily');
    } catch (e) { container.innerHTML = `<div class="empty-container"><div class="empty-icon">⚠</div><div class="empty-text">${e.message}</div></div>`; }
    App.showLoading(false);
  }

  // ── Disclaimer ──────────────────────────────────
  async function renderDisclaimer(container) {
    try {
      const data = await API.getDisclaimer();
      container.innerHTML = `<div class="disclaimer-page-content">${(data.text || '').replace(/\n/g, '<br>')}</div>`;
    } catch (e) {
      container.innerHTML = `<p class="text-secondary">本小程序提供的所有内容仅供娱乐和传统文化参考，不构成任何形式的现实决策建议。</p>`;
    }
  }

  return { fmtDate, TYPE_LABELS, renderBaziForm, renderDailyContent, renderCompatForm, renderReportDetail, renderDisclaimer };
})();
