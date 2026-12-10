/* 页面骨架：侧边导航 + 顶栏 + 登录态校验 */
(function (global) {
  const ICONS = {
    chart: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    users:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-3.6 2.9-5.8 6.5-5.8s6.5 2.2 6.5 5.8"/><path d="M17 5.5a3.2 3.2 0 0 1 0 6.2M18.5 14.6c2 .6 3.3 2.2 3.3 4.4"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    user: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.8 3.4-6.2 7.5-6.2s7.5 2.4 7.5 6.2"/></svg>',
    key: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="8" r="4.2"/><path d="M11 11l8 8M17 19l2.2-2.2M14.5 16.5l2-2"/></svg>'
  };

  function navConfig(role) {
    if (role === 'admin') {
      return [
        { label: '数据', items: [{ href: '/dashboard.html', icon: 'chart', text: '数据概览', key: 'dashboard' }] },
        {
          label: '学生管理',
          items: [
            { href: '/students.html', icon: 'users', text: '学生信息', key: 'students' },
            { href: '/student-form.html', icon: 'plus', text: '新增学生', key: 'create' }
          ]
        },
        { label: '账号', items: [{ href: '/profile.html', icon: 'key', text: '账号设置', key: 'profile' }] }
      ];
    }
    return [{ label: '我的', items: [{ href: '/profile.html', icon: 'user', text: '个人信息', key: 'profile' }] }];
  }

  async function bootLayout({ active = '', title = '', crumb = '', allow = [] } = {}) {
    let me;
    try {
      me = await API.get('/api/auth/me');
    } catch (e) {
      location.replace('/index.html');
      return null;
    }

    if (!me.user) {
      location.replace('/index.html');
      return null;
    }
    if (allow.length && !allow.includes(me.user.role)) {
      location.replace(me.user.role === 'student' ? '/profile.html' : '/dashboard.html');
      return null;
    }

    const role = me.user.role;
    const sidebar = document.getElementById('sidebar');
    const topbar = document.getElementById('topbar');

    if (sidebar) {
      const groups = navConfig(role)
        .map(
          (g) => `
          <div class="nav-group-label">${g.label}</div>
          <nav class="nav">
            ${g.items
              .map(
                (it) => `<a href="${it.href}" class="${it.key === active ? 'active' : ''}">
                  <span class="ico">${ICONS[it.icon] || ''}</span><span>${it.text}</span></a>`
              )
              .join('')}
          </nav>`
        )
        .join('');

      sidebar.innerHTML = `
        <div class="brand">
          <div class="brand-mark">🎓</div>
          <div class="brand-text"><b>学生信息管理系统</b><span>STUDENT · SYSTEM</span></div>
        </div>
        ${groups}
        <div class="sidebar-user">
          <div class="avatar">${UI.escapeHtml(UI.initials(me.user.name))}</div>
          <div class="meta">
            <b>${UI.escapeHtml(me.user.name)}</b>
            <span>${role === 'admin' ? '管理员 · ' + UI.escapeHtml(me.user.username) : '学生 · ' + UI.escapeHtml(me.user.username)}</span>
          </div>
          <button class="logout-btn" id="logoutBtn" title="退出登录">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>
          </button>
        </div>`;

      const logout = sidebar.querySelector('#logoutBtn');
      if (logout) {
        logout.addEventListener('click', async () => {
          const ok = await UI.confirmDialog({
            title: '退出登录',
            message: '确定要退出当前账号吗？',
            confirmText: '退出'
          });
          if (!ok) return;
          try {
            await API.post('/api/auth/logout', {});
          } catch (e) {
            /* 忽略 */
          }
          location.replace('/index.html');
        });
      }
    }

    if (topbar) {
      const isDemo = me.mode === 'demo';
      const now = new Date();
      const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
      const dateText = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} 周${week}`;

      topbar.innerHTML = `
        <button class="menu-toggle" id="menuToggle" aria-label="打开菜单">☰</button>
        <div class="tb-crumb">
          <span class="tb-root">学生信息管理系统</span>
          <span class="tb-sep">/</span>
          <span class="tb-cur">${UI.escapeHtml(crumb || title)}</span>
        </div>
        <div class="topbar-right">
          <span class="tb-date">${dateText}</span>
          <span class="mode-badge ${isDemo ? 'demo' : ''}" title="${isDemo ? '当前使用本地演示数据，配置 DATABASE_URL 后自动切换为 Neon 数据库' : '已连接 Neon 云数据库'}">
            <span>●</span>${isDemo ? '演示数据' : 'Neon 已连接'}
          </span>
        </div>`;

      const toggle = topbar.querySelector('#menuToggle');
      const app = document.getElementById('app');
      const backdrop = document.getElementById('backdrop');
      if (toggle && app) {
        toggle.addEventListener('click', () => app.classList.toggle('nav-open'));
      }
      if (backdrop && app) {
        backdrop.addEventListener('click', () => app.classList.remove('nav-open'));
      }
    }

    return me;
  }

  global.bootLayout = bootLayout;
})(window);