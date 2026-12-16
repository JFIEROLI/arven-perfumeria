let PERFUMES_DATA = [];
let ACTIVE_WHATSAPP = typeof WHATSAPP_NUMBER !== "undefined" ? WHATSAPP_NUMBER : "5493516848721";
let FREE_SHIPPING_GOAL = 120000;
let FILTER_CATEGORIES = ["Masculino", "Femenino", "Unisex", "Árabe"];
let FILTER_FAMILIES = ["Amaderado", "Cítrico", "Dulce", "Floral"];
let isEditMode = false;
let sbClient = null;

if (typeof window.supabase !== "undefined" && typeof SUPABASE_URL !== "undefined" && SUPABASE_URL && SUPABASE_KEY) {
  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

let state = {
  category: "todos",
  family: "todas",
  search: "",
  sort: "featured",
  cart: JSON.parse(localStorage.getItem("arven_cart")) || []
};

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

function parseFilterList(str, fallback) {
  if (!str || !str.trim()) return fallback;
  const list = str.split(",").map((s) => s.trim()).filter(Boolean);
  return list.length > 0 ? list : fallback;
}

// Guardar filtros directamente en Supabase cuando se editan desde los chips
async function persistFiltersToSupabase() {
  if (!sbClient) return;
  try {
    await sbClient.from("site_settings").upsert({
      id: 1,
      filter_categories: FILTER_CATEGORIES.join(", "),
      filter_families: FILTER_FAMILIES.join(", ")
    });
  } catch (err) {
    console.error("Error guardando filtros:", err);
  }
}

// Renderizar dinámicamente los botones de filtro (con "+" y "Editar" al lado en modo edición)
function renderDynamicFilters() {
  const catContainer = document.getElementById("categoryFilters");
  const famContainer = document.getElementById("familyFilters");

  if (!FILTER_CATEGORIES.includes(state.category)) state.category = "todos";
  if (!FILTER_FAMILIES.includes(state.family)) state.family = "todas";

  if (catContainer) {
    const adminCatBtns = isEditMode
      ? `
        <button type="button" class="chip chip-admin-add" onclick="quickAddFilter('category')" title="Agregar categoría">+ Sumar</button>
        <button type="button" class="chip chip-admin-edit" onclick="openFilterManager('category')" title="Editar o borrar categorías">✏️ Editar</button>
      `
      : "";

    catContainer.innerHTML = [
      `<button class="chip ${state.category === "todos" ? "active" : ""}" data-category="todos">Todos</button>`,
      ...FILTER_CATEGORIES.map(
        (cat) => `<button class="chip ${state.category === cat ? "active" : ""}" data-category="${cat}">${cat}</button>`
      ),
      adminCatBtns
    ].join("");

    catContainer.querySelectorAll(".chip[data-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.category;
        renderDynamicFilters();
        renderProducts();
      });
    });
  }

  if (famContainer) {
    const adminFamBtns = isEditMode
      ? `
        <button type="button" class="chip chip-secondary chip-admin-add" onclick="quickAddFilter('family')" title="Agregar nota olfativa">+ Sumar</button>
        <button type="button" class="chip chip-secondary chip-admin-edit" onclick="openFilterManager('family')" title="Editar o borrar notas">✏️ Editar</button>
      `
      : "";

    famContainer.innerHTML = [
      `<button class="chip chip-secondary ${state.family === "todas" ? "active" : ""}" data-family="todas">Todas las notas</button>`,
      ...FILTER_FAMILIES.map(
        (fam) => `<button class="chip chip-secondary ${state.family === fam ? "active" : ""}" data-family="${fam}">${fam}</button>`
      ),
      adminFamBtns
    ].join("");

    famContainer.querySelectorAll(".chip[data-family]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.family = btn.dataset.family;
        renderDynamicFilters();
        renderProducts();
      });
    });
  }

  // Sincronizar también los desplegables del modal de perfumes
  const lpCatSelect = document.getElementById("lpCategory");
  const lpFamSelect = document.getElementById("lpFamily");
  if (lpCatSelect) {
    const prevCat = lpCatSelect.value;
    lpCatSelect.innerHTML = FILTER_CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("");
    if (FILTER_CATEGORIES.includes(prevCat)) lpCatSelect.value = prevCat;
  }
  if (lpFamSelect) {
    const prevFam = lpFamSelect.value;
    lpFamSelect.innerHTML = FILTER_FAMILIES.map((f) => `<option value="${f}">${f}</option>`).join("");
    if (FILTER_FAMILIES.includes(prevFam)) lpFamSelect.value = prevFam;
  }
}

// Botón "+ Sumar" rápido directo al lado de los filtros
window.quickAddFilter = async (type) => {
  const label = type === "category" ? "categoría (ej. Nicho, Diseñador)" : "nota olfativa (ej. Especiado, Gourmand)";
  const newVal = prompt(`Escribí el nombre de la nueva ${label}:`);
  if (!newVal || !newVal.trim()) return;
  const clean = newVal.trim();

  if (type === "category") {
    if (!FILTER_CATEGORIES.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      FILTER_CATEGORIES.push(clean);
    }
  } else {
    if (!FILTER_FAMILIES.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      FILTER_FAMILIES.push(clean);
    }
  }

  renderDynamicFilters();
  await persistFiltersToSupabase();
};

// Modal limpio para renombrar, borrar o sumar filtros ("✏️ Editar")
let currentEditingFilterType = "category";
const liveFilterModal = document.getElementById("liveFilterModal");

window.openFilterManager = (type) => {
  currentEditingFilterType = type;
  document.getElementById("liveFilterModalTitle").textContent =
    type === "category" ? "Editar Categorías" : "Editar Notas Olfativas";
  document.getElementById("newFilterItemInput").value = "";
  renderFilterManagerList();
  liveFilterModal.classList.add("open");
};

function renderFilterManagerList() {
  const listEl = document.getElementById("liveFilterItemsList");
  const arr = currentEditingFilterType === "category" ? FILTER_CATEGORIES : FILTER_FAMILIES;

  listEl.innerHTML = arr
    .map(
      (item, idx) => `
      <div class="filter-edit-row">
        <input type="text" value="${item}" onchange="renameFilterItem(${idx}, this.value)" />
        <button type="button" class="card-admin-btn del" style="flex:0 0 auto; padding:8px 10px;" onclick="deleteFilterItem(${idx})">🗑️</button>
      </div>
    `
    )
    .join("");
}

window.renameFilterItem = async (idx, newVal) => {
  const clean = newVal.trim();
  if (!clean) return renderFilterManagerList();
  const arr = currentEditingFilterType === "category" ? FILTER_CATEGORIES : FILTER_FAMILIES;
  arr[idx] = clean;
  renderDynamicFilters();
  await persistFiltersToSupabase();
};

window.deleteFilterItem = async (idx) => {
  const arr = currentEditingFilterType === "category" ? FILTER_CATEGORIES : FILTER_FAMILIES;
  if (arr.length <= 1) {
    alert("Debe quedar al menos un filtro activo.");
    return;
  }
  arr.splice(idx, 1);
  renderFilterManagerList();
  renderDynamicFilters();
  renderProducts();
  await persistFiltersToSupabase();
};

document.getElementById("addFilterItemBtn").addEventListener("click", async () => {
  const input = document.getElementById("newFilterItemInput");
  const clean = input.value.trim();
  if (!clean) return;
  const arr = currentEditingFilterType === "category" ? FILTER_CATEGORIES : FILTER_FAMILIES;
  if (!arr.some((x) => x.toLowerCase() === clean.toLowerCase())) {
    arr.push(clean);
  }
  input.value = "";
  renderFilterManagerList();
  renderDynamicFilters();
  await persistFiltersToSupabase();
});

document.getElementById("closeLiveFilterBtn").addEventListener("click", () => {
  liveFilterModal.classList.remove("open");
});

function applyColorsToPage(bg, dark, gold) {
  const root = document.documentElement;
  if (bg) {
    root.style.setProperty("--bg-primary", bg);
    root.style.setProperty("--bg", bg);
    document.body.style.backgroundColor = bg;
  }
  if (dark) {
    root.style.setProperty("--text-primary", dark);
    root.style.setProperty("--accent-dark", dark);
    root.style.setProperty("--dark", dark);
  }
  if (gold) {
    root.style.setProperty("--accent-gold", gold);
    root.style.setProperty("--gold", gold);
  }
}

// Cargar configuración visual, filtros y textos desde Supabase
async function loadSiteSettings() {
  if (!sbClient) return;
  try {
    const { data, error } = await sbClient.from("site_settings").select("*").eq("id", 1).single();
    if (error || !data) return;

    applyColorsToPage(data.color_bg, data.color_dark, data.color_gold);

    const eyebrowEl = document.getElementById("editableHeroEyebrow");
    const titleEl = document.getElementById("editableHeroTitle");
    const subtitleEl = document.getElementById("editableHeroSubtitle");
    const topBarEl = document.getElementById("editableTopBar");

    if (eyebrowEl && data.hero_eyebrow) eyebrowEl.textContent = data.hero_eyebrow;
    if (titleEl && data.hero_title) titleEl.textContent = data.hero_title;
    if (subtitleEl && data.hero_subtitle) subtitleEl.textContent = data.hero_subtitle;
    if (topBarEl && data.top_bar) topBarEl.textContent = data.top_bar;

    if (data.filter_categories) {
      FILTER_CATEGORIES = parseFilterList(data.filter_categories, FILTER_CATEGORIES);
    }
    if (data.filter_families) {
      FILTER_FAMILIES = parseFilterList(data.filter_families, FILTER_FAMILIES);
    }
    renderDynamicFilters();

    if (data.free_shipping_goal) {
      FREE_SHIPPING_GOAL = Number(data.free_shipping_goal);
      updateCartUI();
    }

    if (data.whatsapp_number) {
      ACTIVE_WHATSAPP = data.whatsapp_number;
      document.querySelectorAll('a[href*="wa.me"]').forEach((a) => {
        a.href = `https://wa.me/${ACTIVE_WHATSAPP}`;
      });
    }

    if (data.instagram_handle) {
      document.querySelectorAll('a[href*="instagram.com"]').forEach((a) => {
        a.href = `https://www.instagram.com/${data.instagram_handle}/`;
        if (a.textContent.includes("@")) a.textContent = `@${data.instagram_handle}`;
      });
    }

    document.getElementById("liveColorBg").value = data.color_bg || "#FAF8F5";
    document.getElementById("liveColorDark").value = data.color_dark || "#141414";
    document.getElementById("liveColorGold").value = data.color_gold || "#C6A87C";
    document.getElementById("liveShippingInput").value = data.free_shipping_goal || 120000;
    document.getElementById("liveWhatsappInput").value = data.whatsapp_number || "5493516848721";
    document.getElementById("liveInstagramInput").value = data.instagram_handle || "arven_pf";
  } catch (err) {
    console.warn("Usando configuración visual por defecto:", err);
  }
}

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
    if (sbClient) {
      const { data, error } = await sbClient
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

  PERFUMES_DATA = typeof FALLBACK_PERFUMES !== "undefined" ? FALLBACK_PERFUMES : [];
  renderProducts();
}

function renderProducts() {
  let filtered = PERFUMES_DATA.filter((p) => {
    const matchCat = state.category === "todos" || p.category.toLowerCase() === state.category.toLowerCase();
    const matchFam = state.family === "todas" || p.family.toLowerCase() === state.family.toLowerCase();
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
    productsGrid.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:40px; color:#6B665F;">No encontramos fragancias con esos filtros.</p>`;
    return;
  }

  productsGrid.innerHTML = filtered
    .map((p) => {
      const baseSize = p.sizes[0];
      const hasMultiple = p.sizes.length > 1;
      const isFallback = String(p.id).includes("-") && p.id.length < 30;

      const adminControls = isEditMode
        ? `
          <div class="card-admin-bar">
            <button type="button" class="card-admin-btn" onclick="openLivePerfumeModal('${p.id}')">✏️ Editar</button>
            ${!isFallback ? `
              <button type="button" class="card-admin-btn" onclick="liveToggleStock('${p.id}', ${p.inStock})">
                ${p.inStock ? "Agotar" : "Activar"}
              </button>
              <button type="button" class="card-admin-btn del" onclick="liveDeletePerfume('${p.id}', '${p.name.replace(/'/g, "")}')">🗑️</button>
            ` : `<span style="font-size:0.7rem;color:#6B665F;">Ejemplo</span>`}
          </div>
        `
        : "";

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
            ${adminControls}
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
  window.open(`https://wa.me/${ACTIVE_WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank");
});

document.getElementById("advisorWhatsappBtn").addEventListener("click", () => {
  const msg = "Hola *Arven Perfumería*! Me gustaría recibir asesoramiento personalizado para elegir un perfume.";
  window.open(`https://wa.me/${ACTIVE_WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank");
});

const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("contactName").value.trim();
    const reason = document.getElementById("contactReason").value;
    const message = document.getElementById("contactMessage").value.trim();

    const text = `Hola *Arven Perfumería*! Soy *${name}*.\n*Motivo:* ${reason}\n*Consulta:* ${message}`;
    window.open(`https://wa.me/${ACTIVE_WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank");
    contactForm.reset();
  });
}

// =========================================================
// MODO EDICIÓN VISUAL EN VIVO (INLINE EDITOR)
// =========================================================
const liveLoginModal = document.getElementById("liveLoginModal");
const liveEditorBar = document.getElementById("liveEditorBar");
const liveDesignDrawer = document.getElementById("liveDesignDrawer");
const livePerfumeModal = document.getElementById("livePerfumeModal");

const editableIds = [
  "editableTopBar",
  "editableHeroEyebrow",
  "editableHeroTitle",
  "editableHeroSubtitle"
];

function enableLiveEditUI() {
  isEditMode = true;
  liveEditorBar.classList.remove("hidden");
  editableIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.contentEditable = "true";
      el.classList.add("live-editable-active");
    }
  });
  renderDynamicFilters();
  renderProducts();
}

function disableLiveEditUI() {
  isEditMode = false;
  liveEditorBar.classList.add("hidden");
  liveDesignDrawer.classList.add("hidden");
  editableIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.contentEditable = "false";
      el.classList.remove("live-editable-active");
    }
  });
  renderDynamicFilters();
  renderProducts();
}

// 3 toques rápidos en el copyright del footer abre el login en vivo
const secretTrigger = document.getElementById("secretAdminTrigger");
if (secretTrigger) {
  let tapCount = 0;
  let tapTimer = null;

  secretTrigger.addEventListener("click", async () => {
    tapCount++;
    clearTimeout(tapTimer);
    if (tapCount === 3) {
      tapCount = 0;
      if (isEditMode) return;
      if (sbClient) {
        const { data: { session } } = await sbClient.auth.getSession();
        if (session) {
          enableLiveEditUI();
          return;
        }
      }
      liveLoginModal.classList.add("open");
    } else {
      tapTimer = setTimeout(() => { tapCount = 0; }, 800);
    }
  });
}

document.getElementById("closeLiveLoginBtn").addEventListener("click", () => {
  liveLoginModal.classList.remove("open");
});

document.getElementById("liveLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("liveLoginError");
  errEl.style.display = "none";

  const email = document.getElementById("liveLoginEmail").value.trim();
  const password = document.getElementById("liveLoginPass").value;

  const { error } = await sbClient.auth.signInWithPassword({ email, password });
  if (error) {
    errEl.textContent = "Email o contraseña incorrectos.";
    errEl.style.display = "block";
  } else {
    liveLoginModal.classList.remove("open");
    enableLiveEditUI();
  }
});

// Salir del modo edición
document.getElementById("liveLogoutBtn").addEventListener("click", async () => {
  if (sbClient) await sbClient.auth.signOut();
  disableLiveEditUI();
});

// Abrir/cerrar panel flotante de colores y ajustes
document.getElementById("liveToggleDesignBtn").addEventListener("click", () => {
  liveDesignDrawer.classList.toggle("hidden");
});
document.getElementById("closeDesignDrawerBtn").addEventListener("click", () => {
  liveDesignDrawer.classList.add("hidden");
});

// Vista previa instantánea al cambiar colores
["liveColorBg", "liveColorDark", "liveColorGold"].forEach((id) => {
  document.getElementById(id).addEventListener("input", () => {
    applyColorsToPage(
      document.getElementById("liveColorBg").value,
      document.getElementById("liveColorDark").value,
      document.getElementById("liveColorGold").value
    );
  });
});

document.getElementById("liveResetColorsBtn").addEventListener("click", () => {
  document.getElementById("liveColorBg").value = "#FAF8F5";
  document.getElementById("liveColorDark").value = "#141414";
  document.getElementById("liveColorGold").value = "#C6A87C";
  applyColorsToPage("#FAF8F5", "#141414", "#C6A87C");
});

// Guardar todos los cambios visuales y textos en Supabase
document.getElementById("liveSaveAllBtn").addEventListener("click", async () => {
  const btn = document.getElementById("liveSaveAllBtn");
  btn.textContent = "Guardando...";
  btn.disabled = true;

  try {
    const payload = {
      id: 1,
      top_bar: document.getElementById("editableTopBar").textContent.trim(),
      hero_eyebrow: document.getElementById("editableHeroEyebrow").textContent.trim(),
      hero_title: document.getElementById("editableHeroTitle").textContent.trim(),
      hero_subtitle: document.getElementById("editableHeroSubtitle").textContent.trim(),
      color_bg: document.getElementById("liveColorBg").value,
      color_dark: document.getElementById("liveColorDark").value,
      color_gold: document.getElementById("liveColorGold").value,
      filter_categories: FILTER_CATEGORIES.join(", "),
      filter_families: FILTER_FAMILIES.join(", "),
      free_shipping_goal: Number(document.getElementById("liveShippingInput").value) || 120000,
      whatsapp_number: document.getElementById("liveWhatsappInput").value.trim() || "5493516848721",
      instagram_handle: document.getElementById("liveInstagramInput").value.trim().replace("@", "") || "arven_pf"
    };

    const { error } = await sbClient.from("site_settings").upsert(payload);
    if (error) throw error;

    await loadSiteSettings();
    btn.textContent = "✓ Guardado en Vivo";
    setTimeout(() => { btn.textContent = "Guardar Cambios"; }, 2500);
  } catch (err) {
    alert("Error al guardar: " + err.message);
    btn.textContent = "Guardar Cambios";
  } finally {
    btn.disabled = false;
  }
});

// Gestión de perfumes en vivo (Agregar / Editar / Stock / Eliminar)
const lpSizesContainer = document.getElementById("lpSizesContainer");

function addLpSizeRow(ml = "100 ml", price = "") {
  const row = document.createElement("div");
  row.className = "lp-size-row";
  row.innerHTML = `
    <input type="text" class="lp-ml" placeholder="Ej. 100 ml" value="${ml}" required />
    <input type="number" class="lp-price" placeholder="Precio ARS" value="${price}" required />
    <button type="button" class="card-admin-btn del remove-lp-size">✕</button>
  `;
  row.querySelector(".remove-lp-size").addEventListener("click", () => {
    if (lpSizesContainer.children.length > 1) row.remove();
  });
  lpSizesContainer.appendChild(row);
}

document.getElementById("lpAddSizeBtn").addEventListener("click", () => addLpSizeRow("", ""));

window.openLivePerfumeModal = (editId = null) => {
  const form = document.getElementById("livePerfumeForm");
  form.reset();
  renderDynamicFilters();
  lpSizesContainer.innerHTML = "";

  if (editId) {
    const p = PERFUMES_DATA.find((item) => item.id === editId);
    if (!p) return;
    document.getElementById("livePerfumeModalTitle").textContent = `Editando: ${p.name}`;
    document.getElementById("lpEditId").value = p.id;
    document.getElementById("lpExistingImg").value = p.imageUrl || "";
    document.getElementById("lpName").value = p.name;
    document.getElementById("lpHouse").value = p.house;

    const catSel = document.getElementById("lpCategory");
    if (!Array.from(catSel.options).some((o) => o.value === p.category)) {
      catSel.add(new Option(p.category, p.category));
    }
    catSel.value = p.category;

    const famSel = document.getElementById("lpFamily");
    if (!Array.from(famSel.options).some((o) => o.value === p.family)) {
      famSel.add(new Option(p.family, p.family));
    }
    famSel.value = p.family;

    document.getElementById("lpTag").value = p.tag;
    document.getElementById("lpStock").value = String(p.inStock);
    document.getElementById("lpNotesTop").value = p.notes.top;
    document.getElementById("lpNotesHeart").value = p.notes.heart;
    document.getElementById("lpNotesBase").value = p.notes.base;
    document.getElementById("lpDesc").value = p.description;
    p.sizes.forEach((s) => addLpSizeRow(s.ml, s.price));
  } else {
    document.getElementById("livePerfumeModalTitle").textContent = "Agregar Nuevo Perfume";
    document.getElementById("lpEditId").value = "";
    document.getElementById("lpExistingImg").value = "";
    addLpSizeRow("100 ml", "");
  }

  livePerfumeModal.classList.add("open");
};

document.getElementById("liveAddPerfumeBtn").addEventListener("click", () => openLivePerfumeModal(null));
document.getElementById("closeLivePerfumeBtn").addEventListener("click", () => livePerfumeModal.classList.remove("open"));

document.getElementById("livePerfumeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("lpSaveBtn");
  btn.disabled = true;
  btn.textContent = "Subiendo y guardando...";

  try {
    let imageUrl = document.getElementById("lpExistingImg").value || null;
    const file = document.getElementById("lpImage").files[0];

    if (file) {
      const ext = file.name.split(".").pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const { error: upErr } = await sbClient.storage.from("perfumes-img").upload(fileName, file);
      if (upErr) throw upErr;
      const { data: pubData } = sbClient.storage.from("perfumes-img").getPublicUrl(fileName);
      imageUrl = pubData.publicUrl;
    }

    const sizes = Array.from(lpSizesContainer.querySelectorAll(".lp-size-row")).map((row) => ({
      ml: row.querySelector(".lp-ml").value.trim(),
      price: Number(row.querySelector(".lp-price").value)
    }));

    const payload = {
      name: document.getElementById("lpName").value.trim(),
      house: document.getElementById("lpHouse").value.trim(),
      category: document.getElementById("lpCategory").value,
      family: document.getElementById("lpFamily").value,
      tag: document.getElementById("lpTag").value.trim() || "Original · Sellado",
      in_stock: document.getElementById("lpStock").value === "true",
      image_url: imageUrl,
      notes_top: document.getElementById("lpNotesTop").value.trim(),
      notes_heart: document.getElementById("lpNotesHeart").value.trim(),
      notes_base: document.getElementById("lpNotesBase").value.trim(),
      description: document.getElementById("lpDesc").value.trim(),
      sizes
    };

    const editId = document.getElementById("lpEditId").value;
    if (editId && editId.length > 30) {
      const { error } = await sbClient.from("perfumes").update(payload).eq("id", editId);
      if (error) throw error;
    } else {
      const { error } = await sbClient.from("perfumes").insert([payload]);
      if (error) throw error;
    }

    livePerfumeModal.classList.remove("open");
    await loadCatalogFromSupabase();
  } catch (err) {
    alert("Error al guardar perfume: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Guardar en la Tienda";
  }
});

window.liveToggleStock = async (id, currentStock) => {
  await sbClient.from("perfumes").update({ in_stock: !currentStock }).eq("id", id);
  await loadCatalogFromSupabase();
};

window.liveDeletePerfume = async (id, name) => {
  if (!confirm(`¿Eliminar "${name}" de la tienda?`)) return;
  await sbClient.from("perfumes").delete().eq("id", id);
  await loadCatalogFromSupabase();
};

// Inicializar todo
renderDynamicFilters();
loadSiteSettings();
loadCatalogFromSupabase();
updateCartUI();