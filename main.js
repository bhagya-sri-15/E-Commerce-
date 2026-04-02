// Main UI interactions: menu toggle, smooth scroll, back-to-top, simple form validation
(function(){
  const checkbox = document.getElementById('checkbox');
  const menuLinks = document.querySelectorAll('.menu-items a');
  const backToTop = document.getElementById('backToTop');

  // Toggle a helper class on body so CSS can respond (mobile menu)
  if (checkbox) {
    checkbox.addEventListener('change', () => {
      document.body.classList.toggle('nav-open', checkbox.checked);
    });
  }

  // Close mobile menu after clicking a nav link
  menuLinks.forEach(link => link.addEventListener('click', () => {
    if (checkbox && checkbox.checked) {
      checkbox.checked = false;
      document.body.classList.remove('nav-open');
    }
  }));

  // Smooth-scroll for same-page anchors
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function(e){
      const href = this.getAttribute('href');
      if (href && href.startsWith('#') && href.length>1) {
        const target = document.querySelector(href);
        if (target) { e.preventDefault(); target.scrollIntoView({behavior:'smooth', block:'start'}); }
      }
    });
  });

  // Back to top show/hide + click
  function updateBackToTop(){
    if (!backToTop) return;
    if (window.scrollY > 300) backToTop.classList.add('visible'); else backToTop.classList.remove('visible');
  }
  updateBackToTop();
  window.addEventListener('scroll', updateBackToTop);
  if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));

  // Simple client-side form validation for contact form
  const form = document.querySelector('form[action*="formspree"]');
  if (form) {
    form.addEventListener('submit', (e) => {
      const name = form.querySelector('input[name="name"]');
      const email = form.querySelector('input[name="email"]');
      const msg = form.querySelector('textarea[name="message"]');
      const ok = name && email && msg && name.value.trim() && email.value.trim() && msg.value.trim().length >= 10;
      if (!ok) {
        e.preventDefault();
        alert('Please enter name, email and a message (at least 10 characters).');
      }
    });
  }

  /* ===== Cart system (localStorage) ===== */
  const CART_KEY = 'ecom_cart_v1';
  let cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');

  function saveCart(){
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    renderCartCount();
    renderCartPanel();
  }

  function formatPrice(n){return Number(n).toFixed(2)}

  // create cart UI (button + panel + modal)
  function createCartUI(){
    if (document.querySelector('.cart-btn')) return;
    const btn = document.createElement('button'); btn.className='cart-btn'; btn.title='Cart'; btn.innerHTML = "<i class='bx bx-shopping-bag' style='font-size:20px'></i><span class='count'>0</span>";
    document.body.appendChild(btn);

    const panel = document.createElement('aside'); panel.className='cart-panel';
    panel.innerHTML = `
      <header><h3>Your Cart</h3><button class='close-cart' aria-label='Close'>&times;</button></header>
      <div class='cart-items'></div>
      <div class='cart-footer'>
        <div class='total'><span>Total</span><span class='total-amount'>$0.00</span></div>
        <button class='checkout-btn'>Proceed to Checkout</button>
      </div>
    `;
    document.body.appendChild(panel);

    const modal = document.createElement('div'); modal.className='checkout-modal';
    modal.innerHTML = `
      <div class='modal'>
        <h4>Confirm Payment</h4>
        <div class='summary'></div>
        <div style='margin-top:12px'>
          <button class='confirm-pay' style='background:var(--primary-color);color:#fff;border:none;padding:10px;border-radius:6px;cursor:pointer'>Confirm Payment</button>
          <button class='cancel-pay' style='margin-left:8px;padding:10px;border-radius:6px;cursor:pointer'>Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // events
    btn.addEventListener('click', ()=> panel.classList.toggle('open'));
    panel.querySelector('.close-cart').addEventListener('click', ()=> panel.classList.remove('open'));
    panel.querySelector('.checkout-btn').addEventListener('click', ()=> openCheckout());
    modal.querySelector('.cancel-pay').addEventListener('click', ()=> modal.classList.remove('open'));
    modal.querySelector('.confirm-pay').addEventListener('click', ()=> confirmPayment());
  }

  function renderCartCount(){
    const badge = document.querySelector('.cart-btn .count');
    const total = cart.reduce((s,i)=>s+i.qty,0);
    if (badge) badge.textContent = total;
  }

  function renderCartPanel(){
    const panel = document.querySelector('.cart-panel');
    if (!panel) return;
    const container = panel.querySelector('.cart-items'); container.innerHTML='';
    if (cart.length===0){ container.innerHTML = '<p>Your cart is empty.</p>'; panel.querySelector('.total-amount').textContent='$0.00'; return; }
    cart.forEach((item, idx)=>{
      const div = document.createElement('div'); div.className='cart-item';
      div.innerHTML = `
        <img src="${item.img}" alt="">
        <div class='meta'>
          <p>${item.name}</p>
          <div class='qty-controls'>
            <button class='dec' data-index='${idx}'>-</button>
            <span class='qty'>${item.qty}</span>
            <button class='inc' data-index='${idx}'>+</button>
            <button class='remove' data-index='${idx}' style='margin-left:8px;background:transparent;border:none;color:#d00;cursor:pointer'>Remove</button>
          </div>
        </div>
        <div class='price'>$${formatPrice(item.price * item.qty)}</div>
      `;
      container.appendChild(div);
    });
    panel.querySelectorAll('.inc').forEach(b=> b.addEventListener('click', (e)=>{ const i=+e.target.dataset.index; cart[i].qty++; saveCart(); }));
    panel.querySelectorAll('.dec').forEach(b=> b.addEventListener('click', (e)=>{ const i=+e.target.dataset.index; if (cart[i].qty>1){ cart[i].qty--; saveCart(); } else { cart.splice(i,1); saveCart(); } }));
    panel.querySelectorAll('.remove').forEach(b=> b.addEventListener('click', (e)=>{ const i=+e.target.dataset.index; cart.splice(i,1); saveCart(); }));

    const total = cart.reduce((s,i)=>s + i.price * i.qty, 0);
    panel.querySelector('.total-amount').textContent = '$' + formatPrice(total);
  }

  function addToCart(product){
    const existing = cart.find(i=> i.id === product.id);
    if (existing) existing.qty += 1; else cart.push(Object.assign({qty:1}, product));
    saveCart();
    const panel = document.querySelector('.cart-panel'); if (panel) panel.classList.add('open');
  }

  function openCheckout(){
    const modal = document.querySelector('.checkout-modal');
    const summary = modal.querySelector('.summary');
    if (cart.length===0){ alert('Cart is empty'); return; }
    summary.innerHTML = cart.map(i=> `<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>${i.name} x${i.qty}</span><strong>$${formatPrice(i.price * i.qty)}</strong></div>`).join('') + `<hr><div style='display:flex;justify-content:space-between;font-weight:700'><span>Total</span><span>$${formatPrice(cart.reduce((s,i)=>s+i.price*i.qty,0))}</span></div>`;
    modal.classList.add('open');
  }

  function confirmPayment(){
    const modal = document.querySelector('.checkout-modal');
    modal.innerHTML = `<div class='modal'><div class='checkout-success'><h3>Payment Confirmed</h3><p>Thank you! Your order has been placed.</p><button class='close-success' style='margin-top:10px;padding:8px 12px;border:none;border-radius:6px;background:var(--primary-color);color:#fff;cursor:pointer'>Close</button></div></div>`;
    modal.querySelector('.close-success').addEventListener('click', ()=>{ modal.classList.remove('open'); modal.remove(); });
    // clear cart
    cart = []; saveCart();
  }

  // auto-insert Add to Cart buttons for .best-p1 items
  function attachAddButtons(){
    const items = document.querySelectorAll('.best-p1');
    items.forEach((el, idx)=>{
      const container = el.querySelector('.buy-now');
      if (!container) return;
      // avoid adding twice
      if (container.querySelector('.add-cart-btn')) return;
      const nameEl = el.querySelector('.name-of-p p');
      const priceEl = el.querySelector('.price');
      const imgEl = el.querySelector('img');
      const name = nameEl? nameEl.textContent.trim() : `Product ${idx+1}`;
      let priceText = priceEl? priceEl.textContent : '0';
      const m = priceText.match(/([0-9]+\.?[0-9]*)/);
      const price = m? Number(m[1]) : 0;
      const img = imgEl? imgEl.src : '';
      const id = (name + '|' + price).replace(/\s+/g,'_');
      const btn = document.createElement('button'); btn.className='add-cart-btn'; btn.textContent='Add to Cart'; btn.style.marginLeft='8px';
      btn.addEventListener('click', ()=> addToCart({id,name,price,img}));
      container.appendChild(btn);
    });
  }

  // initialize
  createCartUI(); renderCartCount(); renderCartPanel(); attachAddButtons();

})();
$(document).ready(function () {
  $("a").on("click", function (event) {
    if (this.hash !== "") {
      event.preventDefault();

      var hash = this.hash;
      $("html, body").animate(
        {
          scrollTop: $(hash).offset().top,
        },
        800,
        function () {
          window.location.hash = hash;
        }
      );
    }
  });
});

$(".menu-items a").click(function () {
  $("#checkbox").prop("checked", false);
});
