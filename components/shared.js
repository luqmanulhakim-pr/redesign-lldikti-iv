/**
 * LLDIKTI IV — Shared Component Loader
 * Memuat navbar & footer ke semua halaman secara otomatis.
 * Sertakan di setiap halaman: <script src="/components/shared.js" defer></script>
 */

(function () {
  /* ── 1. Tentukan base path agar works di subfolder ── */
  const BASE = window.location.pathname.includes('/components/')
    ? '../'
    : './';

  /* ── 2. Load & inject HTML component ── */
  async function loadComponent(url, targetId, position = 'beforebegin') {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
      const html = await res.text();
      const target = document.getElementById(targetId);
      if (!target) return;
      target.insertAdjacentHTML(position, html);
    } catch (err) {
      console.warn('[SharedComponents]', err.message);
    }
  }

  /* ⭐ 3. Generate Page Hero dari data attributes ⭐ */
  function initPageHero() {
    const placeholder = document.getElementById('page-hero-placeholder');
    if (!placeholder) return;

    const title    = placeholder.dataset.title    || 'Halaman';
    const subtitle = placeholder.dataset.subtitle || '';
    const height   = placeholder.dataset.height   || '340px';

    // Parse breadcrumb: array of {label, href?}
    let crumbs = [];
    try { crumbs = JSON.parse(placeholder.dataset.breadcrumb || '[]'); } catch(e) {}

    const crumbHTML = [
      `<a href="/index.html"><i class="fas fa-home"></i> Beranda</a>`,
      ...crumbs.map(c =>
        c.href
          ? `<i class="fas fa-chevron-right"></i><a href="${c.href}">${c.label}</a>`
          : `<i class="fas fa-chevron-right"></i><span class="current">${c.label}</span>`
      )
    ].join('');

    const html = `
      <div class="page-hero" style="min-height:${height}">
        <div class="page-hero-glow"></div>
        <div class="page-hero-content">
          <div class="breadcrumb">${crumbHTML}</div>
          <h1 class="page-hero-title">${title}</h1>
          ${subtitle ? `<p class="page-hero-subtitle">${subtitle}</p>` : ''}
        </div>
        <div class="page-hero-shape">
          <svg viewBox="0 0 1440 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,60 C360,0 1080,0 1440,60 L1440,60 L0,60 Z" fill="#FAFCFF"/>
          </svg>
        </div>
      </div>`;

    placeholder.outerHTML = html;
  }

  /* ⭐ 4. Inisialisasi Navbar behaviour ⭐ */
  function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    /* Scroll effect — deteksi otomatis apakah halaman punya dark hero */
    const hero = document.querySelector('.page-hero');
    // Setelah CSS fix, hero yang benar dimulai dari y=0 (top < 10)
    // Jika hero tidak ada atau tidak menutupi area navbar → langsung solid
    const hasTransparentHero = hero && hero.getBoundingClientRect().top < 10;

    if (!hasTransparentHero) {
      // Halaman tanpa hero gelap: navbar selalu solid putih
      navbar.classList.add('scrolled');
    } else {
      // Halaman dengan hero gelap: navbar transparan di atas, solid saat scroll
      const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 60);
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    /* Mark active page */
    const currentPath = window.location.pathname.replace(/\/$/, '') || '/index.html';
    document.querySelectorAll('.nav-link[href]').forEach(link => {
      const href = link.getAttribute('href').replace(/\/$/, '') || '/index.html';
      if (currentPath.endsWith(href.replace(/^\//, ''))) {
        link.classList.add('active-page');
      }
    });

    /* Mega Menu hover logic */
    const backdrop = document.getElementById('backdrop');
    let closeTimer = null;

    const megaMap = {
      'ni-profil':   document.getElementById('mega-profil'),
      'ni-layanan':  document.getElementById('mega-layanan'),
      'ni-publikasi': document.getElementById('mega-publikasi'),
    };

    function openMega(itemId) {
      clearTimeout(closeTimer);
      // Close all others first
      Object.keys(megaMap).forEach(k => {
        if (k !== itemId) closeMega(k, true);
      });
      const item = document.getElementById(itemId);
      const panel = megaMap[itemId];
      if (!item || !panel) return;
      item.classList.add('mega-active');
      panel.classList.add('show');
      if (backdrop) backdrop.classList.add('show');
    }

    function closeMega(itemId, immediate = false) {
      const doClose = () => {
        const item = document.getElementById(itemId);
        const panel = megaMap[itemId];
        if (item) item.classList.remove('mega-active');
        if (panel) panel.classList.remove('show');
        // Hide backdrop only if no mega is open
        const anyOpen = Object.keys(megaMap).some(k => {
          const el = document.getElementById(k);
          return el && el.classList.contains('mega-active');
        });
        if (!anyOpen && backdrop) backdrop.classList.remove('show');
      };
      if (immediate) doClose();
      else closeTimer = setTimeout(doClose, 200);
    }

    Object.keys(megaMap).forEach(itemId => {
      const item = document.getElementById(itemId);
      const panel = megaMap[itemId];
      if (!item) return;
      item.addEventListener('mouseenter', () => openMega(itemId));
      item.addEventListener('mouseleave', () => closeMega(itemId));
      if (panel) {
        panel.addEventListener('mouseenter', () => clearTimeout(closeTimer));
        panel.addEventListener('mouseleave', () => closeMega(itemId));
      }
    });

    if (backdrop) {
      backdrop.addEventListener('click', () => {
        Object.keys(megaMap).forEach(k => closeMega(k, true));
      });
    }

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') Object.keys(megaMap).forEach(k => closeMega(k, true));
    });
  }

  /* ── 4. Inisialisasi Footer behaviour ── */
  function initFooter() {
    /* Update tahun otomatis */
    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    /* Subscribe form */
    const form = document.getElementById('footer-subscribe-form');
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        alert(`Terima kasih! ${input.value} telah berlangganan informasi LLDIKTI Wilayah IV.`);
        form.reset();
      });
    }
  }

  /* ── 5. Main: load then init ── */
  async function main() {
    const navbarPlaceholder = document.getElementById('navbar-placeholder');
    const footerPlaceholder = document.getElementById('footer-placeholder');

    if (navbarPlaceholder) {
      const res = await fetch(BASE + 'components/navbar.html');
      const html = await res.text();
      navbarPlaceholder.outerHTML = html;
    }

    if (footerPlaceholder) {
      const res = await fetch(BASE + 'components/footer.html');
      const html = await res.text();
      footerPlaceholder.outerHTML = html;
    }

    initPageHero(); // HARUS sebelum initNavbar agar hero terdeteksi
    initNavbar();
    initFooter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
