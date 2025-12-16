// ===============================
// CONFIG / PÁGINAS
// ===============================
const API_BASE_URL = "http://127.0.0.1:8000/api";

const path = window.location.pathname;
const isLoginPage = path.endsWith("login.html");
const isRegisterPage = path.endsWith("register.html");
const isIndexPage =
  path.endsWith("index.html") || path === "/" || path.endsWith("/");
const isAdminPage = path.endsWith("admin.html");
const isFavoritesPage = path.endsWith("favorites.html");

let favoriteProductIds = new Set();

// ===============================
// HELPERS
// ===============================
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function safeParseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { _raw: text };
  }
}

async function fetchWithAuth(url, options = {}) {
  const token = localStorage.getItem("authToken");

  const headers = { ...(options.headers || {}) };

  // Si body es string (JSON), ponemos Content-Type
  if (typeof options.body === "string") {
    headers["Content-Type"] = "application/json";
  }

  if (token) headers.Authorization = `Bearer ${token}`;

  return fetch(url, { ...options, headers });
}

// ===============================
// AUTH REDIRECT
// ===============================
function checkAuthenticationAndRedirect() {
  const token = localStorage.getItem("authToken");

  // Protege index, admin, favorites
  if (!token && (isIndexPage || isAdminPage || isFavoritesPage)) {
    window.location.href = "login.html";
    return false;
  }

  // Si ya tiene token, no volver a login/register
  if (token && (isLoginPage || isRegisterPage)) {
    window.location.href = "index.html";
    return false;
  }

  return true;
}

// ===============================
// LOGIN
// ===============================
async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById("login-email")?.value.trim();
  const password = document.getElementById("login-password")?.value;
  const authMessage = document.getElementById("auth-message");

  if (authMessage) authMessage.textContent = "";

  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      if (authMessage)
        authMessage.textContent =
          data.message || `Error (${res.status}) al iniciar sesión.`;
      console.error("Login error:", res.status, data);
      return;
    }

    if (!data.token || !data.user?.name) {
      if (authMessage)
        authMessage.textContent =
          "Login OK, pero falta token/usuario en respuesta del servidor.";
      console.error("Respuesta login inesperada:", data);
      return;
    }

    localStorage.setItem("authToken", data.token);
    localStorage.setItem("userName", data.user.name);

    window.location.assign("index.html");
  } catch (err) {
    console.error(err);
    if (authMessage) authMessage.textContent = "Error de conexión.";
  }
}

// ===============================
// REGISTER
// ===============================
async function handleRegister(e) {
  e.preventDefault();

  const name = document.getElementById("register-name")?.value.trim();
  const email = document.getElementById("register-email")?.value.trim();
  const password = document.getElementById("register-password")?.value;
  const authMessage = document.getElementById("auth-message");

  if (authMessage) authMessage.textContent = "";

  try {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      if (data.errors) {
        const firstError = Object.values(data.errors)[0]?.[0];
        if (authMessage) authMessage.textContent = firstError || "Error.";
      } else {
        if (authMessage)
          authMessage.textContent =
            data.message || `Error (${res.status}) al registrarse.`;
      }
      return;
    }

    localStorage.setItem("authToken", data.token);
    localStorage.setItem("userName", data.user?.name || name);

    window.location.assign("index.html");
  } catch (err) {
    console.error(err);
    if (authMessage) authMessage.textContent = "Error de conexión.";
  }
}

// ===============================
// LOGOUT
// ===============================
async function handleLogout() {
  try {
    await fetchWithAuth(`${API_BASE_URL}/auth/logout`, { method: "POST" });
  } catch (e) {
    console.warn("logout error:", e);
  }

  localStorage.removeItem("authToken");
  localStorage.removeItem("userName");
  window.location.href = "login.html";
}

// ===============================
// ADMIN UI / PROTECCIÓN
// ===============================
async function getCurrentUser() {
  const res = await fetchWithAuth(`${API_BASE_URL}/user`);
  const data = await safeParseJson(res);
  if (!res.ok) return null;
  return data;
}

async function setupAdminUI() {
  const adminLink = document.getElementById("admin-link");
  if (!adminLink) return;

  const user = await getCurrentUser();
  if (user?.is_admin) adminLink.classList.remove("hidden");
}

async function protectAdminPage() {
  const user = await getCurrentUser();
  if (!user || !user.is_admin) {
    alert("Acceso solo para administradores");
    window.location.href = "index.html";
  }
}

// ===============================
// FAVORITOS (API + UI)
// ===============================
async function fetchFavorites() {
  const res = await fetchWithAuth(`${API_BASE_URL}/favorites`);
  const data = await safeParseJson(res);

  if (!res.ok) {
    console.warn("GET favorites fail:", res.status, data);
    favoriteProductIds = new Set();
    return [];
  }

  favoriteProductIds = new Set((data || []).map((f) => f.product_id));
  return data || [];
}

async function toggleFavorite(productId, btn) {
  const isFav = favoriteProductIds.has(productId);

  if (isFav) {
    const res = await fetchWithAuth(
      `${API_BASE_URL}/favorites/by-product/${productId}`,
      { method: "DELETE" }
    );
    const data = await safeParseJson(res);
    if (!res.ok) throw new Error(data.message || "No se pudo quitar favorito");
    favoriteProductIds.delete(productId);
  } else {
    const res = await fetchWithAuth(`${API_BASE_URL}/favorites`, {
      method: "POST",
      body: JSON.stringify({ product_id: productId }),
    });
    const data = await safeParseJson(res);
    if (!res.ok) throw new Error(data.message || "No se pudo guardar favorito");
    favoriteProductIds.add(productId);
  }

  // actualizar color si tenemos btn
  if (btn) {
    btn.classList.toggle("text-red-500", favoriteProductIds.has(productId));
    btn.classList.toggle("text-gray-400", !favoriteProductIds.has(productId));
  }
}

function bindFavoriteButtons(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;

  container.addEventListener("click", async (e) => {
    const btn = e.target.closest(".favorite-btn");
    if (!btn) return;

    const productId = Number(btn.dataset.productId);

    try {
      await toggleFavorite(productId, btn);

      // si estamos en favorites.html y se quitó, borrar card
      if (isFavoritesPage && !favoriteProductIds.has(productId)) {
        btn.closest("[data-card]")?.remove();
        const left = document.querySelectorAll("#favorites-list [data-card]").length;
        if (left === 0) {
          document.getElementById("favorites-list").innerHTML =
            `<p class="text-gray-500 col-span-full">No tienes favoritos aún.</p>`;
        }
      }
    } catch (err) {
      alert(err.message || "Error al cambiar favorito");
      console.error(err);
    }
  });
}

// ===============================
// PRODUCTOS (TIENDA)
// ===============================
function renderProductCard(p) {
  const price = Number(p.price ?? 0).toFixed(2);
  const stock = Number(p.quantity ?? 0);
  const isFav = favoriteProductIds.has(p.id);
  const favClass = isFav ? "text-red-500" : "text-gray-400";

  return `
    <div class="bg-white rounded-xl shadow-lg hover:shadow-xl transition duration-300 overflow-hidden">
      <div class="card-img-container">
        <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" class="card-img">
      </div>

      <div class="p-4">
        <h3 class="text-xl font-semibold text-gray-900 truncate">${escapeHtml(p.name)}</h3>

        <p class="text-gray-600 mt-1">
          Precio: <span class="font-bold text-blue-600">$${price}</span>
        </p>

        <p class="text-sm mt-1 ${stock > 0 ? "text-green-700" : "text-red-600"}">
          Stock: <span class="font-bold">${stock}</span>
          ${stock > 0 ? "" : "<span class='ml-2 font-semibold'>(Agotado)</span>"}
        </p>

        <div class="flex justify-between items-center mt-3">
          <a href="product-detail.html?id=${p.id}"
             class="text-sm bg-blue-500 hover:bg-blue-600 text-white py-2 px-3 rounded transition duration-150">
            Ver Detalle
          </a>

          <button class="favorite-btn ${favClass} hover:text-red-500 transition duration-150"
                  data-product-id="${p.id}" title="Favorito">
            <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `;
}

async function fetchProducts() {
  const container = document.getElementById("products-list");
  if (!container) return;

  container.innerHTML = `<p class="text-gray-500 col-span-full">Cargando productos...</p>`;

  try {
    const res = await fetch(`${API_BASE_URL}/products`);
    const products = await safeParseJson(res);

    if (!res.ok) {
      container.innerHTML = `<p class="text-red-500 col-span-full">Error al cargar productos.</p>`;
      console.error("Products error:", products);
      return;
    }

    if (!Array.isArray(products) || products.length === 0) {
      container.innerHTML = `<p class="text-gray-500 col-span-full">No hay productos todavía.</p>`;
      return;
    }

    container.innerHTML = products.map(renderProductCard).join("");
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="text-red-500 col-span-full">Error de conexión.</p>`;
  }
}

// ===============================
// FAVORITES PAGE RENDER
// ===============================
async function renderFavoritesPage() {
  const container = document.getElementById("favorites-list");
  if (!container) return;

  container.innerHTML = `<p class="text-gray-500 col-span-full">Cargando favoritos...</p>`;

  const favs = await fetchFavorites();
  if (!favs.length) {
    container.innerHTML = `<p class="text-gray-500 col-span-full">No tienes favoritos aún.</p>`;
    return;
  }

  container.innerHTML = favs
    .filter((f) => f.product)
    .map((f) => {
      const p = f.product;
      return `
        <div data-card class="bg-white rounded-xl shadow-lg overflow-hidden">
          <div class="card-img-container">
            <img src="${escapeHtml(p.image_url)}" class="card-img" alt="${escapeHtml(p.name)}">
          </div>
          <div class="p-4">
            <h3 class="text-xl font-semibold">${escapeHtml(p.name)}</h3>
            <p class="text-gray-600 mt-1 mb-3">
              Precio: <span class="font-bold text-blue-600">$${Number(p.price ?? 0).toFixed(2)}</span>
            </p>

            <button class="favorite-btn text-red-500 hover:text-gray-400 transition"
                    data-product-id="${p.id}">
              Quitar de favoritos
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

// ===============================
// ADMIN CRUD PRODUCTOS
// ===============================
let editingProductId = null;
let editingProductOldImageUrl = null;

async function loadAdminProducts() {
  const container = document.getElementById("admin-products");
  if (!container) return;

  container.innerHTML = `<p class="text-gray-500">Cargando productos...</p>`;

  try {
    const res = await fetch(`${API_BASE_URL}/products`);
    const products = await safeParseJson(res);

    if (!res.ok) {
      container.innerHTML = `<p class="text-red-500">Error al cargar productos.</p>`;
      console.error(products);
      return;
    }

    if (!Array.isArray(products) || products.length === 0) {
      container.innerHTML = `<p class="text-gray-500">No hay productos aún.</p>`;
      return;
    }

    container.innerHTML = products
      .map(
        (p) => `
      <div class="border p-4 rounded-lg flex gap-4 items-center justify-between">
        <div class="flex items-center gap-4">
          <img src="${escapeHtml(p.image_url)}" class="w-16 h-16 rounded object-cover border" />
          <div>
            <p class="font-bold">${escapeHtml(p.name)}</p>
            <p class="text-sm text-gray-600">
              $${Number(p.price ?? 0).toFixed(2)} • Stock: ${p.quantity ?? 0}
            </p>
          </div>
        </div>

        <div class="flex gap-2">
          <button class="bg-yellow-400 hover:bg-yellow-500 px-3 py-1 rounded font-bold"
                  data-edit='${escapeHtml(JSON.stringify(p))}'>
            Editar
          </button>
          <button class="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded font-bold"
                  data-delete-id="${p.id}">
            Eliminar
          </button>
        </div>
      </div>
    `
      )
      .join("");

    // editar (sin llamar GET /products/{id} para evitar 405)
    container.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = JSON.parse(btn.dataset.edit);
        startEditProductFromList(p);
      });
    });

    // eliminar
    container.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => deleteProduct(btn.dataset.deleteId));
    });
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="text-red-500">Error de conexión.</p>`;
  }
}

function startEditProductFromList(p) {
  editingProductId = p.id;
  editingProductOldImageUrl = p.image_url;

  document.getElementById("product-name").value = p.name ?? "";
  document.getElementById("product-description").value = p.description ?? "";
  document.getElementById("product-price").value = p.price ?? "";
  document.getElementById("product-quantity").value = p.quantity ?? 0;

  const btn = document.querySelector('#product-form button[type="submit"]');
  btn.textContent = "Actualizar Producto";

  const msg = document.getElementById("admin-message");
  if (msg) {
    msg.textContent = "Editando producto. (Imagen opcional)";
    msg.classList.remove("text-red-500");
    msg.classList.add("text-blue-600");
  }
}

async function deleteProduct(id) {
  if (!confirm("¿Seguro que deseas eliminar este producto?")) return;

  const res = await fetchWithAuth(`${API_BASE_URL}/products/${id}`, {
    method: "DELETE",
  });
  const data = await safeParseJson(res);

  if (!res.ok) {
    alert(data.message || "Error al eliminar");
    return;
  }

  await loadAdminProducts();
}

async function handleCreateOrUpdateProduct(e) {
  e.preventDefault();

  const name = document.getElementById("product-name").value.trim();
  const description = document.getElementById("product-description").value.trim();
  const price = document.getElementById("product-price").value;
  const quantity = document.getElementById("product-quantity").value;
  const imageFile = document.getElementById("product-image").files[0];
  const message = document.getElementById("admin-message");

  if (message) {
    message.textContent = "";
    message.classList.remove("text-green-600", "text-blue-600");
    message.classList.add("text-red-500");
  }

  try {
    let imageUrl = editingProductOldImageUrl;

    // crear = imagen obligatoria
    if (!editingProductId && !imageFile) {
      if (message) message.textContent = "La imagen es obligatoria.";
      return;
    }

    // si seleccionó imagen, subir a Firebase
    if (imageFile) {
      const { storage, ref, uploadBytes, getDownloadURL } = window.firebaseStorage;
      const imageRef = ref(storage, `productos/${Date.now()}_${imageFile.name}`);
      await uploadBytes(imageRef, imageFile);
      imageUrl = await getDownloadURL(imageRef);
    }

    const payload = { name, description, price, quantity, image_url: imageUrl };

    const url = editingProductId
      ? `${API_BASE_URL}/products/${editingProductId}`
      : `${API_BASE_URL}/products`;

    const method = editingProductId ? "PUT" : "POST";

    const res = await fetchWithAuth(url, {
      method,
      body: JSON.stringify(payload),
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      if (message) message.textContent = data.message || "Error al guardar.";
      console.error("Guardar producto error:", data);
      return;
    }

    // reset
    editingProductId = null;
    editingProductOldImageUrl = null;
    document.getElementById("product-form").reset();

    const btn = document.querySelector('#product-form button[type="submit"]');
    btn.textContent = "Guardar Producto";

    if (message) {
      message.textContent =
        method === "POST" ? "Producto creado ✔" : "Producto actualizado ✔";
      message.classList.remove("text-red-500");
      message.classList.add("text-green-600");
    }

    await loadAdminProducts();
  } catch (err) {
    console.error(err);
    if (message) message.textContent = "Error al subir imagen o guardar.";
  }
}

// ===============================
// COMENTARIOS
// ===============================

function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

async function fetchProductDetail() {
  const container = document.getElementById("product-detail");
  if (!container) return;

  const id = getQueryParam("id");
  if (!id) {
    container.innerHTML = `<p class="text-red-600 font-bold">Falta el parámetro ?id</p>`;
    return;
  }

  container.innerHTML = `<p class="text-gray-500">Cargando producto...</p>`;

  try {
    // ✅ Opción 1: si NO tienes GET /products/{id}, usamos GET /products y filtramos
    const res = await fetch(`${API_BASE_URL}/products`);
    const products = await safeParseJson(res);

    if (!res.ok || !Array.isArray(products)) {
      container.innerHTML = `<p class="text-red-600 font-bold">No se pudo cargar el producto.</p>`;
      return;
    }

    const p = products.find(x => String(x.id) === String(id));
    if (!p) {
      container.innerHTML = `<p class="text-red-600 font-bold">Producto no encontrado.</p>`;
      return;
    }

    const price = Number(p.price ?? 0).toFixed(2);
    const stock = Number(p.quantity ?? 0);
    const isFav = favoriteProductIds.has(p.id);
    const favClass = isFav ? "text-red-500" : "text-gray-400";

    container.innerHTML = `
      <div class="bg-white rounded-xl shadow-lg overflow-hidden">
        <div class="img-box">
          <img src="${escapeHtml(p.image_url)}" class="img-fit" alt="${escapeHtml(p.name)}">
        </div>

        <div class="p-6">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 class="text-3xl font-extrabold text-gray-900">${escapeHtml(p.name)}</h2>
              <p class="text-gray-700 mt-2">${escapeHtml(p.description)}</p>
            </div>

            <button class="favorite-btn ${favClass} hover:text-red-500 transition"
                    data-product-id="${p.id}" title="Favorito">
              <svg class="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </button>
          </div>

          <div class="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="p-4 rounded-lg bg-gray-50 border">
              <p class="text-sm text-gray-500">Precio</p>
              <p class="text-xl font-bold text-blue-700">$${price}</p>
            </div>

            <div class="p-4 rounded-lg bg-gray-50 border">
              <p class="text-sm text-gray-500">Stock</p>
              <p class="text-xl font-bold ${stock > 0 ? "text-green-700" : "text-red-600"}">
                ${stock} ${stock > 0 ? "" : "(Agotado)"}
              </p>
            </div>

            <div class="p-4 rounded-lg bg-gray-50 border">
              <p class="text-sm text-gray-500">ID Producto</p>
              <p class="text-xl font-bold text-gray-800">#${p.id}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    // ✅ activar botón de favorito en esta página
    bindFavoriteButtons("#product-detail");

    // ✅ comentarios
    updateCommentCounter();
    document.getElementById("comment-body")?.addEventListener("input", updateCommentCounter);

    document.getElementById("comment-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await postComment(p.id);
    });

    await fetchComments(p.id);

  } catch (err) {
    console.error(err);
    container.innerHTML = `<p class="text-red-600 font-bold">Error de conexión.</p>`;
  }
}


function formatDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return "";
  }
}

async function fetchComments(productId) {
  const list = document.getElementById("comments-list");
  if (!list) return;

  list.innerHTML = `<p class="text-gray-500">Cargando comentarios...</p>`;

  const res = await fetchWithAuth(`${API_BASE_URL}/products/${productId}/comments`);
  const data = await safeParseJson(res);

  if (!res.ok) {
    list.innerHTML = `<p class="text-red-600">Error al cargar comentarios.</p>`;
    console.error(data);
    return;
  }

  if (!Array.isArray(data) || data.length === 0) {
    list.innerHTML = `<p class="text-gray-500">Sé el primero en comentar.</p>`;
    return;
  }

  list.innerHTML = data.map(c => `
    <div class="border rounded-lg p-4 bg-gray-50">
      <div class="flex items-center justify-between">
        <p class="font-bold text-gray-800">${escapeHtml(c.user?.name || "Usuario")}</p>
        <p class="text-xs text-gray-500">${formatDate(c.created_at)}</p>
      </div>
      <p class="mt-2 text-gray-700">${escapeHtml(c.body)}</p>
    </div>
  `).join("");
}

async function postComment(productId) {
  const bodyEl = document.getElementById("comment-body");
  const msg = document.getElementById("comment-message");

  const body = (bodyEl?.value || "").trim();
  if (!body) {
    msg.textContent = "Escribe un comentario.";
    return;
  }

  msg.textContent = "";

  const res = await fetchWithAuth(`${API_BASE_URL}/products/${productId}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });

  const data = await safeParseJson(res);

  if (!res.ok) {
    // validación laravel -> errors
    const firstError = data?.errors ? Object.values(data.errors)[0]?.[0] : null;
    msg.textContent = firstError || data.message || "No se pudo publicar.";
    return;
  }

  // limpiar textarea y recargar comentarios
  bodyEl.value = "";
  updateCommentCounter();
  await fetchComments(productId);
}

function updateCommentCounter() {
  const bodyEl = document.getElementById("comment-body");
  const counter = document.getElementById("comment-counter");
  if (!bodyEl || !counter) return;

  counter.textContent = `${bodyEl.value.length} / 200`;
}

// ===============================
// API DEL CLIMA
// ===============================

async function loadWeatherQuito() {
  const el = document.getElementById("api-external-content");
  if (!el) return;

  el.textContent = "Cargando información del clima...";

  // Quito, Ecuador (lat/lon)
  const latitude = -0.1807;
  const longitude = -78.4678;

  // Open-Meteo current weather
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&timezone=America%2FGuayaquil`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok || !data.current_weather) {
      console.error("Weather error:", data);
      el.textContent = "No se pudo cargar el clima.";
      return;
    }

    const cw = data.current_weather;
    const temp = cw.temperature;     // °C
    const wind = cw.windspeed;       // km/h (según API)
    const time = cw.time;

    el.textContent = `Clima actual de Quito: ${temp}°C | Viento: ${wind} km/h | (${time})`;
  } catch (err) {
    console.error(err);
    el.textContent = "Error de conexión al cargar el clima.";
  }
}


// ===============================
// INIT
// ===============================
document.addEventListener("DOMContentLoaded", async () => {
  if (!checkAuthenticationAndRedirect()) return;

  const isDetailPage = path.endsWith("product-detail.html");
  if (isDetailPage) {
    await fetchFavorites();      // para que el corazón salga correcto
    await fetchProductDetail();  // carga detalle
  }

  // login
  if (isLoginPage) {
    const form = document.getElementById("login-form");
    if (form) form.addEventListener("submit", handleLogin);
  }

  // register
  if (isRegisterPage) {
    const form = document.getElementById("register-form");
    if (form) form.addEventListener("submit", handleRegister);
  }

  // logout (index)
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) logoutBtn.addEventListener("click", handleLogout);

  // index
  if (isIndexPage) {
    await setupAdminUI();
    await fetchFavorites();
    await fetchProducts();
    bindFavoriteButtons("#products-list");
    loadWeatherQuito();
  }

  // favorites page
  if (isFavoritesPage) {
    await renderFavoritesPage();
    bindFavoriteButtons("#favorites-list");
  }

  // admin
  if (isAdminPage) {
    await protectAdminPage();
    const form = document.getElementById("product-form");
    if (form) form.addEventListener("submit", handleCreateOrUpdateProduct);
    await loadAdminProducts();
  }
});
