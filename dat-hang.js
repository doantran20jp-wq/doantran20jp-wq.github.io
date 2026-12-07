/* Bán cây nho giống: ô bán hàng + cửa sổ đặt mua.
   ĐƠN GỬI VỀ: dán địa chỉ "Ứng dụng web" của Google Apps Script vào ORDER_ENDPOINT
   (xem google-sheets/HUONG-DAN.md). Để trống = chưa cài Sheets: khách vẫn đặt được,
   đơn hiện ra để gửi qua Zalo / SMS. */
const ORDER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzK3D-IwU7b_7LpQT6BDM2Esy9BOPHqJV6HL9OxJ2OUgx7uwCywc0P1_L3KoHzBu70aig/exec';
const FARM_PHONE = '0968905547';

(() => {
  'use strict';
  const vnd = (n) => n.toLocaleString('vi-VN') + 'đ';
  const priceOf = {};

  const MAX = 5000;
  /* ---- Ô bán cây giống dưới mỗi giống nho ---- */
  document.querySelectorAll('.buy').forEach((box) => {
    const name = box.dataset.product;
    const price = parseInt(box.dataset.price, 10) || 0;
    const input = box.querySelector('.qty__input');
    const total = box.querySelector('.buy__total');
    priceOf[name] = price;

    if (price) {
      box.querySelector('.buy__amount').textContent = vnd(price);
      box.querySelector('.buy__unit').textContent = ' / cây';
    }

    const kg = () => Math.min(MAX, Math.max(1, parseInt(input.value, 10) || 1));
    const refresh = () => {
      if (price) { total.hidden = false; total.querySelector('b').textContent = vnd(kg() * price); }
    };
    box.querySelectorAll('.qty__btn').forEach((b) => b.addEventListener('click', () => {
      input.value = Math.min(MAX, Math.max(1, kg() + Number(b.dataset.step))); refresh();
    }));
    input.addEventListener('input', refresh);
    input.addEventListener('blur', () => { input.value = kg(); refresh(); });
    refresh();

    box.querySelector('.buy__btn').addEventListener('click', (e) => {
      const dlg = document.getElementById('order-dialog');
      if (!dlg || typeof dlg.showModal !== 'function') return; /* trình duyệt cũ: mở Zalo */
      e.preventDefault();
      openOrder(name, kg());
    });
  });

  /* ---- Cửa sổ đặt hàng ---- */
  const dlg = document.getElementById('order-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const form = document.getElementById('order-form');
  const done = document.getElementById('order-done');
  const err = document.getElementById('order-err');
  const sum = document.getElementById('order-sum');
  const addr = document.getElementById('order-addr');
  const items = [...form.querySelectorAll('.order__item')];

  const chosen = () => items.map((it) => {
    const on = it.querySelector('input[type=checkbox]').checked;
    const kgIn = it.querySelector('input[type=number]');
    const kg = Math.min(MAX, Math.max(1, parseInt(kgIn.value, 10) || 1));
    return on ? { ten: it.dataset.product, soluong: kg, gia: priceOf[it.dataset.product] || 0 } : null;
  }).filter(Boolean);

  const updateSum = () => {
    const list = chosen();
    const allPriced = list.length && list.every((x) => x.gia);
    sum.textContent = !list.length ? '' : allPriced
      ? 'Tạm tính: ' + vnd(list.reduce((t, x) => t + x.soluong * x.gia, 0)) + ' (chưa gồm phí giao)'
      : 'Nông trại sẽ báo giá khi gọi xác nhận.';
  };

  function openOrder(name, kg) {
    form.hidden = false; done.hidden = true; err.textContent = '';
    items.forEach((it) => {
      const me = it.dataset.product === name;
      it.querySelector('input[type=checkbox]').checked = me;
      if (me) it.querySelector('input[type=number]').value = kg;
    });
    updateSum();
    dlg.showModal();
  }

  form.addEventListener('input', () => { err.textContent = ''; updateSum(); });
  form.addEventListener('change', () => {
    addr.hidden = form.nhan.value !== 'Giao tận nơi';
    updateSum();
  });
  dlg.querySelectorAll('[data-close-order]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  const orderText = (d) => [
    'ĐƠN ĐẶT CÂY NHO GIỐNG - NÔNG TRẠI NHO SẠCH SÔNG LÔ',
    ...d.sanpham.map((x) => '- ' + x.ten + ': ' + x.soluong + ' cây' + (x.gia ? ' x ' + vnd(x.gia) : '')),
    d.tamtinh ? 'Tạm tính: ' + vnd(d.tamtinh) : '',
    'Người đặt: ' + d.ten + ' - ' + d.sdt,
    'Nhận: ' + d.nhan + (d.diachi ? ' - ' + d.diachi : ''),
    d.ngay ? 'Ngày muốn nhận: ' + d.ngay.split('-').reverse().join('/') : '',
    d.tuvan ? 'Cần tư vấn kỹ thuật trồng: Có' : '',
    d.ghichu ? 'Ghi chú: ' + d.ghichu : '',
  ].filter(Boolean).join('\n');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const list = chosen();
    const f = form.elements;
    const phone = f.sdt.value.replace(/\D/g, '');
    if (!list.length) { err.textContent = 'Chọn ít nhất một giống nho.'; return; }
    if (f.ten.value.trim().length < 2) { err.textContent = 'Nhập họ và tên.'; f.ten.focus(); return; }
    if (!/^0\d{9}$/.test(phone)) { err.textContent = 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 0).'; f.sdt.focus(); return; }
    if (f.nhan.value === 'Giao tận nơi' && f.diachi.value.trim().length < 5) { err.textContent = 'Nhập địa chỉ nhận cây.'; f.diachi.focus(); return; }

    const data = {
      sanpham: list,
      tamtinh: list.every((x) => x.gia) ? list.reduce((t, x) => t + x.soluong * x.gia, 0) : 0,
      ten: f.ten.value.trim(), sdt: phone, nhan: f.nhan.value,
      diachi: f.nhan.value === 'Giao tận nơi' ? f.diachi.value.trim() : '',
      ngay: f.ngay.value, ghichu: f.ghichu.value.trim(), tuvan: f.tuvan.checked, website: f.website.value,
    };
    const text = orderText(data);
    const submit = form.querySelector('.order__submit');
    let sent = false;
    if (ORDER_ENDPOINT) {
      submit.disabled = true; submit.textContent = 'Đang gửi...';
      try {
        /* text/plain để không cần bước kiểm tra CORS; Apps Script đọc JSON trong nội dung */
        await fetch(ORDER_ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
        sent = true;
      } catch (_) { sent = false; }
      submit.disabled = false; submit.textContent = 'Gửi đơn đặt cây giống';
    }

    document.getElementById('order-text').textContent = text;
    document.getElementById('order-sms').href = 'sms:' + FARM_PHONE + '?body=' + encodeURIComponent(text);
    document.getElementById('order-done-title').textContent = sent ? 'Đã nhận đơn của bạn' : 'Gửi đơn cho nông trại';
    document.getElementById('order-done-msg').textContent = sent
      ? 'Nông trại sẽ gọi lại cho bạn sớm để xác nhận. Cảm ơn bạn đã tin chọn cây giống Nho Sạch Sông Lô.'
      : 'Bấm "Sao chép đơn" rồi dán vào Zalo, hoặc bấm "Gửi SMS" để gửi ngay nội dung đơn cho nông trại (' + FARM_PHONE.replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') + ').';
    document.getElementById('order-actions').hidden = sent;
    form.hidden = true; done.hidden = false;
    if (sent) form.reset();
  });

  document.getElementById('order-copy').addEventListener('click', async (e) => {
    const t = document.getElementById('order-text').textContent;
    try { await navigator.clipboard.writeText(t); e.target.textContent = 'Đã sao chép'; }
    catch (_) { e.target.textContent = 'Hãy bôi đen và sao chép'; }
  });
})();
