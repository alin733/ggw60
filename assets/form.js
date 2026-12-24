(function () {
  'use strict';

  var cfg = window.GGW_FORM || {};
  var endpoint = cfg.endpoint || '';
  var contact = cfg.contact || 'GGW6.0';
  var form = document.getElementById('lead-form');
  if (!form) return;

  var statusEl = document.getElementById('lead-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var copyBtn = document.getElementById('copy-contact');

  function say(kind, text) {
    if (!statusEl) return;
    statusEl.className = 'form-status' + (kind ? ' ' + kind : '');
    statusEl.textContent = text;
  }

  function field(key) {
    var el = form.elements.namedItem(key);
    return el ? String(el.value || '').trim() : '';
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      }
      document.body.removeChild(ta);
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      copyText(contact).then(function () {
        say('ok', '已复制：' + contact + '。打开微信或 QQ 粘贴添加。');
      }, function () {
        say('bad', '复制失败，请手动记下：' + contact);
      });
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (form.getAttribute('data-busy') === '1') return;

    var payload = {
      name: field('name'),
      contact: field('contact'),
      role: field('role'),
      budget: field('budget'),
      message: field('message'),
      website: field('website'),   // 蜜罐字段，正常访客永远为空
      page: location.pathname
    };

    if (!payload.name || !payload.contact) {
      say('bad', '称呼和联系方式是必填项。');
      return;
    }
    if (!endpoint) {
      say('bad', '表单服务还没配置，请复制下方联系方式找我们。');
      return;
    }

    form.setAttribute('data-busy', '1');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '提交中…'; }
    say('', '正在提交…');

    fetch(endpoint, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) { data = null; }
        return { res: res, data: data };
      });
    }).then(function (r) {
      if (r.res.ok && r.data && r.data.ok) {
        form.reset();
        say('ok', '已收到，1 个工作日内通过你留的方式联系。');
      } else {
        say('bad', (r.data && r.data.message) || '提交失败，请重试，或直接复制联系方式。');
      }
    }).catch(function () {
      say('bad', '网络不通，提交失败。请直接复制联系方式。');
    }).then(function () {
      form.setAttribute('data-busy', '0');
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '提交留资'; }
    });
  });
})();
