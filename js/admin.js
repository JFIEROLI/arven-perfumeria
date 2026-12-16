const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const perfumeForm = document.getElementById("perfumeForm");
const sizesContainer = document.getElementById("sizesContainer");
const adminPerfumesList = document.getElementById("adminPerfumesList");
const formStatus = document.getElementById("formStatus");

let allPerfumes = [];

// Verificar sesión al cargar
async function checkSession() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    loadAdminPerfumes();
  } else {
    loginView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
  }
}

// Login
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("hidden");
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    loginError.textContent = "Email o contraseña incorrectos.";
    loginError.classList.remove("hidden");
  } else {
    checkSession();
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await sb.auth.signOut();
  checkSession();
});

// Manejo dinámico de presentaciones (ml y precio)
function addSizeRow(ml = "100 ml", price = "") {
  const row = document.createElement("div");
  row.className = "size-row";
  row.innerHTML = `
    <input type="text" class="size-ml" placeholder="Ej. 100 ml" value="${ml}" required />
    <input type="number" class="size-price" placeholder="Precio en ARS (ej. 85000)" value="${price}" required />
    <button type="button" class="btn btn-danger btn-sm remove-size">✕</button>
  `;
  row.querySelector(".remove-size").addEventListener("click", () => {
    if (sizesContainer.children.length > 1) row.remove();
  });
  sizesContainer.appendChild(row);
}

document.getElementById("addSizeBtn").addEventListener("click", () => addSizeRow("", ""));

// Vista previa de imagen seleccionada
const pImageInput = document.getElementById("pImage");
const imgPreviewContainer = document.getElementById("imgPreviewContainer");
const imgPreview = document.getElementById("imgPreview");

pImageInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    imgPreview.src = URL.createObjectURL(file);
    imgPreviewContainer.classList.remove("hidden");
  }
});

document.getElementById("removeImgBtn").addEventListener("click", () => {
  pImageInput.value = "";
  document.getElementById("existingImageUrl").value = "";
  imgPreviewContainer.classList.add("hidden");
});

function showStatus(msg, isError = false) {
  formStatus.textContent = msg;
  formStatus.style.background = isError ? "#FEE4E2" : "#E6F4EA";
  formStatus.style.color = isError ? "#B42318" : "#2E6F40";
  formStatus.classList.remove("hidden");
  setTimeout(() => formStatus.classList.add("hidden"), 4000);
}

// Subir foto al bucket de Supabase Storage
async function uploadImageIfSelected() {
  const file = pImageInput.files[0];
  if (!file) return document.getElementById("existingImageUrl").value || null;

  const ext = file.name.split(".").pop();
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

  const { error } = await sb.storage.from("perfumes-img").upload(fileName, file);
  if (error) throw new Error("No se pudo subir la imagen: " + error.message);

  const { data } = sb.storage.from("perfumes-img").getPublicUrl(fileName);
  return data.publicUrl;
}

// Guardar o actualizar perfume
perfumeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById("savePerfumeBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Guardando...";

  try {
    const sizes = Array.from(sizesContainer.querySelectorAll(".size-row")).map((row) => ({
      ml: row.querySelector(".size-ml").value.trim(),
      price: Number(row.querySelector(".size-price").value)
    }));

    const imageUrl = await uploadImageIfSelected();
    const editId = document.getElementById("editId").value;

    const payload = {
      name: document.getElementById("pName").value.trim(),
      house: document.getElementById("pHouse").value.trim(),
      category: document.getElementById("pCategory").value,
      family: document.getElementById("pFamily").value,
      tag: document.getElementById("pTag").value.trim() || "Original · Sellado",
      in_stock: document.getElementById("pStock").value === "true",
      image_url: imageUrl,
      notes_top: document.getElementById("pNotesTop").value.trim(),
      notes_heart: document.getElementById("pNotesHeart").value.trim(),
      notes_base: document.getElementById("pNotesBase").value.trim(),
      description: document.getElementById("pDesc").value.trim(),
      sizes
    };

    if (editId) {
      const { error } = await sb.from("perfumes").update(payload).eq("id", editId);
      if (error) throw error;
      showStatus("Perfume actualizado correctamente.");
    } else {
      const { error } = await sb.from("perfumes").insert([payload]);
      if (error) throw error;
      showStatus("Perfume agregado al catálogo en vivo.");
    }

    resetForm();
    loadAdminPerfumes();
  } catch (err) {
    showStatus(err.message || "Ocurrió un error al guardar.", true);
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Guardar Perfume en Catálogo";
  }
});

function resetForm() {
  perfumeForm.reset();
  document.getElementById("editId").value = "";
  document.getElementById("existingImageUrl").value = "";
  document.getElementById("formTitle").textContent = "Agregar Nuevo Perfume";
  document.getElementById("cancelEditBtn").classList.add("hidden");
  imgPreviewContainer.classList.add("hidden");
  sizesContainer.innerHTML = "";
  addSizeRow("100 ml", "");
}

document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

// Cargar perfumes en el panel
async function loadAdminPerfumes() {
  const { data, error } = await sb
    .from("perfumes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return;
  allPerfumes = data || [];
  document.getElementById("totalCount").textContent = allPerfumes.length;
  renderAdminList(allPerfumes);
}

function renderAdminList(list) {
  if (list.length === 0) {
    adminPerfumesList.innerHTML = `<p style="color:var(--muted);">Todavía no cargaste perfumes. Usá el formulario de arriba para agregar el primero.</p>`;
    return;
  }

  adminPerfumesList.innerHTML = list
    .map((p) => {
      const firstSize = p.sizes && p.sizes[0] ? p.sizes[0] : { ml: "100 ml", price: 0 };
      return `
        <div class="admin-item">
          <div class="admin-item-top">
            <div class="admin-thumb">
              ${p.image_url ? `<img src="${p.image_url}" alt="${p.name}" />` : `<span>🧴</span>`}
            </div>
            <div style="flex:1;">
              <span class="badge ${p.in_stock ? "badge-ok" : "badge-out"}">
                ${p.in_stock ? "En stock" : "Agotado"}
              </span>
              <h4 style="margin-top:4px;">${p.name}</h4>
              <small style="color:var(--muted);">${p.house} · ${firstSize.ml} — <strong>$${Number(firstSize.price).toLocaleString("es-AR")}</strong></small>
            </div>
          </div>
          <div class="admin-item-actions">
            <button class="btn btn-secondary btn-sm" onclick="editPerfume('${p.id}')">Editar</button>
            <button class="btn btn-secondary btn-sm" onclick="toggleStock('${p.id}', ${p.in_stock})">
              ${p.in_stock ? "Marcar Agotado" : "Marcar En Stock"}
            </button>
            <button class="btn btn-danger btn-sm" onclick="deletePerfume('${p.id}', '${p.name.replace(/'/g, "")}')">Eliminar</button>
          </div>
        </div>
      `;
    })
    .join("");
}

window.editPerfume = (id) => {
  const p = allPerfumes.find((item) => item.id === id);
  if (!p) return;

  document.getElementById("editId").value = p.id;
  document.getElementById("pName").value = p.name;
  document.getElementById("pHouse").value = p.house;
  document.getElementById("pCategory").value = p.category;
  document.getElementById("pFamily").value = p.family;
  document.getElementById("pTag").value = p.tag || "";
  document.getElementById("pStock").value = String(p.in_stock);
  document.getElementById("pNotesTop").value = p.notes_top || "";
  document.getElementById("pNotesHeart").value = p.notes_heart || "";
  document.getElementById("pNotesBase").value = p.notes_base || "";
  document.getElementById("pDesc").value = p.description || "";
  document.getElementById("existingImageUrl").value = p.image_url || "";

  if (p.image_url) {
    imgPreview.src = p.image_url;
    imgPreviewContainer.classList.remove("hidden");
  } else {
    imgPreviewContainer.classList.add("hidden");
  }

  sizesContainer.innerHTML = "";
  (p.sizes || [{ ml: "100 ml", price: 0 }]).forEach((s) => addSizeRow(s.ml, s.price));

  document.getElementById("formTitle").textContent = `Editando: ${p.name}`;
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

window.toggleStock = async (id, currentStock) => {
  await sb.from("perfumes").update({ in_stock: !currentStock }).eq("id", id);
  loadAdminPerfumes();
};

window.deletePerfume = async (id, name) => {
  if (!confirm(`¿Seguro que querés eliminar "${name}" del catálogo?`)) return;
  await sb.from("perfumes").delete().eq("id", id);
  loadAdminPerfumes();
};

document.getElementById("adminSearch").addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase().trim();
  const filtered = allPerfumes.filter(
    (p) => p.name.toLowerCase().includes(q) || p.house.toLowerCase().includes(q)
  );
  renderAdminList(filtered);
});

// Inicializar
addSizeRow("100 ml", "");
checkSession();