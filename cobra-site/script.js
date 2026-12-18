// COBRA Software Solutions — service pillars, menu, terminal, quote form → WhatsApp
(function () {
  'use strict';
  var WA = '9647700070477';
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var IC = {
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/></svg>',
    net: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="19" r="2.2"/><path d="M12 7.2v4.3M12 11.5l-5.6 5.7M12 11.5l5.6 5.7"/></svg>',
    srv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="6.5" rx="2"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="2"/><path d="M7.5 7.25h.01M7.5 16.75h.01M12 7.25h4.5M12 16.75h4.5"/></svg>'
  };
  var PILLARS = [
    { ic: 'code', t: ['برمجة', 'Code'], d: ['أنظمة ومواقع وتطبيقات مبنية على طريقة عملك.', 'Systems, websites and apps built around how you work.'], s: [
      ['برمجة مواقع وأنظمة', 'لوحات تحكم، صلاحيات، تقارير وقواعد بيانات.', 'Websites and systems', 'Dashboards, permissions, reports and databases.'],
      ['تطبيقات موبايل', 'Android وiOS مرتبطة بأنظمتك.', 'Mobile apps', 'Android and iOS, connected to your systems.'],
      ['مساعدة تعليمية لمشاريع الطلاب', 'إرشاد، مراجعة كود وتدريب على التنفيذ.', 'Student project guidance', 'Mentoring, code review and hands-on training.']
    ] },
    { ic: 'net', t: ['شبكات', 'Networks'], d: ['شبكة مستقرة ومراقبة، من البرج حتى المشترك.', 'A stable, monitored network, from the tower to the subscriber.'], s: [
      ['تصميم وإعداد شبكات', 'MikroTik وCisco، VLAN وتوجيه.', 'Network design and setup', 'MikroTik and Cisco, VLANs and routing.'],
      ['إعداد VPN وربط الفروع', 'WireGuard وL2TP وOpenVPN.', 'VPN and branch links', 'WireGuard, L2TP and OpenVPN.']
    ] },
    { ic: 'srv', t: ['سيرفرات', 'Servers'], d: ['استضافة وتشغيل آمن، مع نسخ احتياطي ومراقبة.', 'Secure hosting with backups and monitoring.'], s: [
      ['استضافة مواقع', 'دومين وشهادة SSL ونسخ احتياطي.', 'Web hosting', 'Domain, SSL certificate and backups.'],
      ['خوادم VPS', 'حسب نظام التشغيل والموارد التي تحتاجها.', 'VPS servers', 'Sized to the OS and resources you need.'],
      ['إدارة سيرفرات وحماية', 'Linux وWindows Server وNginx.', 'Server management and security', 'Linux, Windows Server and Nginx.']
    ] }
  ];

  var box = $('pillars');
  if (box) {
    box.innerHTML = PILLARS.map(function (p) {
      return '<section class="pillar"><div class="pillar-ic">' + IC[p.ic] + '</div><h3 data-en="' + esc(p.t[1]) + '">' + esc(p.t[0]) + '</h3><p data-en="' + esc(p.d[1]) + '">' + esc(p.d[0]) + '</p><ul class="svc">' +
        p.s.map(function (x) { return '<li><button type="button" data-service="' + esc(x[0]) + '"><b data-en="' + esc(x[2]) + '">' + esc(x[0]) + '</b><small data-en="' + esc(x[3]) + '">' + esc(x[1]) + '</small><em data-en="Request">اطلب</em></button></li>'; }).join('') +
        '</ul></section>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-service]'); if (!b) return;
      var sel = $('serviceSelect'); if (sel) sel.value = b.getAttribute('data-service');
      var c = $('contact'); if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      var n = document.querySelector('#quoteForm [name=name]'); if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 500);
    });
  }

  // ready products: tap → contact form prefilled
  var PIC = {
    pharma: '<path d="M10.5 3.5a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7-7z"/><path d="M7 7l7 7"/>',
    tooth: '<path d="M7 3.5c-2.5 0-4 2-4 4.5 0 3 1.5 4 2 7s1 6 2.5 6 1.8-3 2.5-5.5c.3-1 1.7-1 2 0C12.7 18 13 21 14.5 21s2-3 2.5-6 2-4 2-7c0-2.5-1.5-4.5-4-4.5-1.7 0-2.5 1-3.5 1s-1.8-1-3.5-1z"/>',
    finger: '<path d="M12 11v3a6 6 0 0 1-1.5 4"/><path d="M8.5 9.5A3.5 3.5 0 0 1 15.5 11v2c0 2.5-.6 4.6-1.8 6.4"/><path d="M5.5 15.5c.6-1.3 1-2.8 1-4.5a5.5 5.5 0 0 1 11 0v1"/><path d="M18.5 16c-.2 1.4-.6 2.7-1.2 3.8"/><path d="M4 9a8.5 8.5 0 0 1 15.5-3.5"/>',
    queue: '<rect x="3" y="4" width="18" height="11" rx="2"/><path d="M7 19h10M12 15v4M8 9.5h3M14 8v3"/>',
    hosp: '<path d="M4 21V7l8-4 8 4v14"/><path d="M12 8v6M9 11h6M9 21v-3h6v3"/>',
    pos: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M8 18h8"/>'
  };
  var PRODUCTS = [
    ['pharma', 'نظام صيدلية', 'المخزون والأدوية وتواريخ الانتهاء والمبيعات.', 'Pharmacy system', 'Stock, medicines, expiry dates and sales.'],
    ['tooth', 'نظام مختبرات الأسنان', 'طلبات الأطباء، ومراحل العمل، والحسابات.', 'Dental lab system', 'Doctor orders, job stages and accounts.'],
    ['finger', 'موارد بشرية وبصمة', 'الحضور بالبصمة، والإجازات، والرواتب.', 'HR and fingerprint', 'Fingerprint attendance, leave and payroll.'],
    ['queue', 'نظام الطابور', 'أرقام انتظار وشاشة نداء للمراجعين.', 'Queue system', 'Waiting tickets and a call-out screen.'],
    ['hosp', 'نظام المستشفيات', 'المرضى، والمواعيد، والأقسام، والفواتير.', 'Hospital system', 'Patients, appointments, departments and billing.'],
    ['pos', 'نظام الكاشير', 'بيع سريع، وفواتير، وجرد، وتقارير يومية.', 'Cashier (POS)', 'Fast sales, receipts, stock and daily reports.']
  ];
  var prod = $('products');
  if (prod) {
    if (!prod.children.length) prod.innerHTML = PRODUCTS.map(function (p) {
      return '<li><button type="button" data-product="' + esc(p[1]) + '" data-product-en="' + esc(p[3]) + '"><span class="pr-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + PIC[p[0]] + '</svg></span><b data-en="' + esc(p[3]) + '">' + esc(p[1]) + '</b><small data-en="' + esc(p[4]) + '">' + esc(p[2]) + '</small></button></li>';
    }).join('');
    prod.addEventListener('click', function (e) {
      var b = e.target.closest('[data-product]'); if (!b) return;
      var en = document.documentElement.lang === 'en';
      var s = $('serviceSelect'); if (s) s.value = 'برمجة مواقع وأنظمة';
      var d = document.querySelector('#quoteForm [name=details]');
      if (d) d.value = en ? 'I would like to know more about: ' + b.getAttribute('data-product-en') : 'أريد معلومات عن: ' + b.getAttribute('data-product');
      var c = $('contact'); if (c) c.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      var n = document.querySelector('#quoteForm [name=name]'); if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 500);
    });
  }

  var sel = $('serviceSelect');
  if (sel) {
    var all = [];
    PILLARS.forEach(function (p) { p.s.forEach(function (x) { all.push([x[0], x[2]]); }); });
    all.push(['خدمة أخرى', 'Something else']);
    sel.insertAdjacentHTML('beforeend', all.map(function (x) { return '<option value="' + esc(x[0]) + '" data-en="' + esc(x[1]) + '">' + esc(x[0]) + '</option>'; }).join(''));
  }

  var burger = $('burger'), nav = $('nav');
  if (burger && nav) {
    var setOpen = function (o) { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o ? 'true' : 'false'); };
    burger.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }

  var bar = $('bar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  var y = $('year'); if (y) y.textContent = new Date().getFullYear();

  // terminal: types once when it comes into view
  var out = $('termOut');
  if (out) {
    var LINES = [
      ['c', '# from idea to production'],
      ['p', '$ cobra plan --requirements'],
      ['ok', '✓ architecture ready'],
      ['p', '$ cobra build --secure'],
      ['ok', '✓ tests passed (42/42)'],
      ['p', '$ cobra deploy --ssl --backup'],
      ['ok', '✓ live on https://your-domain.iq'],
      ['c', '// software · networks · servers']
    ];
    var html = function (n, part) {
      var h = LINES.slice(0, n).map(function (l) { return '<span class="' + l[0] + '">' + esc(l[1]) + '</span>'; }).join('\n');
      if (part) h += (n ? '\n' : '') + '<span class="' + part[0] + '">' + esc(part[1]) + '</span>';
      return h + '<span class="cur"></span>';
    };
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) { out.innerHTML = html(LINES.length); }
    else {
      out.innerHTML = html(0);
      var run = function () {
        var li = 0, ci = 0;
        (function tick() {
          if (li >= LINES.length) { out.innerHTML = html(LINES.length); return; }
          var l = LINES[li], instant = l[0] !== 'p';
          if (instant) { li++; out.innerHTML = html(li); setTimeout(tick, 380); return; }
          ci++;
          out.innerHTML = html(li, [l[0], l[1].slice(0, ci)]);
          if (ci >= l[1].length) { li++; ci = 0; setTimeout(tick, 420); } else setTimeout(tick, 34);
        })();
      };
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: .4 });
      io.observe(out);
    }
  }

  var form = $('quoteForm');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, en = document.documentElement.lang === 'en';
    var svc = f.service.options[f.service.selectedIndex].text;
    var text = en ? 'Hello COBRA,\nName: ' + f.name.value.trim() + '\nService: ' + svc + '\nDetails: ' + f.details.value.trim()
      : 'مرحباً COBRA،\nالاسم: ' + f.name.value.trim() + '\nالخدمة: ' + svc + '\nالتفاصيل: ' + f.details.value.trim();
    hit('wa');
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  });

  // ---- language: Arabic (default) / English
  function setLang(en) {
    var root = document.documentElement;
    root.lang = en ? 'en' : 'ar'; root.dir = en ? 'ltr' : 'rtl';
    document.querySelectorAll('[data-en]').forEach(function (n) {
      if (!n.hasAttribute('data-ar')) n.setAttribute('data-ar', n.textContent);
      n.textContent = en ? n.getAttribute('data-en') : n.getAttribute('data-ar');
    });
    document.querySelectorAll('[data-en-html]').forEach(function (n) {
      if (!n.hasAttribute('data-ar-html')) n.setAttribute('data-ar-html', n.innerHTML);
      n.innerHTML = en ? n.getAttribute('data-en-html') : n.getAttribute('data-ar-html');
    });
    document.querySelectorAll('[data-en-ph]').forEach(function (n) {
      if (!n.hasAttribute('data-ar-ph')) n.setAttribute('data-ar-ph', n.placeholder);
      n.placeholder = en ? n.getAttribute('data-en-ph') : n.getAttribute('data-ar-ph');
    });
    var b = $('langBtn'); if (b) { b.textContent = en ? 'ع' : 'EN'; b.lang = en ? 'ar' : 'en'; b.setAttribute('aria-label', en ? 'العربية' : 'English'); }
    document.title = en ? 'COBRA | Code, networks, servers' : 'COBRA | برمجة، شبكات، سيرفرات';
    try { localStorage.setItem('cobraLang', en ? 'en' : 'ar'); } catch (e) {}
  }
  var lb = $('langBtn');
  if (lb) lb.addEventListener('click', function () { setLang(document.documentElement.lang !== 'en'); });
  var want = /[?&]lang=en\b/.test(location.search) ? 'en' : (function () { try { return localStorage.getItem('cobraLang'); } catch (e) { return null; } })();
  if (want === 'en') setLang(true);

  // ---- visitor counter (daily totals only). Skipped when shown inside the monitor.
  function hit(t) {
    if (window.top !== window.self) return;
    try { fetch('/api/site/hit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: t }), keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
  }
  hit('view');
  document.addEventListener('click', function (e) { var a = e.target.closest('a[href*="wa.me"]'); if (a) hit('wa'); });
})();
