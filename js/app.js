/* 公共工具：请求封装、提示、弹窗、格式化 */
(function (global) {
  const API = {
    async request(url, options = {}) {
      const opts = {
        method: options.method || 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin'
      };
      if (options.body !== undefined) opts.body = JSON.stringify(options.body);

      let res;
      try {
        res = await fetch(url, opts);
      } catch (e) {
        throw new Error('网络连接失败，请检查服务是否启动');
      }

      let data = {};
      try {
        data = await res.json();
      } catch (e) {
        data = { ok: false, message: `服务器返回异常（${res.status}）` };
      }

      if (res.status === 401 && !url.includes('/auth/login')) {
        /* 登录页和注册页本身允许未登录，不能跳转，否则会无限刷新 */
        const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (page !== 'index.html' && page !== 'register.html' && page !== '') {
          location.replace('/index.html?expired=1');
        }
        throw new Error('登录状态已失效');
      }
      if (!res.ok || data.ok === false) {
        throw new Error(data.message || `请求失败（${res.status}）`);
      }
      return data;
    },
    get(url) {
      return API.request(url);
    },
    post(url, body) {
      return API.request(url, { method: 'POST', body });
    },
    put(url, body) {
      return API.request(url, { method: 'PUT', body });
    },
    del(url) {
      return API.request(url, { method: 'DELETE' });
    }
  };

  function mountToastWrap() {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    return wrap;
  }

  function toast(message, type = 'info', duration = 2600) {
    const wrap = mountToastWrap();
    const el = document.createElement('div');
    const icon = type === 'ok' ? '✓' : type === 'err' ? '!' : 'i';
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .25s ease, transform .25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  function confirmDialog(options = {}) {
    const {
      title = '确认操作',
      message = '确定要执行该操作吗？',
      confirmText = '确定',
      cancelText = '取消',
      danger = false
    } = options;

    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'overlay';
      overlay.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true">
          <div class="modal-ico" style="${danger ? '' : 'background:#eef2ff'}">${danger ? '🗑️' : '❓'}</div>
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(message)}</p>
          <div class="actions">
            <button class="btn btn-ghost" data-act="cancel">${escapeHtml(cancelText)}</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="ok">${escapeHtml(confirmText)}</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      requestAnimationFrame(() => overlay.classList.add('show'));

      const close = (val) => {
        overlay.classList.remove('show');
        setTimeout(() => overlay.remove(), 220);
        document.removeEventListener('keydown', onKey);
        resolve(val);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') close(false);
        if (e.key === 'Enter') close(true);
      };

      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) return close(false);
        const act = e.target.closest('[data-act]');
        if (!act) return;
        close(act.dataset.act === 'ok');
      });
      document.addEventListener('keydown', onKey);
    });
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    const s = String(name || '').trim();
    if (!s) return '?';
    return s.length <= 2 ? s.slice(-1) : s.slice(-1);
  }

  function fmtDate(value, withTime = false) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return withTime ? `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
  }

  function fromNow(value) {
    if (!value) return '—';
    const diff = Date.now() - new Date(value).getTime();
    if (Number.isNaN(diff)) return '—';
    const min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return `${min} 分钟前`;
    const hour = Math.floor(min / 60);
    if (hour < 24) return `${hour} 小时前`;
    const day = Math.floor(hour / 24);
    if (day < 30) return `${day} 天前`;
    return fmtDate(value);
  }

  function getQuery(key) {
    return new URLSearchParams(location.search).get(key);
  }

  function debounce(fn, wait = 320) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  global.API = API;
  global.UI = { toast, confirmDialog, escapeHtml, initials, fmtDate, fromNow, getQuery, debounce };
})(window);