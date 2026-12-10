
// VALVO intro — center logo flies into the masthead, then the page is revealed top-to-bottom.
(() => {
  const screen = document.getElementById('intro-screen');
  const button = document.getElementById('intro-enter');
  const mastheadLogo = document.querySelector('.brand-logo');

  if (!screen || !button || !mastheadLogo) return;

  let isAnimating = false;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Keep the page still behind the intro until the reveal is complete.
  document.documentElement.classList.add('valvo-intro-active');

  const finishIntro = () => {
    screen.remove();
    document.documentElement.classList.remove('valvo-intro-active');
  };

  button.addEventListener('click', async () => {
    if (isAnimating) return;
    isAnimating = true;
    button.disabled = true;

    if (prefersReducedMotion || typeof button.animate !== 'function') {
      finishIntro();
      return;
    }

    // Capture the exact visual boxes before changing the intro button positioning.
    const startBox = button.getBoundingClientRect();
    const endBox = mastheadLogo.getBoundingClientRect();

    const deltaX = endBox.left - startBox.left;
    const deltaY = endBox.top - startBox.top;
    const finalScale = endBox.width / startBox.width;

    // Convert the centered intro button into a fixed animation layer.
    Object.assign(button.style, {
      position: 'fixed',
      left: `${startBox.left}px`,
      top: `${startBox.top}px`,
      width: `${startBox.width}px`,
      height: `${startBox.height}px`,
      margin: '0',
      transform: 'none',
      transformOrigin: 'top left',
      zIndex: '10002',
      willChange: 'transform'
    });

    try {
      // Move upward first, then glide sideways into the exact logo position.
      const logoFlight = button.animate([
        {
          transform: 'translate3d(0,0,0) scale(1)',
          offset: 0
        },
        {
          transform: `translate3d(${deltaX * 0.08}px,${deltaY * 0.76}px,0) scale(${1 - (1 - finalScale) * 0.76})`,
          offset: 0.76
        },
        {
          transform: `translate3d(${deltaX}px,${deltaY}px,0) scale(${finalScale})`,
          offset: 1
        }
      ], {
        duration: 2350,
        easing: 'cubic-bezier(.68,.02,.22,1)',
        fill: 'forwards'
      });

      await logoFlight.finished;

      // Reveal the actual site from the top edge down; the underlying masthead
      // logo sits exactly beneath the animated logo, creating a seamless handoff.
      const pageReveal = screen.animate([
        { clipPath: 'inset(0 0 0 0)' },
        { clipPath: 'inset(100% 0 0 0)' }
      ], {
        duration: 1100,
        easing: 'cubic-bezier(.72,0,.24,1)',
        fill: 'forwards'
      });

      await pageReveal.finished;
      finishIntro();
    } catch (error) {
      // Never leave the site blocked if an animation is interrupted by the browser.
      finishIntro();
    }
  });
})();
// VALVO — independent page navigation (no long-page scrolling between main menus)
const pageButtons = [...document.querySelectorAll('[data-page]')];
const pageViews = [...document.querySelectorAll('[data-view]')];
const pageLinks = [...document.querySelectorAll('[data-page-link]')];
const nav = document.querySelector('.main-nav');
const menuButton = document.querySelector('.menu-toggle');

function showPage(page, updateUrl = true) {
  const exists = pageViews.some(view => view.dataset.view === page);
  if (!exists) page = 'home';

  pageViews.forEach(view => {
    const active = view.dataset.view === page;
    view.classList.toggle('active', active);
    view.setAttribute('aria-hidden', String(!active));
  });
  pageButtons.forEach(button => {
    const active = button.dataset.page === page;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  nav?.classList.remove('mobile-open');
  menuButton?.setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (updateUrl) history.replaceState(null, '', `#${page}`);
}

pageButtons.forEach(button => {
  button.addEventListener('click', () => showPage(button.dataset.page));
});
pageLinks.forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    showPage(link.dataset.pageLink);
  });
});

if (menuButton && nav) {
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('mobile-open', !open);
  });
}

const initialPage = location.hash.replace('#', '');
showPage(['home', 'collection', 'community', 'about'].includes(initialPage) ? initialPage : 'home', false);

// Collection catalog: live search, category/availability/collection filters and sorting.
const cards = [...document.querySelectorAll('.product-card')];
const catalogSeenDesigns = new Set();
cards.filter(card => card.dataset.category === 'tees').forEach(card => {
  const key = card.querySelector('.product-detail-trigger')?.dataset.product || card.dataset.name;
  if (catalogSeenDesigns.has(key)) card.dataset.variantOnly = 'true'; else catalogSeenDesigns.add(key);
});
const search = document.querySelector('#product-search');
const count = document.querySelector('#product-count');
const empty = document.querySelector('#empty-state');
const sort = document.querySelector('#sort-products');

function updateProducts() {
  const term = (search?.value || '').toLowerCase();
  const categories = [...document.querySelectorAll('.category-filter:checked')].map(input => input.value);
  const availability = document.querySelector('input[name="availability"]:checked')?.value || 'all';
  const collection = document.querySelector('input[name="collection"]:checked')?.value || 'all';

  let visible = cards.filter(card => {
    if (card.dataset.variantOnly === 'true') return false;
    const matchesName = card.dataset.name.toLowerCase().includes(term);
    const matchesCategory = !categories.length || categories.includes(card.dataset.category);
    const matchesAvailability = availability === 'all' || card.dataset.available === 'yes';
    const matchesCollection = collection === 'all' || card.dataset.collection === collection;
    return matchesName && matchesCategory && matchesAvailability && matchesCollection;
  });

  if (sort?.value === 'az') visible.sort((a, b) => a.dataset.name.localeCompare(b.dataset.name));
  if (sort?.value === 'za') visible.sort((a, b) => b.dataset.name.localeCompare(a.dataset.name));
  if (sort?.value === 'price-low') visible.sort((a, b) => Number(a.querySelector('.product-order')?.dataset.price || 0) - Number(b.querySelector('.product-order')?.dataset.price || 0));
  if (sort?.value === 'price-high') visible.sort((a, b) => Number(b.querySelector('.product-order')?.dataset.price || 0) - Number(a.querySelector('.product-order')?.dataset.price || 0));

  const grid = document.querySelector('#product-grid');
  visible.forEach(card => grid.appendChild(card));
  cards.forEach(card => { card.hidden = !visible.includes(card); });
  if (count) count.textContent = `${String(visible.length).padStart(2, '0')} PRODUCTS`;
  if (empty) empty.hidden = visible.length !== 0;
}

[search, sort, ...document.querySelectorAll('.category-filter'),
 ...document.querySelectorAll('input[name="availability"],input[name="collection"]')]
  .filter(Boolean).forEach(control => control.addEventListener('input', updateProducts));




// VALVO product detail gallery: primary product photo, print/material detail, alternate colorway.
const detailModal = document.querySelector('#product-detail-modal');
const detailMainImage = document.querySelector('#detail-main-image');
const detailThumbnails = document.querySelector('#detail-thumbnails');
const detailTitle = document.querySelector('#detail-title');
const detailVariant = document.querySelector('#detail-variant');
const detailPrice = document.querySelector('.detail-price');
const detailDescription = document.querySelector('#detail-description');
const detailSize = document.querySelector('#detail-size');
const detailQtyOutput = document.querySelector('#detail-quantity-value');
const detailOrder = document.querySelector('#detail-order');
const detailColorOptions = document.querySelector('#detail-color-options');
let activeDetail = { product:'', meta:'', price:0, image:'', description:'', category:'', qty:1, size:'', photos:[], variants:[] };
const teeGallery = {
  BLACK: ['assets/tee-black-main.webp','assets/tee-black-collar.webp','assets/tee-black-hem.webp'],
  WHITE: ['assets/tee-white-main.webp','assets/tee-white-collar.webp','assets/tee-white-hem.webp']
};
function renderDetailPhotos(photos) {
  activeDetail.photos = photos.filter(Boolean).slice(0,3);
  if (detailMainImage) detailMainImage.style.backgroundImage = `url("${activeDetail.photos[0]}")`;
  if (!detailThumbnails) return;
  detailThumbnails.innerHTML = activeDetail.photos.map((src,i)=>`<button type="button" class="detail-thumb ${i===0?'active':''}" style="background-image:url('${src}')" aria-label="View product photo ${i+1}" data-photo="${src}"></button>`).join('');
  detailThumbnails.querySelectorAll('.detail-thumb').forEach(thumb=>thumb.addEventListener('click',()=>{
    detailMainImage.style.backgroundImage=`url("${thumb.dataset.photo}")`;
    detailThumbnails.querySelectorAll('.detail-thumb').forEach(item=>item.classList.toggle('active',item===thumb));
  }));
}
function openProductDetail(trigger) {
  const product=trigger.dataset.product || 'VALVO Essential Tee';
  const group=[...document.querySelectorAll('.product-detail-trigger')].filter(item=>item.dataset.product===product);
  const color=trigger.dataset.color || 'BLACK';
  activeDetail={product,meta:trigger.dataset.meta||'DROP 001 · BLACK',price:Number(trigger.dataset.price||189000),image:trigger.dataset.image||'',description:trigger.dataset.description||'Plain regular-fit crewneck tee.',category:'tees',qty:1,size:'',variants:group,color};
  if(detailTitle) detailTitle.textContent=product.toUpperCase();
  if(detailVariant) detailVariant.textContent=color;
  if(detailPrice) detailPrice.textContent=`Rp${activeDetail.price.toLocaleString('id-ID')}`;
  if(detailDescription) detailDescription.textContent=activeDetail.description;
  renderDetailPhotos(teeGallery[color] || teeGallery.BLACK);
  if(detailColorOptions){
    const colorTriggers=['BLACK','WHITE'].map(c=>group.find(item=>item.dataset.color===c)).filter(Boolean);
    detailColorOptions.innerHTML=colorTriggers.map(item=>`<button type="button" class="detail-color-option ${item.dataset.color===color?'active':''}" data-color="${item.dataset.color}" aria-label="${item.dataset.color}" title="${item.dataset.color}"><span></span><small>${item.dataset.color}</small></button>`).join('');
    detailColorOptions.querySelectorAll('.detail-color-option').forEach(option=>option.addEventListener('click',()=>{
      const selected=group.find(item=>item.dataset.color===option.dataset.color);
      if(!selected)return;
      activeDetail.color=selected.dataset.color; activeDetail.meta=selected.dataset.meta; activeDetail.image=selected.dataset.image; activeDetail.price=Number(selected.dataset.price||activeDetail.price); activeDetail.description=selected.dataset.description||activeDetail.description;
      if(detailVariant)detailVariant.textContent=activeDetail.color;
      if(detailPrice)detailPrice.textContent=`Rp${activeDetail.price.toLocaleString('id-ID')}`;
      if(detailDescription)detailDescription.textContent=activeDetail.description;
      renderDetailPhotos(teeGallery[activeDetail.color] || teeGallery.BLACK);
      detailColorOptions.querySelectorAll('.detail-color-option').forEach(x=>x.classList.toggle('active',x===option));
    }));
  }
  if(detailQtyOutput)detailQtyOutput.textContent='1';
  if(detailSize){detailSize.innerHTML='<option value="">SELECT SIZE</option><option>S</option><option>M</option><option>L</option><option>XL</option><option>XXL</option>';detailSize.value='';}
  detailModal?.classList.add('is-open');detailModal?.setAttribute('aria-hidden','false');document.body.classList.add('detail-open');
}
function closeProductDetail(){detailModal?.classList.remove('is-open');detailModal?.setAttribute('aria-hidden','true');document.body.classList.remove('detail-open');}
document.querySelectorAll('.product-detail-trigger').forEach(button=>button.addEventListener('click',()=>openProductDetail(button)));
document.querySelectorAll('[data-detail-close]').forEach(button=>button.addEventListener('click',closeProductDetail));
document.querySelector('#detail-minus')?.addEventListener('click',()=>{activeDetail.qty=Math.max(1,activeDetail.qty-1);if(detailQtyOutput)detailQtyOutput.textContent=String(activeDetail.qty);});
document.querySelector('#detail-plus')?.addEventListener('click',()=>{activeDetail.qty=Math.min(20,activeDetail.qty+1);if(detailQtyOutput)detailQtyOutput.textContent=String(activeDetail.qty);});
detailSize?.addEventListener('change',()=>{activeDetail.size=detailSize.value;});
detailOrder?.addEventListener('click',()=>{
  if(!detailSize?.value){detailSize?.focus();return;} closeProductDetail();
  const proxy=document.createElement('button');proxy.dataset.product=activeDetail.product;proxy.dataset.meta=activeDetail.meta;proxy.dataset.price=String(activeDetail.price);proxy.dataset.category=activeDetail.category;openPreorder(proxy);
  const sizeField=poForm?.querySelector('[name="size"]');const qtyField=poForm?.querySelector('[name="quantity"]');if(sizeField)sizeField.value=detailSize.value;if(qtyField)qtyField.value=String(activeDetail.qty);
});

// VALVO PRE-ORDER — collect buyer and product details, then hand off to WhatsApp.
const VALVO_WHATSAPP = '6285956688921';
const poModal = document.querySelector('#po-modal');
const poForm = document.querySelector('#po-form');
const poSelected = document.querySelector('#po-selected');
let selectedPreorder = { product: '', meta: '' };

function openPreorder(button) {
  selectedPreorder = {
    product: button.dataset.product || 'VALVO Product',
    meta: button.dataset.meta || '',
    price: Number(button.dataset.price || 0),
    category: button.dataset.category || 'tees'
  };
  if (poSelected) poSelected.textContent = `${selectedPreorder.product} / ${selectedPreorder.meta} / Rp${selectedPreorder.price.toLocaleString('id-ID')} per item`;
  const sizeSelect = poForm?.querySelector('[name="size"]');
  if (sizeSelect && selectedPreorder.category === 'caps') {
    sizeSelect.innerHTML = '<option value="" disabled selected>Select size</option><option value="ONE SIZE">ONE SIZE</option>';
  } else if (sizeSelect) {
    sizeSelect.innerHTML = '<option value="" disabled selected>Select size</option><option value="S">S</option><option value="M">M</option><option value="L">L</option><option value="XL">XL</option><option value="XXL">XXL</option>';
  }
  poModal?.classList.add('is-open');
  poModal?.setAttribute('aria-hidden', 'false');
  document.body.classList.add('po-open');
  poForm?.querySelector('[name="size"]')?.focus();
}

function closePreorder() {
  poModal?.classList.remove('is-open');
  poModal?.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('po-open');
}

document.querySelectorAll('.product-order').forEach(button => {
  button.addEventListener('click', () => {
    button.dataset.category = button.closest('.product-card')?.dataset.category || 'tees';
    openPreorder(button);
  });
});

document.querySelectorAll('[data-po-close]').forEach(button => {
  button.addEventListener('click', closePreorder);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && poModal?.classList.contains('is-open')) closePreorder();
  if (event.key === 'Escape' && detailModal?.classList.contains('is-open')) closeProductDetail();
});

poForm?.addEventListener('submit', event => {
  event.preventDefault();
  if (!poForm.reportValidity()) return;
  const data = new FormData(poForm);
  const message = [
    'HALO VALVO! SAYA INGIN MELAKUKAN PRE-ORDER.',
    '',
    `Produk: ${selectedPreorder.product}`,
    `Detail: ${selectedPreorder.meta}`,
    `Ukuran: ${data.get('size')}`,
    `Jumlah: ${data.get('quantity')}`,
    `Harga estimasi per pcs: Rp${selectedPreorder.price.toLocaleString('id-ID')}`,
    `Subtotal estimasi: Rp${(selectedPreorder.price * Number(data.get('quantity') || 1)).toLocaleString('id-ID')}`,
    '',
    `Nama: ${data.get('name')}`,
    `Nomor WhatsApp: ${data.get('phone')}`,
    `Alamat pengiriman: ${data.get('address') || 'Akan saya kirim setelah konfirmasi'}`,
    '',
    'Mohon konfirmasi total harga, biaya pengiriman, metode pembayaran, dan estimasi pengiriman. Saya memahami pesanan diproses setelah konfirmasi dari tim VALVO.'
  ].join('\n');
  const url = `https://wa.me/${VALVO_WHATSAPP}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
  closePreorder();
});
