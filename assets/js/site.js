/* UniMind Robotics website: menu, cart, checkout, lesson filters and downloads.
   Settings (prices, WhatsApp number, payment key...) are in assets/js/config.js. */
(function () {
  'use strict';
  const C = window.UNIMIND || { products: [], downloads: {} };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const icon = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ── Money ────────────────────────────────────────────────────────────────
  const money = (amount) => {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: C.currency || 'USD', maximumFractionDigits: 2 }).format(amount);
    } catch {
      return `${C.currency || ''} ${Number(amount).toFixed(2)}`;
    }
  };
  const hasPrice = (p) => typeof p?.price === 'number' && p.price > 0;
  const productById = (id) => (C.products || []).find((p) => p.id === id);

  // ── Menu, year, contact details, reveal ──────────────────────────────────
  const menuBtn = $('.menu-btn');
  const links = $('.nav-links');
  menuBtn?.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

  function fillContacts() {
    const set = (sel, value, href) => {
      $$(sel).forEach((el) => {
        const item = el.closest('[data-optional]') || el;
        if (!value) {
          item.hidden = true;
          return;
        }
        el.textContent = value;
        if (href && el.tagName === 'A') el.href = href;
      });
    };
    set('[data-contact="email"]', C.email, `mailto:${C.email}`);
    set('[data-contact="phone"]', C.phone, `tel:${String(C.phone || '').replace(/[^+\d]/g, '')}`);
    set('[data-contact="whatsapp"]', C.whatsapp ? `+${C.whatsapp}` : '', `https://wa.me/${C.whatsapp}`);
    set('[data-contact="address"]', C.address);
    const socials = $$('[data-social]');
    socials.forEach((a) => {
      const url = C.social?.[a.dataset.social];
      if (url) a.href = url;
      else a.hidden = true;
    });
    $$('.socials').forEach((box) => {
      if (![...box.children].some((a) => !a.hidden)) box.hidden = true;
    });
  }
  fillContacts();

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    }), { threshold: 0.12 })
    : null;
  $$('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('is-in')));

  // ── Toast ────────────────────────────────────────────────────────────────
  let toastTimer = 0;
  function toast(message) {
    let el = $('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.innerHTML = `${icon('check')}<span>${esc(message)}</span>`;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  // ── Downloads: links from config, highlight the right one for this device ─
  function setupDownloads() {
    const d = C.downloads || {};
    $$('[data-download]').forEach((a) => {
      const item = d[a.dataset.download];
      if (item?.file) a.href = item.file;
    });
    $$('[data-download-meta]').forEach((el) => {
      const [key, field] = el.dataset.downloadMeta.split('.');
      const value = d[key]?.[field];
      if (value) el.textContent = value;
    });
    $$('[data-play-store]').forEach((el) => {
      if (C.playStoreUrl) el.href = C.playStoreUrl;
      else el.hidden = true;
    });
    $$('[data-play-store-pending]').forEach((el) => (el.hidden = Boolean(C.playStoreUrl)));
    const ua = navigator.userAgent;
    const platform = /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'windows' : '';
    if (platform) $(`.dl-card[data-platform="${platform}"]`)?.classList.add('is-recommended');
  }
  setupDownloads();

  // ── Lessons page: tabs + search ──────────────────────────────────────────
  function setupLessons() {
    const lists = $$('[data-lesson-list]');
    if (!lists.length) return;
    const tabs = $$('[data-lesson-tab]');
    const search = $('#lesson-search');
    let current = 'blocks';
    const apply = () => {
      const q = (search?.value || '').trim().toLowerCase();
      lists.forEach((list) => {
        const show = list.dataset.lessonList === current;
        list.hidden = !show;
        let visible = 0;
        $$('.lesson', list).forEach((card) => {
          const match = !q || card.textContent.toLowerCase().includes(q);
          card.hidden = !match;
          if (match) visible++;
        });
        const empty = $('.empty', list.parentElement);
        if (show && empty) empty.hidden = visible > 0;
      });
    };
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      current = tab.dataset.lessonTab;
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      apply();
    }));
    search?.addEventListener('input', apply);
    if (location.hash === '#python' || location.hash === '#design') tabs.find((t) => t.dataset.lessonTab === location.hash.slice(1))?.click();
    apply();
  }
  setupLessons();

  // ── Cart (saved in this browser) ─────────────────────────────────────────
  const CART_KEY = 'unimind-cart-v1';
  const loadCart = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return raw.filter((line) => productById(line.id) && line.qty > 0);
    } catch {
      return [];
    }
  };
  let cart = loadCart();
  const saveCart = () => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      /* private mode */
    }
    renderCart();
  };
  const cartCount = () => cart.reduce((n, line) => n + line.qty, 0);
  const allPriced = () => cart.length > 0 && cart.every((line) => hasPrice(productById(line.id)));
  const cartTotal = () => cart.reduce((sum, line) => sum + (productById(line.id)?.price || 0) * line.qty, 0);

  function addToCart(id, qty = 1) {
    const line = cart.find((l) => l.id === id);
    if (line) line.qty = Math.min(99, line.qty + qty);
    else cart.push({ id, qty: Math.min(99, qty) });
    saveCart();
    toast(`${productById(id)?.name} added to your cart`);
  }

  // drawer markup (one per page)
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  const drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.setAttribute('aria-label', 'Your cart');
  drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML = `
    <div class="drawer-head"><h2 data-drawer-title>Your cart</h2><button class="icon-btn" type="button" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="drawer-body" data-drawer-body></div>
    <div class="drawer-foot" data-drawer-foot></div>`;
  document.body.append(overlay, drawer);
  let view = 'cart'; // 'cart' | 'checkout' | 'done'
  let lastOrder = null;

  function openDrawer(nextView = 'cart') {
    view = nextView;
    renderCart();
    overlay.classList.add('is-open');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('[data-close]', drawer).focus(), 50);
  }
  function closeDrawer() {
    overlay.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (view === 'done') view = 'cart';
  }
  overlay.addEventListener('click', closeDrawer);
  $('[data-close]', drawer).addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
  });
  $$('[data-open-cart]').forEach((b) => b.addEventListener('click', () => openDrawer('cart')));

  function renderCart() {
    $$('.cart-count').forEach((el) => (el.textContent = cartCount()));
    const body = $('[data-drawer-body]', drawer);
    const foot = $('[data-drawer-foot]', drawer);
    const title = $('[data-drawer-title]', drawer);
    if (view === 'done' && lastOrder) {
      title.textContent = 'Thank you!';
      body.innerHTML = `<div class="order-done">${icon('check')}<h3>Order ${esc(lastOrder.ref)} sent</h3>
        <p class="muted">${lastOrder.paid ? 'Your payment was successful. ' : ''}UniMind Robotics will contact you on <b>${esc(lastOrder.phone)}</b> to confirm delivery.</p></div>`;
      foot.innerHTML = `<button class="btn btn-blue" type="button" data-close-done style="width:100%">Continue</button>`;
      $('[data-close-done]', foot).addEventListener('click', closeDrawer);
      return;
    }
    if (!cart.length) {
      view = 'cart';
      title.textContent = 'Your cart';
      body.innerHTML = `<div class="empty">${icon('cart', 'icon')}<p>Your cart is empty.</p><a class="btn btn-yellow btn-small" href="shop.html">Shop Ubot kits</a></div>`;
      foot.innerHTML = '';
      return;
    }
    if (view === 'checkout') return renderCheckout(title, body, foot);
    title.textContent = 'Your cart';
    body.innerHTML = cart.map((line) => {
      const p = productById(line.id);
      return `<div class="cart-item" data-line="${esc(line.id)}">
        <img src="${esc(p.image)}" alt="">
        <div><h4>${esc(p.name)}</h4>
          <div class="qty"><button type="button" data-dec aria-label="One less">${icon('minus')}</button><input type="number" min="1" max="99" value="${line.qty}" aria-label="Quantity"><button type="button" data-inc aria-label="One more">${icon('plus')}</button></div></div>
        <div style="text-align:right"><div class="line-price">${hasPrice(p) ? money(p.price * line.qty) : '<span class="small muted">Price on request</span>'}</div>
          <button class="icon-btn" type="button" data-remove aria-label="Remove" style="margin-left:auto;margin-top:6px">${icon('trash')}</button></div>
      </div>`;
    }).join('');
    $$('.cart-item', body).forEach((row) => {
      const line = cart.find((l) => l.id === row.dataset.line);
      $('[data-dec]', row).onclick = () => {
        line.qty = Math.max(1, line.qty - 1);
        saveCart();
      };
      $('[data-inc]', row).onclick = () => {
        line.qty = Math.min(99, line.qty + 1);
        saveCart();
      };
      $('input', row).onchange = (e) => {
        line.qty = Math.min(99, Math.max(1, parseInt(e.target.value, 10) || 1));
        saveCart();
      };
      $('[data-remove]', row).onclick = () => {
        cart = cart.filter((l) => l !== line);
        saveCart();
      };
    });
    const priced = allPriced();
    foot.innerHTML = `
      <div class="cart-total"><span>Total</span><span>${priced ? money(cartTotal()) : 'Confirmed with you'}</span></div>
      ${priced ? '' : '<p class="small muted">Some items have their price confirmed by UniMind Robotics after you order.</p>'}
      <button class="btn btn-green" type="button" data-checkout style="width:100%">${icon('arrow')} Checkout</button>`;
    $('[data-checkout]', foot).onclick = () => {
      view = 'checkout';
      renderCart();
    };
  }

  function orderText(details, ref) {
    const lines = cart.map((line) => {
      const p = productById(line.id);
      return `- ${line.qty} x ${p.name}${hasPrice(p) ? ` (${money(p.price * line.qty)})` : ''}`;
    });
    return [
      `New Ubot order ${ref}`,
      ...lines,
      allPriced() ? `Total: ${money(cartTotal())}` : 'Total: please send me the price',
      '',
      `Name: ${details.name}`,
      `Phone: ${details.phone}`,
      details.email ? `Email: ${details.email}` : '',
      details.school ? `School / organisation: ${details.school}` : '',
      `Delivery: ${details.delivery}${details.address ? ` - ${details.address}` : ''}`,
      details.note ? `Note: ${details.note}` : '',
    ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== '')).join('\n');
  }

  function renderCheckout(title, body, foot) {
    title.textContent = 'Checkout';
    const canPayOnline = Boolean(C.paystackPublicKey) && allPriced();
    body.innerHTML = `
      <form class="checkout-form" novalidate>
        <div class="field"><label for="co-name">Full name *</label><input id="co-name" name="name" autocomplete="name" required></div>
        <div class="field-row">
          <div class="field"><label for="co-phone">Phone / WhatsApp *</label><input id="co-phone" name="phone" type="tel" autocomplete="tel" required></div>
          <div class="field"><label for="co-email">Email${canPayOnline ? ' *' : ''}</label><input id="co-email" name="email" type="email" autocomplete="email" ${canPayOnline ? 'required' : ''}></div>
        </div>
        <div class="field"><label for="co-school">School or organisation</label><input id="co-school" name="school" autocomplete="organization"></div>
        <div class="field"><label for="co-delivery">Delivery</label>
          <select id="co-delivery" name="delivery"><option>Deliver to me</option><option>I will pick it up</option></select></div>
        <div class="field"><label for="co-address">Delivery address / city</label><textarea id="co-address" name="address" autocomplete="street-address"></textarea></div>
        <div class="field"><label for="co-note">Note (optional)</label><input id="co-note" name="note"></div>
        <p class="small muted">${esc(C.deliveryNote || '')}</p>
        <p class="small" data-form-error style="color:#c8323f" hidden></p>
      </form>`;
    const whats = Boolean(C.whatsapp);
    const mail = Boolean(C.email);
    foot.innerHTML = `
      <div class="cart-total"><span>Total</span><span>${allPriced() ? money(cartTotal()) : 'Confirmed with you'}</span></div>
      <div class="pay-options">
        ${canPayOnline ? `<button class="btn btn-green" type="button" data-pay>${icon('credit')} Pay now (card / mobile money)</button>` : ''}
        ${whats ? `<button class="btn ${canPayOnline ? 'btn-white' : 'btn-green'}" type="button" data-whatsapp>${icon('chat')} Send order on WhatsApp</button>` : ''}
        ${mail ? `<button class="btn btn-white" type="button" data-email>${icon('mail')} Send order by email</button>` : ''}
        ${!whats && !mail && !canPayOnline ? `<p class="notice small">${icon('info')}<span>Online ordering is being set up. Please contact UniMind Robotics to order.</span></p>` : ''}
        <button class="btn btn-ghost btn-small" type="button" data-back>Back to cart</button>
      </div>`;
    const form = $('form', body);
    // signed in: fill in the details from the account
    const account = window.UnimindAuth;
    if (account?.user) {
      const p = account.profile || {};
      form.name.value = p.name || account.user.displayName || '';
      form.email.value = account.user.email || '';
      form.phone.value = p.phone || '';
      form.school.value = p.school || '';
      form.address.value = p.city || '';
    }
    const readForm = () => {
      const data = Object.fromEntries(new FormData(form).entries());
      const error = $('[data-form-error]', body);
      const problems = [];
      if (!data.name.trim()) problems.push('your name');
      if (data.phone.replace(/\D/g, '').length < 7) problems.push('a phone number');
      if (canPayOnline && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || '')) problems.push('your email');
      if (data.delivery === 'Deliver to me' && !data.address.trim()) problems.push('a delivery address');
      if (problems.length) {
        error.textContent = `Please add ${problems.join(', ')}.`;
        error.hidden = false;
        return null;
      }
      error.hidden = true;
      return data;
    };
    const finish = (details, ref, paid, channel) => {
      // signed-in customers: keep the order in their account (My account > My orders)
      const account = window.UnimindAuth;
      if (account?.user && account.saveOrder) {
        account.saveOrder({
          ref,
          channel,
          paid,
          items: cart.map((line) => ({ id: line.id, name: productById(line.id).name, qty: line.qty, price: productById(line.id).price ?? null })),
          total: allPriced() ? cartTotal() : null,
          totalText: allPriced() ? money(cartTotal()) : 'Price to be confirmed',
          currency: C.currency,
          customer: details,
        }).catch(() => {});
      }
      lastOrder = { ref, phone: details.phone, paid };
      cart = [];
      saveCart();
      view = 'done';
      renderCart();
    };
    const newRef = () => `UBOT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    $('[data-back]', foot).onclick = () => {
      view = 'cart';
      renderCart();
    };
    $('[data-whatsapp]', foot)?.addEventListener('click', () => {
      const details = readForm();
      if (!details) return;
      const ref = newRef();
      window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(orderText(details, ref))}`, '_blank', 'noopener');
      finish(details, ref, false, 'whatsapp');
    });
    $('[data-email]', foot)?.addEventListener('click', () => {
      const details = readForm();
      if (!details) return;
      const ref = newRef();
      location.href = `mailto:${C.email}?subject=${encodeURIComponent(`Ubot order ${ref}`)}&body=${encodeURIComponent(orderText(details, ref))}`;
      finish(details, ref, false, 'email');
    });
    $('[data-pay]', foot)?.addEventListener('click', async (event) => {
      const details = readForm();
      if (!details) return;
      const button = event.currentTarget;
      button.disabled = true;
      try {
        await loadScript('https://js.paystack.co/v2/inline.js');
        const ref = newRef();
        const summary = orderText(details, ref);
        const popup = new window.PaystackPop();
        popup.newTransaction({
          key: C.paystackPublicKey,
          email: details.email,
          amount: Math.round(cartTotal() * 100),
          currency: C.currency,
          reference: ref,
          metadata: { custom_fields: [{ display_name: 'Order', variable_name: 'order', value: summary }] },
          onSuccess: () => {
            if (C.whatsapp) window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(`${summary}\nPAID online (Paystack ref ${ref})`)}`, '_blank', 'noopener');
            finish(details, ref, true, 'paystack');
          },
          onCancel: () => {
            button.disabled = false;
          },
          onError: () => {
            button.disabled = false;
            toast('Payment could not start. Please try again or order on WhatsApp.');
          },
        });
      } catch {
        button.disabled = false;
        toast('Online payment is not available right now. Please order on WhatsApp.');
      }
    });
  }

  const loadScript = (src) => new Promise((resolve, reject) => {
    if ([...document.scripts].some((s) => s.src === src)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });

  // ── Shop page: product cards from config ─────────────────────────────────
  function renderProducts() {
    const box = $('[data-products]');
    if (!box) return;
    box.innerHTML = (C.products || []).map((p) => `
      <article class="card product reveal is-in" id="${esc(p.id)}">
        <div class="pimg">${p.badge ? `<span class="tag tag-yellow pbadge">${esc(p.badge)}</span>` : ''}<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" class="${/action-/.test(p.image) ? 'cover' : ''}"></div>
        <div class="body">
          <h3>${esc(p.name)}</h3>
          <div class="price ${hasPrice(p) ? '' : 'on-request'}">${hasPrice(p) ? money(p.price) : 'Price on request'}</div>
          <p class="muted">${esc(p.summary)}</p>
          <ul class="ticks">${(p.includes || []).map((i) => `<li>${icon('check')}<span>${esc(i)}</span></li>`).join('')}</ul>
          <div class="buy">
            <div class="qty"><button type="button" data-dec aria-label="One less">${icon('minus')}</button><input type="number" min="1" max="99" value="1" aria-label="Quantity"><button type="button" data-inc aria-label="One more">${icon('plus')}</button></div>
            <button class="btn btn-yellow" type="button" data-add="${esc(p.id)}">${icon('cart')} ${hasPrice(p) ? 'Add to cart' : 'Order'}</button>
          </div>
        </div>
      </article>`).join('');
    $$('.product', box).forEach((card) => {
      const input = $('input', card);
      $('[data-dec]', card).onclick = () => (input.value = Math.max(1, (parseInt(input.value, 10) || 1) - 1));
      $('[data-inc]', card).onclick = () => (input.value = Math.min(99, (parseInt(input.value, 10) || 1) + 1));
      $('[data-add]', card).onclick = () => addToCart(card.id, Math.min(99, Math.max(1, parseInt(input.value, 10) || 1)));
    });
  }
  renderProducts();

  // "Buy" buttons elsewhere on the site
  $$('[data-buy]').forEach((b) => b.addEventListener('click', () => {
    addToCart(b.dataset.buy, 1);
    openDrawer('cart');
  }));
  // price of the main kit on the home page
  $$('[data-price-of]').forEach((el) => {
    const p = productById(el.dataset.priceOf);
    el.textContent = hasPrice(p) ? money(p.price) : 'Price on request';
  });

  // contact form -> email / WhatsApp
  const contact = $('#contact-form');
  contact?.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(contact).entries());
    const message = `Hello UniMind Robotics,\n\n${d.message}\n\n${d.name}${d.school ? `, ${d.school}` : ''}\n${d.reply}`;
    if (C.email) location.href = `mailto:${C.email}?subject=${encodeURIComponent(`Website message from ${d.name}`)}&body=${encodeURIComponent(message)}`;
    else if (C.whatsapp) window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    else toast('Contact details are coming soon.');
  });

  // accounts-fallback: the accounts script cannot run when the page is opened as a file
  if (/^(login|account)$/.test(document.body.dataset.page || '')) {
    setTimeout(() => {
      if (window.UnimindAuth) return;
      $$('[data-auth-forms]').forEach((el) => (el.hidden = true));
      $$('[data-auth-unavailable]').forEach((el) => (el.hidden = false));
      $$('[data-auth-unavailable] [data-reason]').forEach((el) => (el.textContent = 'Accounts work on the published website (https). Open the online website to log in.'));
    }, 2500);
  }

  renderCart();
  window.UnimindShop = { addToCart, openCart: () => openDrawer('cart'), get cart() { return cart; } }; // for testing
})();
