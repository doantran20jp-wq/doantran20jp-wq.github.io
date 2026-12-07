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

    /* Menu con: rê chuột, bàn phím và chạm */
    if (nav) {
      const groups = Array.from(nav.querySelectorAll('.nav__group'));
      const mobile = () => window.innerWidth <= 1120;
      const sync = (group) => {
        const expanded = mobile() || (!group.classList.contains('is-dismissed') && (group.classList.contains('is-open') || group.matches(':hover') || group.contains(document.activeElement)));
        group.querySelector('button').setAttribute('aria-expanded', String(expanded));
      };
      groups.forEach((group) => {
        const button = group.querySelector('button');
        button.addEventListener('click', () => {
          if (mobile()) return;
          const open = !group.classList.contains('is-open');
          groups.forEach((g) => { g.classList.remove('is-open'); if (g !== group) g.classList.add('is-dismissed'); sync(g); });
          group.classList.toggle('is-dismissed', !open);
          group.classList.toggle('is-open', open);
          sync(group);
        });
        group.addEventListener('mouseenter', () => { group.classList.remove('is-dismissed'); sync(group); });
        group.addEventListener('mouseleave', () => { group.classList.remove('is-open', 'is-dismissed'); sync(group); });
        group.addEventListener('focusin', () => { group.classList.remove('is-dismissed'); sync(group); });
        group.addEventListener('focusout', () => setTimeout(() => { if (!group.contains(document.activeElement)) group.classList.remove('is-open', 'is-dismissed'); sync(group); }, 0));
        sync(group);
      });
      window.addEventListener('resize', () => groups.forEach(sync));
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || mobile()) return;
        groups.forEach((group) => {
          if (group.contains(document.activeElement) || group.matches(':hover') || group.classList.contains('is-open')) {
            group.classList.remove('is-open'); group.classList.add('is-dismissed'); sync(group);
            if (group.contains(document.activeElement)) group.querySelector('button').focus();
          }
        });
      });
    }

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
      window.addEventListener('resize', () => { if (window.innerWidth > 1120) setOpen(false); });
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
            nav.querySelectorAll('.nav__group').forEach((group) => {
              const active = Boolean(group.querySelector('a.is-active'));
              group.querySelector('.nav__toggle').classList.toggle('is-active', active);
            });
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

    /* Ảnh và hiệu ứng thẻ đánh giá */
    const cards = document.querySelectorAll('.review-card');
    const hoverMouse = window.matchMedia('(hover: hover) and (pointer: fine)');
    cards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (!hoverMouse.matches || e.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--tilt-x', ((0.5 - (e.clientY - rect.top) / rect.height) * 12) + 'deg');
        card.style.setProperty('--tilt-y', (((e.clientX - rect.left) / rect.width - 0.5) * 12) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      });
      card.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        cards.forEach((other) => other.classList.toggle('is-lifted', other === card));
      });
    });
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.review-card')) cards.forEach((card) => card.classList.remove('is-lifted'));
    });
    const lightbox = document.querySelector('.review-lightbox');
    if (lightbox && typeof lightbox.showModal === 'function') {
      const picture = lightbox.querySelector('img');
      let photos = [];
      let current = 0;
      const showPhoto = () => {
        picture.src = photos[current].href;
        picture.alt = photos[current].querySelector('img').alt;
      };
      document.querySelectorAll('.review-card__photo').forEach((link) => link.addEventListener('click', (e) => {
        e.preventDefault();
        photos = Array.from(link.closest('.review-card').querySelectorAll('.review-card__photo'));
        current = photos.indexOf(link);
        showPhoto();
        lightbox.showModal();
      }));
      lightbox.querySelector('.review-lightbox__close').addEventListener('click', () => lightbox.close());
      lightbox.querySelector('.review-lightbox__prev').addEventListener('click', () => { current = (current + photos.length - 1) % photos.length; showPhoto(); });
      lightbox.querySelector('.review-lightbox__next').addEventListener('click', () => { current = (current + 1) % photos.length; showPhoto(); });
      lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
      lightbox.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') lightbox.querySelector('.review-lightbox__prev').click();
        if (e.key === 'ArrowRight') lightbox.querySelector('.review-lightbox__next').click();
      });
    }

    const year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  } catch (err) {
    /* Gặp lỗi thì hiện lại toàn bộ nội dung và menu */
    document.documentElement.classList.remove('js');
    console.error('Không thể khởi tạo tương tác của trang:', err);
  }
})();
