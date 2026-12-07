/* Tương tác tăng cường: nội dung và liên kết vẫn đọc được khi tắt JavaScript. */
(() => {
  'use strict';
  try {
    const hdr = document.getElementById('hdr');
    const nav = document.getElementById('nav');
    const burger = document.getElementById('burger');

    /* Thanh đầu trang: trong suốt trên ảnh, nền trắng khi cuộn hoặc khi mở menu */
    const update = () => {
      if (hdr) hdr.classList.toggle('solid', window.scrollY > 40 || (nav && nav.classList.contains('open')));
    };
    window.addEventListener('scroll', update, { passive: true });
    update();

    /* Menu điện thoại */
    if (burger && nav) {
      const setOpen = (open) => {
        nav.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.setAttribute('aria-label', open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
        update();
      };
      burger.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
      nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); burger.focus(); }
      });
      window.addEventListener('resize', () => { if (window.innerWidth > 980) setOpen(false); });
    }

    /* Hiện dần từng khối khi cuộn tới; đánh dấu mục đang xem trên menu */
    const reveal = document.querySelectorAll('.rv');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      reveal.forEach((el) => io.observe(el));

      if (nav) {
        const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
        const spy = new IntersectionObserver((entries) => {
          entries.filter((e) => e.isIntersecting).forEach((e) => {
            links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + e.target.id));
          });
        }, { rootMargin: '-40% 0px -55% 0px' });
        links.forEach((l) => { const s = document.getElementById(l.getAttribute('href').slice(1)); if (s) spy.observe(s); });
      }
    } else {
      reveal.forEach((el) => el.classList.add('in'));
    }

    /* Cửa sổ mã QR Zalo (trình duyệt không hỗ trợ <dialog> thì mở thẳng zalo.me) */
    const dlg = document.getElementById('zalo-dialog');
    if (dlg && typeof dlg.showModal === 'function') {
      document.querySelectorAll('.js-zalo').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); dlg.showModal(); }));
      dlg.querySelectorAll('[data-close-dialog]').forEach((b) => b.addEventListener('click', () => dlg.close()));
      dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    }

    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  } catch (err) {
    /* Gặp lỗi thì hiện lại toàn bộ nội dung và menu */
    document.documentElement.classList.remove('js');
    console.error('Không thể khởi tạo tương tác của trang:', err);
  }
})();
