jn/* Enhanced frontend script
     - Builds a small cart panel (if not present)
     - Persists cart to localStorage
     - Wires product buttons on the page
     - Adds real-time search and sorting UI
     - Adds a product detail modal
     Keeps the original HTML structure intact and augments it dynamically.
*/

(function () {
    const STORAGE_KEY = 'ceritacireng_cart_v1';

    // internal cart object: { id: { id, name, price, qty, img } }
    let cart = {};

    function parsePrice(str){
        if(!str) return 0;
        // accept strings like "Rp 12.000" or numbers
        if(typeof str === 'number') return str;
        const n = str.replace(/[Rp.\s,]/g,'').replace(/[^0-9-]/g,'');
        return parseInt(n || '0', 10);
    }

    function formatPrice(n){
        return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
    }

    function saveCart(){
        try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); }catch(e){ console.warn('cannot save cart', e) }
    }

    function loadCart(){
        try{ const data = localStorage.getItem(STORAGE_KEY); cart = data ? JSON.parse(data) : {}; }catch(e){ cart = {}; }
    }

    /*************** CART PANEL UI ***************/
    function createCartPanelIfMissing(){
        if(document.getElementById('cart-panel')) return;
        const panel = document.createElement('aside');
        panel.id = 'cart-panel';
        panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                <strong>Keranjang</strong>
                <button id="close-cart" style="background:transparent;border:0;cursor:pointer;font-weight:700">✕</button>
            </div>
            <div id="cart-items" style="display:flex;flex-direction:column;gap:8px;min-height:80px"></div>
            <div id="cart-empty" class="cart-empty">Belum ada produk di keranjang.</div>
            <div style="margin-top:12px;border-top:1px solid rgba(0,0,0,0.05);padding-top:12px;display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;align-items:center"><small class="muted">Total</small><strong id="cart-total">Rp 0</strong></div>
                <div style="display:flex;gap:8px">
                    <button id="checkout-btn" class="btn-primary">Checkout</button>
                    <button id="clear-cart" class="btn-outline">Kosongkan</button>
                </div>
            </div>
        `;
        document.body.appendChild(panel);

        document.getElementById('close-cart').addEventListener('click', () => toggleCart());
        document.getElementById('checkout-btn').addEventListener('click', checkout);
        document.getElementById('clear-cart').addEventListener('click', clearCart);
    }

    function renderCart(){
        createCartPanelIfMissing();
        const itemsNode = document.getElementById('cart-items');
        const emptyNode = document.getElementById('cart-empty');
        itemsNode.innerHTML = '';
        const ids = Object.keys(cart);
        if(ids.length === 0){ emptyNode.style.display = 'block'; document.getElementById('cart-total').innerText = formatPrice(0) }
        else{
            emptyNode.style.display = 'none';
            let total = 0;
            ids.forEach(id => {
                const it = cart[id];
                total += it.price * it.qty;
                const row = document.createElement('div');
                row.className = 'cart-item';
                row.innerHTML = `
                    <img src="${it.img}" alt="${it.name}">
                    <div class="cart-meta">
                        <div style="display:flex;gap:8px;align-items:center;justify-content:space-between">
                            <div style="display:flex;gap:6px;flex-direction:column">
                                <div class="name">${it.name}</div>
                                <small class="muted">${formatPrice(it.price)}</small>
                            </div>
                            <button data-id="${id}" class="remove-item small-btn">🗑</button>
                        </div>
                        <div class="qty-row">
                            <button class="qty-dec small-btn" data-id="${id}">-</button>
                            <div style="min-width:28px;text-align:center">${it.qty}</div>
                            <button class="qty-inc small-btn" data-id="${id}">+</button>
                        </div>
                    </div>
                `;
                itemsNode.appendChild(row);
            });
            document.getElementById('cart-total').innerText = formatPrice(total);
        }

        // update nav count
        const countEl = ensureNavCount();
        const qty = Object.values(cart).reduce((s,i)=>s+i.qty,0);
        countEl.innerText = qty;

        // attach listeners for the newly created controls
        document.querySelectorAll('#cart-items .remove-item').forEach(btn => btn.addEventListener('click', e => {
            const id = e.currentTarget.dataset.id; delete cart[id]; saveCart(); renderCart();
        }));
        document.querySelectorAll('#cart-items .qty-inc').forEach(btn => btn.addEventListener('click', e => { const id=e.currentTarget.dataset.id; cart[id].qty++; saveCart(); renderCart(); }));
        document.querySelectorAll('#cart-items .qty-dec').forEach(btn => btn.addEventListener('click', e => { const id=e.currentTarget.dataset.id; if(cart[id].qty>1) cart[id].qty--; else delete cart[id]; saveCart(); renderCart(); }));
    }

    function clearCart(){ cart = {}; saveCart(); renderCart(); }

    function toggleCart(){
        createCartPanelIfMissing();
        const panel = document.getElementById('cart-panel');
        const visible = window.getComputedStyle(panel).display !== 'none' && panel.style.display !== 'none';
        panel.style.display = visible ? 'none' : 'block';
    }

    window.toggleCart = toggleCart; // keep the global function the page uses

    function checkout(){
        if(Object.keys(cart).length === 0){ alert('Keranjang kosong. Tambahkan produk dulu.'); return; }
        // simple mock flow
        const total = Object.values(cart).reduce((s,i)=>s + i.price*i.qty,0);
        alert('Checkout mock — Total: ' + formatPrice(total) + '\nTerima kasih! pesanan Anda akan diproses.');
        // clear cart after checkout (mock)
        clearCart();
        toggleCart();
    }

    /*************** PRODUCTS & LISTENERS ***************/
    function ensureNavCount(){
        // create small nav badge inside menu link when missing
        let span = document.getElementById('nav-count');
        if(!span){
            // try find Keranjang link and append span
            const link = Array.from(document.querySelectorAll('.nav-menu a')).find(a => /keranjang/i.test(a.textContent));
            if(link){ span = document.createElement('span'); span.id='nav-count'; span.style.marginLeft='8px'; span.className='badge'; link.appendChild(span); }
            else{
                span = document.createElement('span'); span.id='nav-count'; span.className='badge'; document.body.appendChild(span);
            }
        }
        return span;
    }

    function scanProducts(){
        const nodes = document.querySelectorAll('.product-card');
        const products = [];
        nodes.forEach((el, idx) => {
            const img = el.querySelector('img') ? el.querySelector('img').src : '';
            const name = el.querySelector('h3') ? el.querySelector('h3').innerText.trim() : ('Product ' + (idx+1));
            const priceText = el.querySelector('p') ? el.querySelector('p').innerText.trim() : '0';
            const price = parsePrice(priceText);
            const id = 'p_' + (el.dataset.id || idx);
            el.dataset.pid = id;
            products.push({ id, name, price, img, el });
            // add nice wrapper/controls if missing
            if(!el.querySelector('.meta-row')){
                const meta = document.createElement('div'); meta.className = 'meta-row';
                const title = document.createElement('div'); title.className='title'; title.innerText = name;
                const right = document.createElement('div'); right.className='price'; right.innerText = formatPrice(price);
                meta.appendChild(title);
                meta.appendChild(right);
                el.appendChild(meta);
            }
            // add actions area
            if(!el.querySelector('.actions')){
                const actions = document.createElement('div'); actions.className = 'actions';
                const btn = document.createElement('button'); btn.className = 'btn-primary'; btn.innerText = 'Tambah ke Keranjang'; btn.dataset.pid = id;
                actions.appendChild(btn);
                el.appendChild(actions);
            }
        });
        return products;
    }

    function attachProductListeners(products){
        // add to cart
        document.querySelectorAll('.btn-primary').forEach(btn => {
            btn.addEventListener('click', e => {
                const id = e.currentTarget.dataset.pid;
                const product = products.find(p => p.id === id);
                if(!product) return;
                if(!cart[id]) cart[id] = {...product, qty: 0}; cart[id].qty++;
                saveCart(); renderCart();
                // tiny feedback animation
                e.currentTarget.classList.add('pulse'); setTimeout(()=>e.currentTarget.classList.remove('pulse'), 700);
            });
        });

        // product modal on image / title
        products.forEach(p => {
            const img = p.el.querySelector('img');
            const title = p.el.querySelector('.title') || p.el.querySelector('h3');
            [img, title].forEach(node => {
                if(!node) return; node.style.cursor='pointer'; node.addEventListener('click', ()=> openProductModal(p));
            });
        });
    }

    /*************** PRODUCT DETAIL MODAL ***************/
    function openProductModal(product){
        let modal = document.getElementById('product-modal');
        if(!modal){
            modal = document.createElement('div'); modal.id='product-modal'; modal.style = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.5);z-index:99999;padding:20px';
            modal.innerHTML = `<div id='modal-card' style='width:100%;max-width:920px;border-radius:12px;background:var(--card);padding:18px;box-shadow:var(--shadow-1);display:grid;grid-template-columns:1fr 360px;gap:18px;align-items:start'>
                <div style='display:flex;flex-direction:column;gap:12px'>
                    <img id='modal-img' src='' style='width:100%;height:420px;object-fit:cover;border-radius:8px' />
                    <div id='modal-desc' style='color:var(--muted);font-size:13px'></div>
                </div>
                <div style='padding:8px;display:flex;flex-direction:column;gap:10px'>
                    <div style='display:flex;justify-content:space-between;align-items:center'><strong id='modal-title'></strong><button id='modal-close' class='small-btn'>✕</button></div>
                    <div id='modal-price' style='font-weight:900;color:var(--accent)'></div>
                    <div style='display:flex;gap:8px;margin-top:8px'><button id='modal-add' class='btn-primary'>Tambah ke Keranjang</button></div>
                    <div style='margin-top:8px' id='modal-extra'></div>
                </div>
            </div>`;
            document.body.appendChild(modal);
            document.getElementById('modal-close').addEventListener('click', ()=> { modal.remove(); });
        }
        // fill
        document.getElementById('modal-img').src = product.img || '';
        document.getElementById('modal-title').innerText = product.name || '';
        document.getElementById('modal-price').innerText = formatPrice(product.price);
        document.getElementById('modal-desc').innerText = 'Deskripsi singkat produk — kami menggunakan data dari layout yang ada. Untuk detail lebih lengkap, tambahkan meta di HTML.';
        const addBtn = document.getElementById('modal-add');
        addBtn.onclick = () => { if(!cart[product.id]) cart[product.id] = {...product, qty:0}; cart[product.id].qty++; saveCart(); renderCart(); addBtn.classList.add('pulse'); setTimeout(()=>addBtn.classList.remove('pulse'),500); };
    }

    /*************** SEARCH + SORT UI ***************/
    function ensureSearchAndSort(products){
        const hero = document.querySelector('.hero');
        if(hero && !hero.querySelector('.search-inline')){
            const box = document.createElement('div'); box.className='search-inline';
            box.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 21l-4.35-4.35" stroke="#666" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="11" cy="11" r="6" stroke="#666" stroke-width="1.7"></circle></svg><input id="search-input" placeholder="Cari produk, mis. Cireng pedas..." />';
            hero.appendChild(box);
            // small sort control near products
            const prodList = document.getElementById('product-list');
            if(prodList && !prodList.querySelector('.controls-row')){
                const controls = document.createElement('div'); controls.className='controls-row'; controls.style = 'display:flex;gap:12px;align-items:center;justify-content:space-between;margin-bottom:8px';
                const left = document.createElement('div'); left.style='display:flex;gap:10px;align-items:center';
                const sortBox = document.createElement('select'); sortBox.id='sort-select'; sortBox.innerHTML = '<option value="default">Urutkan</option><option value="price-asc">Termurah</option><option value="price-desc">Termahal</option><option value="popular">Populer</option>';
                left.appendChild(sortBox);
                const right = document.createElement('div'); right.style='display:flex;gap:8px;align-items:center'; right.innerHTML = '<small class="muted"><span id="result-count"></span> produk</small>';
                controls.appendChild(left); controls.appendChild(right);
                prodList.insertBefore(controls, prodList.querySelector('.product-grid'));

                document.getElementById('sort-select').addEventListener('change', function(e){ applySort(products, e.target.value); });
            }

            const input = document.getElementById('search-input');
            const countEl = document.getElementById('result-count'); if(countEl) countEl.innerText = products.length;
            input.addEventListener('input', (e)=>{
                const q = e.target.value.trim().toLowerCase();
                products.forEach(p => { const matches = p.name.toLowerCase().includes(q); p.el.style.display = matches ? 'block' : 'none'; });
                if(countEl) countEl.innerText = products.filter(p=>p.el.style.display!=='none').length;
            });
        }
    }

    function applySort(products, mode){
        const grid = document.querySelector('.product-grid'); if(!grid) return;
        let sorted = [...products];
        if(mode === 'price-asc') sorted.sort((a,b)=>a.price-b.price);
        else if(mode === 'price-desc') sorted.sort((a,b)=>b.price-a.price);
        else if(mode === 'popular') sorted.sort((a,b)=> (b.price * 0.02) - (a.price * 0.02)); // placeholder
        // re-append elements
        sorted.forEach(p => grid.appendChild(p.el));
    }

    /*************** BOOTSTRAP ***************/
    function boot(){
        loadCart(); createCartPanelIfMissing(); renderCart();
        // populate a few sample products dynamically when the grid is small
        addSampleProductsIfNeeded();
        const products = scanProducts(); attachProductListeners(products); ensureSearchAndSort(products);
    }

    function addSampleProductsIfNeeded(){
        const grid = document.querySelector('.product-grid');
        if(!grid) return;
        const existing = grid.querySelectorAll('.product-card').length;
        if(existing >= 6) return; // already ok

        const sample = [
            { name:'Cireng Keju Mozzarella', price:15000, img:'https://i.imgur.com/CLyqJv1.jpeg' },
            { name:'Es Teh Melon', price:9000, img:'https://i.imgur.com/6bYd6o2.jpeg' },
            { name:'Kentang Goreng Crispy', price:18000, img:'https://i.imgur.com/3xx3y7F.jpeg' },
            { name:'Pudding Cokelat', price:12000, img:'https://i.imgur.com/Z2q7i3I.jpeg' },
            { name:'Frozen Riser Pack', price:45000, img:'https://i.imgur.com/xNPkq3i.jpeg' }
        ];

        sample.forEach((p, idx)=>{
            const card = document.createElement('div'); card.className = 'product-card';
            card.innerHTML = `<img src="${p.img}" alt="${p.name}"><h3>${p.name}</h3><p>${formatPrice(p.price)}</p>`;
            grid.appendChild(card);
        });
    }

    // run when the DOM is ready
    if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

})();
