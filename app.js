// Estado de la aplicación
let state = {
  category: "todos",
  family: "todas",
  search: "",
  sort: "featured",
  cart: JSON.parse(localStorage.getItem("arven_cart")) || []
};

// Formateador de moneda ARS
const formatARS = (amount) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  }).format(amount);

// SVG dinámico del frasco según el color de cada perfume
function getBottleSVG(color, brandName) {
  return `
    <svg width="110" height="150" viewBox="0 0 110 150" fill="none">
      <rect x="43" y="10" width="24" height="18" rx="3" fill="#1C1C1C"/>
      <rect x="47" y="28" width="16" height="8" fill="#C6A87C"/>
      <rect x="24" y="36" width="62" height="102" rx="10" fill="${color}" fill-opacity="0.92"/>
      <rect x="24" y="36" width="14" height="102" rx="6" fill="#FFFFFF" fill-opacity="0.14"/>
      <rect x="34" y="60" width="42" height="52" rx="3" fill="#FAF8F5"/>
      <text x="55" y="79" text-anchor="middle" font-family="serif" font-size="8" font-weight="bold" fill="#141414" letter-spacing="1.5">ARVEN</text>
      <text x="55" y="92" text-anchor="middle" font-family="sans-serif" font-size="5.5" fill="#6B665F">${brandName.toUpperCase().slice(0, 12)}</text>
      <line x1="42" y1="100" x2="68" y2="100" stroke="#C6A87C" stroke-width="1"/>
    </svg>
  `;
}

// Renderizado del catálogo filtrado
function renderProducts() {
  const grid = document.getElementById("productsGrid");

  let filtered = PERFUMES_DATA.filter((item) => {
    const matchCategory = state.category === "todos" || item.category === state.category;
    const matchFamily = state.family === "todas" || item.family === state.family;
    const q = state.search.toLowerCase();
    const matchSearch =
      item.name.toLowerCase().includes(q) ||
      item.house.toLowerCase().includes(q) ||
      item.notes.top.toLowerCase().includes(q) ||
      item.notes.heart.toLowerCase().includes(q) ||
      item.notes.base.toLowerCase().includes(q);

    return matchCategory && matchFamily && matchSearch;
  });

  if (state.sort === "price-asc") {
    filtered.sort((a, b) => a.prices["100ml"] - b.prices["100ml"]);
  } else if (state.sort === "price-desc") {
    filtered.sort((a, b) => b.prices["100ml"] - a.prices["100ml"]);
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column: 1/-1; text-align:center; color: var(--text-muted); padding: 40px 0;">No encontramos fragancias con esos filtros. Probá con otra búsqueda.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((perfume) => {
      const inStock = perfume.stock > 0;
      return `
      <article class="product-card">
        <div class="product-visual" onclick="openProductModal('${perfume.id}')">
          <span class="product-tag">${perfume.category}</span>
          <span class="stock-badge ${inStock ? "" : "out"}">
            ${inStock ? `Stock: ${perfume.stock}` : "Agotado"}
          </span>
          ${getBottleSVG(perfume.bottleColor, perfume.house)}
        </div>
        <div class="product-info">
          <span class="product-house">${perfume.house}</span>
          <h3 class="product-name" onclick="openProductModal('${perfume.id}')">${perfume.name}</h3>
          <p class="product-notes">${perfume.notes.top}</p>
          <div class="product-price-row">
            <span class="price-label">Decant desde ${formatARS(perfume.prices["Decant 5ml"])}</span>
            <span class="product-price">${formatARS(perfume.prices["100ml"])}</span>
          </div>
          <div class="card-actions">
            <button class="btn btn-secondary btn-sm" onclick="openProductModal('${perfume.id}')">
              Ver notas
            </button>
            <button class="btn btn-primary btn-sm" ${!inStock ? "disabled style='opacity:0.5;cursor:not-allowed'" : ""} onclick="addToCart('${perfume.id}', '100ml')">
              ${inStock ? "Agregar 100ml" : "Sin stock"}
            </button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");
}

// Modal de detalle y selector de tamaño
let selectedModalSize = "100ml";

function openProductModal(id) {
  const perfume = PERFUMES_DATA.find((p) => p.id === id);
  if (!perfume) return;

  selectedModalSize = "100ml";
  const modal = document.getElementById("productModal");
  const body = document.getElementById("modalBody");
  const sizes = Object.keys(perfume.prices);

  const renderModalContent = () => {
    const currentPrice = perfume.prices[selectedModalSize];
    body.innerHTML = `
      <div class="modal-grid">
        <div class="modal-bottle-box">
          ${getBottleSVG(perfume.bottleColor, perfume.house)}
          <small style="margin-top:10px; color:var(--text-muted)">${perfume.concentration}</small>
        </div>
        <div>
          <span class="product-house">${perfume.house} · ${perfume.family}</span>
          <h2 style="font-family:var(--font-serif); font-size:2rem; margin:4px 0 8px;">${perfume.name}</h2>
          <p style="font-size:0.9rem; color:var(--text-muted);">${perfume.description}</p>

          <div class="pyramid-box">
            <div class="pyramid-row"><strong>Salida:</strong> ${perfume.notes.top}</div>
            <div class="pyramid-row"><strong>Corazón:</strong> ${perfume.notes.heart}</div>
            <div class="pyramid-row"><strong>Fondo:</strong> ${perfume.notes.base}</div>
          </div>

          <label style="font-size:0.8rem; font-weight:600;">Seleccioná presentación:</label>
          <div class="size-selector">
            ${sizes
              .map(
                (sz) => `
              <button class="size-option ${sz === selectedModalSize ? "active" : ""}" data-size="${sz}">
                <strong>${sz}</strong>
                <span>${formatARS(perfume.prices[sz])}</span>
              </button>
            `
              )
              .join("")}
          </div>

          <button class="btn btn-primary btn-block" id="modalAddBtn" ${perfume.stock === 0 ? "disabled" : ""}>
            ${perfume.stock > 0 ? `Agregar al carrito · ${formatARS(currentPrice)}` : "Sin stock disponible"}
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll(".size-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedModalSize = btn.dataset.size;
        renderModalContent();
      });
    });

    const addBtn = document.getElementById("modalAddBtn");
    if (addBtn && perfume.stock > 0) {
      addBtn.addEventListener("click", () => {
        addToCart(perfume.id, selectedModalSize);
        modal.classList.remove("open");
      });
    }
  };

  renderModalContent();
  modal.classList.add("open");
}

// Lógica del Carrito
function saveCart() {
  localStorage.setItem("arven_cart", JSON.stringify(state.cart));
  renderCart();
}

function addToCart(perfumeId, size) {
  const perfume = PERFUMES_DATA.find((p) => p.id === perfumeId);
  if (!perfume || perfume.stock === 0) return;

  const existingIndex = state.cart.findIndex(
    (item) => item.id === perfumeId && item.size === size
  );

  if (existingIndex > -1) {
    state.cart[existingIndex].qty += 1;
  } else {
    state.cart.push({
      id: perfume.id,
      name: perfume.name,
      house: perfume.house,
      size,
      price: perfume.prices[size],
      qty: 1
    });
  }

  saveCart();
  openCart();
}

function updateQty(index, delta) {
  state.cart[index].qty += delta;
  if (state.cart[index].qty <= 0) {
    state.cart.splice(index, 1);
  }
  saveCart();
}

function renderCart() {
  const container = document.getElementById("cartItems");
  const countBadge = document.getElementById("cartCount");
  const subtotalEl = document.getElementById("cartSubtotal");
  const shippingText = document.getElementById("shippingText");
  const shippingBar = document.getElementById("shippingBar");

  const totalItems = state.cart.reduce((acc, item) => acc + item.qty, 0);
  const subtotal = state.cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  countBadge.textContent = totalItems;
  subtotalEl.textContent = formatARS(subtotal);

  // Barra de envío gratis
  const remaining = STORE_CONFIG.freeShippingThreshold - subtotal;
  const pct = Math.min(100, (subtotal / STORE_CONFIG.freeShippingThreshold) * 100);
  shippingBar.style.width = `${pct}%`;

  if (remaining <= 0) {
    shippingText.innerHTML = `¡Tenés <strong>Envío Gratis</strong> en tu pedido!`;
  } else {
    shippingText.innerHTML = `Te faltan <strong>${formatARS(remaining)}</strong> para envío gratis`;
  }

  if (state.cart.length === 0) {
    container.innerHTML = `<p style="text-align:center; color:var(--text-muted); margin-top:40px;">Tu selección está vacía.</p>`;
    return;
  }

  container.innerHTML = state.cart
    .map(
      (item, idx) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <small>${item.house} · ${item.size}</small>
        <strong>${formatARS(item.price * item.qty)}</strong>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="updateQty(${idx}, -1)">-</button>
        <span>${item.qty}</span>
        <button class="qty-btn" onclick="updateQty(${idx}, 1)">+</button>
      </div>
    </div>
  `
    )
    .join("");
}

function openCart() {
  document.getElementById("cartDrawer").classList.add("open");
  document.getElementById("cartBackdrop").classList.add("open");
}

function closeCart() {
  document.getElementById("cartDrawer").classList.remove("open");
  document.getElementById("cartBackdrop").classList.remove("open");
}

// Envío de pedido por WhatsApp
function sendOrderToWhatsApp() {
  if (state.cart.length === 0) return;

  const lines = state.cart.map(
    (item) => `• ${item.qty}x ${item.name} (${item.house}) - ${item.size}: ${formatARS(item.price * item.qty)}`
  );
  const subtotal = state.cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  const message = `Hola *${STORE_CONFIG.name}*! Quisiera realizar el siguiente pedido:\n\n${lines.join(
    "\n"
  )}\n\n*Total estimado:* ${formatARS(subtotal)}\n¿Me confirman disponibilidad y medios de pago?`;

  const url = `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
}

// Eventos iniciales
document.addEventListener("DOMContentLoaded", () => {
  renderProducts();
  renderCart();

  // Filtros de categoría
  document.querySelectorAll("#categoryFilters .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#categoryFilters .chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.category = btn.dataset.category;
      renderProducts();
    });
  });

  // Filtros de familia olfativa
  document.querySelectorAll("#familyFilters .chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#familyFilters .chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.family = btn.dataset.family;
      renderProducts();
    });
  });

  // Buscador y ordenamiento
  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderProducts();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderProducts();
  });

  // Modal y Carrito
  document.getElementById("closeModalBtn").addEventListener("click", () => {
    document.getElementById("productModal").classList.remove("open");
  });

  document.getElementById("openCartBtn").addEventListener("click", openCart);
  document.getElementById("closeCartBtn").addEventListener("click", closeCart);
  document.getElementById("cartBackdrop").addEventListener("click", closeCart);
  document.getElementById("checkoutWhatsappBtn").addEventListener("click", sendOrderToWhatsApp);

  // Botón Asesor Olfativo
  document.getElementById("advisorWhatsappBtn").addEventListener("click", () => {
    const msg = `Hola *${STORE_CONFIG.name}*! Me gustaría recibir asesoramiento para elegir un perfume.`;
    window.open(`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank");
  });

  // Formulario de Contacto -> WhatsApp
  const contactForm = document.getElementById("contactForm");
  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("contactName").value.trim();
      const reason = document.getElementById("contactReason").value;
      const message = document.getElementById("contactMessage").value.trim();

      const text = `Hola *${STORE_CONFIG.name}*! Soy *${name}*.\n*Motivo:* ${reason}\n*Consulta:* ${message}`;
      window.open(`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`, "_blank");
      contactForm.reset();
    });
  }
});