let PERFUMES_DATA = [];
let state = {
  category: "todos",
  family: "todas",
  search: "",
  sort: "featured",
  cart: JSON.parse(localStorage.getItem("arven_cart")) || []
};

const FREE_SHIPPING_GOAL = 120000;

const productsGrid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const productModal = document.getElementById("productModal");
const modalBody = document.getElementById("modalBody");
const cartDrawer = document.getElementById("cartDrawer");
const cartBackdrop = document.getElementById("cartBackdrop");
const cartItemsEl = document.getElementById("cartItems");
const cartCountEl = document.getElementById("cartCount");
const cartSubtotalEl = document.getElementById("cartSubtotal");
const shippingTextEl = document.getElementById("shippingText");
const shippingBarEl = document.getElementById("shippingBar");

const formatARS = (num) => "$" + Number(num).toLocaleString("es-AR");

function renderBottleSVG(bottleColor = "#1E1E1E", capColor = "#C6A87C", height = 135) {
  return `
    <svg height="${height}" viewBox="0 0 100 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="38" y="10" width="24" height="22" rx="3" fill="${capColor}"/>
      <rect x="42" y="32" width="16" height="8" fill="#B89B6E"/>
      <rect x="20" y="40" width="60" height="106" rx="10" fill="${bottleColor}"/>
      <rect x="24" y="44" width="10" height="98" rx="4" fill="rgba(255,255,255,0.14)"/>
      <rect x="30" y="68" width="40" height="46" rx="4" fill="#FAF8F5" fill-opacity="0.92"/>
      <text x="50" y="88" text-anchor="middle" fill="#141414" font-family="Georgia, serif" font-size="8" font-weight="bold" letter-spacing="1.5">ARVEN</text>
      <line x1="36" y1="95" x2="64" y2="95" stroke="#C6A87C" stroke-width="1"/>
      <text x="50" y="105" text-anchor="middle" fill="#6B665F" font-family="sans-serif" font-size="5.5" letter-spacing="1">PARFUM</text>
    </svg>
  `;
}

function renderProductVisual(p, isModal = false) {
  if (p.imageUrl) {
    return `<img src="${p.imageUrl}" alt="${p.name}" class="${isModal ? "modal-real-img" : "product-real-img"}" />`;
  }
  return renderBottleSVG(p.bottleColor, p.capColor, isModal ? 190 : 135);
}

// Cargar catálogo desde Supabase
async function loadCatalogFromSupabase() {
  productsGrid.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:40px; color:#6B665F;">Cargando catálogo...</p>`;

  try {
    if (typeof window.supabase !== "undefined" && SUPABASE_URL && SUPABASE_KEY) {
      const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
      const { data, error } = await sb
        .from("perfumes")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        PERFUMES_DATA = data.map((item) => ({
          id: item.id,
          name: item.name,
          house: item.house,
          category: item.category,
          family: item.family,
          tag: item.tag || "Original · Sellado",
          inStock: item.in_stock,
          imageUrl: item.image_url || "",
          bottleColor: item.bottle_color || "#1E1E1E",
          capColor: item.cap_color || "#C6A87C",
          description: item.description || "",
          notes: {
            top: item.notes_top || "Consultar notas",
            heart: item.notes_heart || "Consultar notas",
            base: item.notes_base || "Consultar notas"
          },
          sizes: Array.isArray(item.sizes) && item.sizes.length > 0
            ? item.sizes
            : [{ ml: "100 ml", price: 100000 }]
        }));
        renderProducts();
        return;
      }
    }
  } catch (err) {
    console.warn("Usando catálogo de respaldo:", err);
  }

  PERFUMES_DATA = FALLBACK_PERFUMES;
  renderProducts();
}

function renderProducts() {
  let filtered = PERFUMES_DATA.filter((p) => {
    const matchCat = state.category === "todos" || p.category === state.category;
    const matchFam = state.family === "todas" || p.family === state.family;
    const q = state.search.toLowerCase().trim();
    const matchSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.house.toLowerCase().includes(q) ||
      p.notes.top.toLowerCase().includes(q) ||
      p.notes.heart.toLowerCase().includes(q) ||
      p.notes.base.toLowerCase().includes(q);
    return matchCat && matchFam && matchSearch;
  });

  if (state.sort === "price-asc") {
    filtered.sort((a, b) => a.sizes[0].price - b.sizes[0].price);
  } else if (state.sort === "price-desc") {
    filtered.sort((a, b) => b.sizes[0].price - a.sizes[0].price);
  }

  if (filtered.length === 0) {
    productsGrid.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:40px; color:#6B665F;">No encontramos fragancias con esos filtros. Probá limpiar la búsqueda.</p>`;
    return;
  }

  productsGrid.innerHTML = filtered
    .map((p) => {
      const baseSize = p.sizes[0];
      const hasMultiple = p.sizes.length > 1;
      return `
        <article class="product-card">
          <div class="product-visual" onclick="openProductModal('${p.id}')">
            <span class="product-tag">${p.tag}</span>
            <span class="stock-badge ${p.inStock ? "" : "out"}">
              ${p.inStock ? "En stock" : "Agotado"}
            </span>
            ${renderProductVisual(p, false)}
          </div>
          <div class="product-info">
            <span class="product-house">${p.house}</span>
            <h3 class="product-name" onclick="openProductModal('${p.id}')">${p.name}</h3>
            <p class="product-notes">${p.notes.top} · ${p.notes.base}</p>
            <div class="product-price-row">
              <span class="price-label">${hasMultiple ? "Desde" : "Frasco"} ${baseSize.ml}</span>
              <span class="product-price">${formatARS(baseSize.price)}</span>
            </div>
            <div class="card-actions">
              <button class="btn btn-secondary btn-sm" onclick="openProductModal('${p.id}')">Ver Notas</button>
              <button class="btn btn-primary btn-sm" ${!p.inStock ? "disabled style='opacity:0.5;cursor:not-allowed'" : ""} onclick="addToCart('${p.id}', 0)">
                ${p.inStock ? "+ Agregar" : "Sin stock"}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

let selectedSizeIndex = 0;

function openProductModal(productId) {
  const p = PERFUMES_DATA.find((item) => item.id === productId);
  if (!p) return;
  selectedSizeIndex = 0;

  const renderModalContent = () => {
    const activeSize = p.sizes[selectedSizeIndex];
    modalBody.innerHTML = `
      <div class="modal-grid">
        <div class="modal-bottle-box">
          ${renderProductVisual(p, true)}
        </div>
        <div>
          <span class="product-house">${p.house} · ${p.category}</span>
          <h2 style="font-family:var(--font-serif); font-size:2rem; margin:4px 0 10px;">${p.name}</h2>
          <p style="font-size:0.9rem; color:var(--text-muted);">${p.description}</p>

          <div class="pyramid-box">
            <div class="pyramid-row"><strong>Salida:</strong> ${p.notes.top}</div>
            <div class="pyramid-row"><strong>Corazón:</strong> ${p.notes.heart}</div>
            <div class="pyramid-row"><strong>Fondo:</strong> ${p.notes.base}</div>
          </div>

          <label style="font-size:0.8rem; font-weight:600; display:block;">Elegí tu presentación:</label>
          <div class="size-selector">
            ${p.sizes
              .map(
                (s, idx) => `
              <button type="button" class="size-option ${idx === selectedSizeIndex ? "active" : ""}" onclick="selectModalSize('${p.id}', ${idx})">
                <strong>${s.ml}</strong>
                <span>${formatARS(s.price)}</span>
              </button>
            `
              )
              .join("")}
          </div>

          <button class="btn btn-primary btn-block" ${!p.inStock ? "disabled style='opacity:0.5;cursor:not-allowed'" : ""} onclick="addToCart('${p.id}', ${selectedSizeIndex}); closeProductModal();">
            ${p.inStock ? `Agregar al carrito — ${formatARS(activeSize.price)}` : "Producto agotado"}
          </button>
        </div>
      </div>
    `;
  };

  renderModalContent();
  productModal.classList.add("open");
}

window.selectModalSize = (productId, idx) => {
  selectedSizeIndex = idx;
  const p = PERFUMES_DATA.find((item) => item.id === productId);
  if (!p) return;
  const activeSize = p.sizes[selectedSizeIndex];

  document.querySelectorAll(".size-option").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
  const addBtn = modalBody.querySelector(".btn-primary");
  if (p.inStock) {
    addBtn.textContent = `Agregar al carrito — ${formatARS(activeSize.price)}`;
  }
};

function closeProductModal() {
  productModal.classList.remove("open");
}

function saveCart() {
  localStorage.setItem("arven_cart", JSON.stringify(state.cart));
  updateCartUI();
}

window.addToCart = (productId, sizeIdx = 0) => {
  const p = PERFUMES_DATA.find((item) => item.id === productId);
  if (!p || !p.inStock) return;
  const sizeObj = p.sizes[sizeIdx] || p.sizes[0];
  const cartKey = `${p.id}_${sizeObj.ml}`;

  const existing = state.cart.find((item) => item.key === cartKey);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      key: cartKey,
      name: p.name,
      house: p.house,
      ml: sizeObj.ml,
      price: sizeObj.price,
      qty: 1
    });
  }
  saveCart();
  openCart();
};

window.changeQty = (key, delta) => {
  const idx = state.cart.findIndex((i) => i.key === key);
  if (idx === -1) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }
  saveCart();
};

function updateCartUI() {
  const totalItems = state.cart.reduce((acc, i) => acc + i.qty, 0);
  const subtotal = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);

  cartCountEl.textContent = totalItems;
  cartSubtotalEl.textContent = formatARS(subtotal);

  const pct = Math.min(100, (subtotal / FREE_SHIPPING_GOAL) * 100);
  shippingBarEl.style.width = `${pct}%`;
  if (subtotal >= FREE_SHIPPING_GOAL) {
    shippingTextEl.innerHTML = `¡Genial! Tenés <strong>ENVÍO GRATIS</strong> incluido`;
  } else {
    shippingTextEl.innerHTML = `Te faltan <strong>${formatARS(FREE_SHIPPING_GOAL - subtotal)}</strong> para envío gratis`;
  }

  if (state.cart.length === 0) {
    cartItemsEl.innerHTML = `<p style="text-align:center; color:#6B665F; margin-top:40px;">Tu carrito está vacío.<br>Explorá el catálogo para agregar fragancias.</p>`;
    return;
  }

  cartItemsEl.innerHTML = state.cart
    .map(
      (item) => `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <small>${item.house} · ${item.ml}</small>
          <strong>${formatARS(item.price * item.qty)}</strong>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty('${item.key}', -1)">−</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${item.key}', 1)">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

function openCart() {
  cartDrawer.classList.add("open");
  cartBackdrop.classList.add("open");
}

function closeCart() {
  cartDrawer.classList.remove("open");
  cartBackdrop.classList.remove("open");
}

document.querySelectorAll("#categoryFilters .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#categoryFilters .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.category = btn.dataset.category;
    renderProducts();
  });
});

document.querySelectorAll("#familyFilters .chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#familyFilters .chip").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.family = btn.dataset.family;
    renderProducts();
  });
});

searchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderProducts();
});

sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderProducts();
});

document.getElementById("closeModalBtn").addEventListener("click", closeProductModal);
productModal.addEventListener("click", (e) => {
  if (e.target === productModal) closeProductModal();
});

document.getElementById("openCartBtn").addEventListener("click", openCart);
document.getElementById("closeCartBtn").addEventListener("click", closeCart);
cartBackdrop.addEventListener("click", closeCart);

document.getElementById("checkoutWhatsappBtn").addEventListener("click", () => {
  if (state.cart.length === 0) return;
  const subtotal = state.cart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const lines = state.cart.map((i) => `• ${i.qty}x ${i.name} (${i.ml}) - ${formatARS(i.price * i.qty)}`);
  const msg = `Hola *Arven Perfumería*! Quiero realizar el siguiente pedido:\n\n${lines.join("\n")}\n\n*Total:* ${formatARS(subtotal)}\n\n¿Me confirman disponibilidad y medios de pago?`;
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
});

document.getElementById("advisorWhatsappBtn").addEventListener("click", () => {
  const msg = "Hola *Arven Perfumería*! Me gustaría recibir asesoramiento personalizado para elegir un perfume.";
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
});

const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contactName").value.trim();
    const reason = document.getElementById("contactReason").value;
    const message = document.getElementById("contactMessage").value.trim();

    const text = `Hola *Arven Perfumería*! Soy *${name}*.\n*Motivo:* ${reason}\n*Consulta:* ${message}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank");
    contactForm.reset();
  });
}

// Acceso secreto al panel Admin (3 toques rápidos en el copyright del footer)
const secretTrigger = document.getElementById("secretAdminTrigger");
if (secretTrigger) {
  let tapCount = 0;
  let tapTimer = null;

  secretTrigger.addEventListener("click", () => {
    tapCount++;
    clearTimeout(tapTimer);
    if (tapCount === 3) {
      tapCount = 0;
      window.location.href = "admin.html";
    } else {
      tapTimer = setTimeout(() => {
        tapCount = 0;
      }, 800);
    }
  });
}

// Inicializar
loadCatalogFromSupabase();
updateCartUI();
