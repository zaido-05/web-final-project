// =========================
// ZKM - Cart + Quick View Modal (Safe version)
// =========================

// ---------- CART ELEMENTS ----------
const openCartBtn = document.getElementById("openCart");
const closeCartBtn = document.getElementById("closeCart");
const cartDrawer = document.getElementById("cartDrawer");
const cartOverlay = document.getElementById("cartOverlay"); // ممكن يكون غير موجود
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartFooter = document.querySelector(".cart-footer");

// cart = [{ name, price, qty }]
// SECURITY FIX: Validate localStorage data before parsing
function safeParseCart() {
  try {
    const stored = localStorage.getItem("zkm_cart");
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    // Validate structure: must be array
    if (!Array.isArray(parsed)) return [];
    // Validate each item has required fields and sanitize
    return parsed.filter(item => {
      if (!item || typeof item !== 'object') return false;
      // Ensure name is string and sanitize
      if (typeof item.name !== 'string') return false;
      // Ensure price is number
      if (typeof item.price !== 'number' || !Number.isFinite(item.price)) return false;
      // Ensure qty is positive integer
      if (typeof item.qty !== 'number' || !Number.isInteger(item.qty) || item.qty < 1) return false;
      return true;
    });
  } catch (e) {
    console.warn("Failed to parse cart from localStorage:", e);
    return [];
  }
}
let cart = safeParseCart();

// =========================
// MULTIMEDIA AUDIO MANAGER
// =========================
const MultimediaManager = {
  sounds: {},
  enabled: true,
  volume: 0.4,
  
  init() {
    // Initialize all sound effects
    this.sounds = {
      click: this.createSound("click.mp3", 0.4),
      hover: this.createTone(800, 0.05, "sine"), // High-pitched hover
      success: this.createTone(600, 0.15, "sine"), // Success action
      error: this.createTone(300, 0.2, "sawtooth"), // Error sound
      addToCart: this.createTone(500, 0.2, "square"), // Add to cart
      remove: this.createTone(200, 0.15, "sawtooth"), // Remove item
      open: this.createTone(400, 0.1, "sine"), // Open modal/drawer
      close: this.createTone(300, 0.1, "sine"), // Close modal/drawer
      slide: this.createTone(600, 0.08, "sine"), // Slider navigation
      filter: this.createTone(700, 0.1, "sine"), // Filter action
      checkout: this.createTone(500, 0.25, "square"), // Checkout success
      notification: this.createTone(800, 0.15, "sine"), // Notification
    };
    
    // Load user preference
    const saved = localStorage.getItem("zkm_multimedia_enabled");
    if (saved !== null) this.enabled = saved === "true";
  },
  
  createSound(src, vol = 0.4) {
    try {
      const audio = new Audio(src);
      audio.volume = vol;
      audio.preload = "auto";
      return audio;
    } catch (e) {
      return null;
    }
  },
  
  createTone(freq, duration, type = "sine") {
    // Generate tone using Web Audio API
    return () => {
      if (!this.enabled) return;
      try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = freq;
        oscillator.type = type;
        gainNode.gain.setValueAtTime(this.volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
      } catch (e) {
        // Fallback to click sound if Web Audio API fails
        this.play("click");
      }
    };
  },
  
  play(soundName) {
    if (!this.enabled) return;
    const sound = this.sounds[soundName];
    if (!sound) return;
    
    try {
      if (typeof sound === "function") {
        sound(); // Generated tone
      } else if (sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
      }
    } catch (e) {
      // Silent fail
    }
  },
  
  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem("zkm_multimedia_enabled", this.enabled);
    return this.enabled;
  }
};

// Initialize multimedia manager
MultimediaManager.init();

// Legacy function for backward compatibility
function playClick() {
  MultimediaManager.play("click");
}

// ---------- CART OPEN/CLOSE ----------
function openCart() {
  if (!cartDrawer) return;
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  if (cartOverlay) cartOverlay.classList.add("show");
}

function closeCart() {
  if (!cartDrawer) return;
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  if (cartOverlay) cartOverlay.classList.remove("show");
}

if (openCartBtn) {
  openCartBtn.addEventListener("click", () => {
    MultimediaManager.play("open");
    openCart();
  });
}
if (closeCartBtn) {
  closeCartBtn.addEventListener("click", () => {
    MultimediaManager.play("close");
    closeCart();
  });
}
if (cartOverlay) {
  cartOverlay.addEventListener("click", () => {
    MultimediaManager.play("close");
    closeCart();
  });
}

// ---------- PRICE PARSER (handles "$15" or "15$" or "15") ----------
function parsePrice(text) {
  const n = Number(String(text).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

// ---------- CART LOGIC ----------

function addToCart(name, priceTextOrNumber) {
  
  const price =
    typeof priceTextOrNumber === "number"
      ? priceTextOrNumber
      : parsePrice(priceTextOrNumber);

  if (!name) return;

  const existing = cart.find((i) => i.name === name);
  if (existing) existing.qty += 1;
  else cart.push({ name, price, qty: 1 });

  MultimediaManager.play("addToCart");
  updateCart();
}

function increaseQtyByName(name) {
  const item = cart.find((i) => i.name === name);
  if (!item) return;
  item.qty += 1;
  MultimediaManager.play("addToCart");
  updateCart();
}

function decreaseQtyByName(name) {
  const idx = cart.findIndex((i) => i.name === name);
  if (idx === -1) return;

  cart[idx].qty -= 1;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);

  updateCart();
}

function removeFromCartByName(name) {
  cart = cart.filter((i) => i.name !== name);
  MultimediaManager.play("remove");
  updateCart();
}

function updateCart() {
  if (!cartItems || !cartCount) return;

  cartItems.innerHTML = "";

  if (cart.length === 0) {
    cartItems.innerHTML = `<p class="empty-cart">Your cart is empty.</p>`;
    cartCount.textContent = "0";

    // ✅ امسح الفاتورة إذا كانت موجودة
    const invoice = document.querySelector(".cart-footer .invoice");
    if (invoice) invoice.remove();

    localStorage.setItem("zkm_cart", JSON.stringify(cart));
    return;
  }

  let total = 0;
  let count = 0;

  cart.forEach((item) => {
    total += item.price * item.qty;
    count += item.qty;

    const div = document.createElement("div");
    div.className = "cart-item";

    // SECURITY FIX: Use createElement and textContent to prevent XSS
    const leftDiv = document.createElement("div");
    leftDiv.className = "cart-left";
    
    const nameStrong = document.createElement("strong");
    nameStrong.textContent = item.name || "";
    leftDiv.appendChild(nameStrong);
    
    const metaDiv = document.createElement("div");
    metaDiv.className = "cart-meta";
    metaDiv.textContent = `$${item.price} × ${item.qty}`;
    leftDiv.appendChild(metaDiv);
    
    div.appendChild(leftDiv);

    const controlsDiv = document.createElement("div");
    controlsDiv.className = "qty-controls";
    
    const decBtn = document.createElement("button");
    decBtn.className = "qty-btn";
    decBtn.type = "button";
    decBtn.setAttribute("data-dec-name", item.name || "");
    decBtn.setAttribute("aria-label", "Decrease");
    decBtn.textContent = "−";
    controlsDiv.appendChild(decBtn);
    
    const qtySpan = document.createElement("span");
    qtySpan.className = "qty-num";
    qtySpan.textContent = item.qty;
    controlsDiv.appendChild(qtySpan);
    
    const incBtn = document.createElement("button");
    incBtn.className = "qty-btn";
    incBtn.type = "button";
    incBtn.setAttribute("data-inc-name", item.name || "");
    incBtn.setAttribute("aria-label", "Increase");
    incBtn.textContent = "+";
    controlsDiv.appendChild(incBtn);
    
    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.type = "button";
    removeBtn.setAttribute("data-remove-name", item.name || "");
    removeBtn.setAttribute("aria-label", "Remove item");
    removeBtn.textContent = "Remove";
    controlsDiv.appendChild(removeBtn);
    
    div.appendChild(controlsDiv);
    cartItems.appendChild(div);
  });

  // ===== Invoice / Summary =====
  const subtotal = total; // total عندك = مجموع (price*qty)
  const taxRate = 0.08; // 8% (غيّرها براحتك)
  const tax = Math.round(subtotal * taxRate * 100) / 100;

  const shipping = subtotal >= 60 ? 0 : subtotal > 0 ? 5 : 0; // توصيل مجاني فوق 60$
  const grandTotal = Math.round((subtotal + tax + shipping) * 100) / 100;

  if (cartFooter) {
    let invoice = cartFooter.querySelector(".invoice");
    if (!invoice) {
      invoice = document.createElement("div");
      invoice.className = "invoice";
      // نحطه قبل زر الـ checkout الموجود عندك
      cartFooter.insertBefore(invoice, cartFooter.querySelector(".checkout-btn"));
    }

    invoice.innerHTML = `
      <div class="inv-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
      <div class="inv-row"><span>Tax (8%)</span><span>$${tax.toFixed(2)}</span></div>
      <div class="inv-row"><span>Delivery</span><span>${
        shipping === 0 ? "Free" : "$" + shipping.toFixed(2)
      }</span></div>
      <div class="inv-divider"></div>
      <div class="inv-row inv-total"><span>Total</span><span>$${grandTotal.toFixed(
        2
      )}</span></div>
    `;
  }

  cartCount.textContent = String(count);

  // ✅ خزّن مرة واحدة (مش داخل loop)
  localStorage.setItem("zkm_cart", JSON.stringify(cart));

  // Handlers (+ / - / remove) by NAME (no index bugs)
  cartItems.querySelectorAll("[data-inc-name]").forEach((btn) => {
    btn.onclick = (e) => {
      const name = e.currentTarget.getAttribute("data-inc-name");
      playClick();
      increaseQtyByName(name);
    };
  });

  cartItems.querySelectorAll("[data-dec-name]").forEach((btn) => {
    btn.onclick = (e) => {
      const name = e.currentTarget.getAttribute("data-dec-name");
      playClick();
      decreaseQtyByName(name);
    };
  });

  cartItems.querySelectorAll("[data-remove-name]").forEach((btn) => {
    btn.onclick = (e) => {
      const name = e.currentTarget.getAttribute("data-remove-name");
      playClick();
      removeFromCartByName(name);
    };
  });
}

// Expose functions (so modal can call them)
window.addToCart = addToCart;
window.openCart = openCart;
window.closeCart = closeCart;

// ---------- MODAL ELEMENTS (may not exist on some pages) ----------
const pvModal = document.getElementById("pvModal");
const pvBackdrop = document.getElementById("pvBackdrop");
const pvClose = document.getElementById("pvClose");
const pvImg = document.getElementById("pvImg");
const pvName = document.getElementById("pvName");
const pvPrice = document.getElementById("pvPrice");
const pvStatus = document.getElementById("pvStatus");
const pvDesc = document.getElementById("pvDesc");
const pvAddBtn = document.getElementById("pvAddBtn");
window.openPV = openPV;

let currentProduct = null;

function openPV(card) {
  if (!pvModal) return;

  const name = card.dataset.name || "";
  const priceText = card.dataset.price || "";
  const desc = card.dataset.desc || "";
  const img = card.dataset.img || "";
  
  // Get stock information if available
  const stock = parseInt(card.dataset.stock || "0", 10);
  let status = card.dataset.status || "";
  
  // If stock is available but status is not set, calculate it
  if (!status && !isNaN(stock)) {
    status = stock > 0 ? `In Stock (${stock})` : "Out of Stock";
  }

  currentProduct = { name, priceText };

  if (pvImg) {
    pvImg.src = img;
    pvImg.alt = name;
  }
  if (pvName) pvName.textContent = name;
  if (pvPrice) pvPrice.textContent = priceText;
  if (pvStatus) pvStatus.textContent = status;
  if (pvDesc) pvDesc.textContent = desc;
  
  // Update add button based on stock
  if (pvAddBtn) {
    if (stock === 0) {
      pvAddBtn.disabled = true;
      pvAddBtn.textContent = "Out of Stock";
    } else {
      pvAddBtn.disabled = false;
      pvAddBtn.textContent = "Add to Cart";
    }
  }

  pvModal.classList.add("show");
  pvModal.setAttribute("aria-hidden", "false");
}

function closePV() {
  if (!pvModal) return;
  pvModal.classList.remove("show");
  pvModal.setAttribute("aria-hidden", "true");
  currentProduct = null;
}

if (pvBackdrop) pvBackdrop.addEventListener("click", closePV);
if (pvClose) pvClose.addEventListener("click", closePV);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closePV();
});

if (pvAddBtn) {
  pvAddBtn.addEventListener("click", () => {
    if (!currentProduct) return;
    addToCart(currentProduct.name, currentProduct.priceText);
    closePV();
    openCart();
  });
}

// Click on product cards opens modal (only if modal exists)
document.querySelectorAll(".product-card").forEach((card) => {
  card.addEventListener("click", () => openPV(card));
});

// ---------- INIT ----------
updateCart();

// =========================
// LOADING ANIMATION
// =========================
(function initLoadingAnimation() {
  // Show loading animation on page load
  window.addEventListener("load", () => {
    document.body.classList.add("loaded");
  });

  // Add loading state to images
  document.querySelectorAll("img").forEach((img) => {
    if (!img.complete) {
      img.addEventListener("load", () => {
        img.classList.add("multimedia-fade-in");
      });
    } else {
      img.classList.add("multimedia-fade-in");
    }
  });
})();

// =========================
// GLOBAL MULTIMEDIA INITIALIZATION
// Only for cart-related elements
// =========================
(function initGlobalMultimedia() {
  // Quantity buttons in cart already have sounds via updateCart()
  // Remove buttons in cart already have sounds via updateCart()
  // Cart open/close already handled above
  // Add to cart already handled in addToCart function
});

// ===== Home Featured Slider (Random, No duplicates, Autoplay, Pause on user) =====

// 1) Product pages to fetch from
const SLIDER_PAGES = [
  "tshirts.html",
  "shirts.html",
  "pants.html",
  "jackets.html",
  "shoes.html",
  "accessories.html",
];

const SLIDER_CATALOG_KEY = "slider_catalog_v1";

// 2) Build product catalog from all HTML pages with stock information
async function buildSliderCatalog() {
  // Try cache first
  const cached = localStorage.getItem(SLIDER_CATALOG_KEY);
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      // Check if cache is recent (less than 1 hour old)
      if (parsed.timestamp && Date.now() - parsed.timestamp < 3600000) {
        return parsed.products;
      }
    } catch {}
  }

  const out = [];
  for (const page of SLIDER_PAGES) {
    try {
      const res = await fetch(page, { cache: "no-store" });
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      doc.querySelectorAll(".product-card").forEach((card) => {
        const name = card.dataset.name || "";
        const price = card.dataset.price || "";
        const desc = card.dataset.desc || "";
        const img =
          card.dataset.img || card.querySelector("img")?.getAttribute("src") || "";
        const stock = parseInt(card.dataset.stock || "0", 10);
        const status = stock > 0 ? `In Stock (${stock})` : "Out of Stock";
        
        out.push({ name, price, status, desc, img, stock });
      });
    } catch (e) {
      console.warn(`Failed to load ${page} for slider:`, e);
    }
  }

  // Remove duplicates by name
  const seen = new Set();
  const unique = out.filter((p) => {
    const key = (p.name || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Cache the result
  localStorage.setItem(
    SLIDER_CATALOG_KEY,
    JSON.stringify({ products: unique, timestamp: Date.now() })
  );

  return unique;
}

// 3) Helpers: random unique sample (no duplicates)
function pickUnique(arr, count) {
  const pool = [...arr];
  const out = [];
  while (pool.length && out.length < count) {
    const i = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

// 4) Build slider on HOME only

(async function initHomeSlider() {
  const track = document.getElementById("sliderTrack");
  const viewport = document.getElementById("sliderViewport");
  const prevBtn = document.getElementById("slidePrev");
  const nextBtn = document.getElementById("slideNext");
  if (!track || !viewport || !prevBtn || !nextBtn) return; // Not home page

  // Build catalog from all pages
  const allProducts = await buildSliderCatalog();
  
  // If no products found, show empty state
  if (!allProducts || allProducts.length === 0) {
    track.innerHTML = '<div class="slider-empty">No products available</div>';
    return;
  }

  // Pick random unique products (up to 10, or all if less than 10)
  const featured = pickUnique(allProducts, Math.min(10, allProducts.length));

  // Render cards with stock information
  track.innerHTML = featured
    .map(
      (p) => `
    <article class="slider-card product-card"
      data-name="${p.name}"
      data-price="${p.price}"
      data-status="${p.status}"
      data-desc="${p.desc}"
      data-img="${p.img}"
      data-stock="${p.stock}">
      <img src="${p.img}" alt="${p.name}" loading="lazy">
      <div class="meta">
        <div class="name">${p.name}</div>
        <div class="sub">
          <span>${p.price}</span>
          <span class="stock ${p.stock > 0 ? 'in' : 'out'}">${p.status}</span>
        </div>
        <button class="add-mini" type="button" data-add-mini="1" ${p.stock === 0 ? 'disabled' : ''}>Add to cart</button>
      </div>
    </article>
  `
    )
    .join("");

  // Add fade-in class to dynamically created slider images
  track.querySelectorAll("img").forEach((img) => {
    if (img.complete) {
      img.classList.add("multimedia-fade-in");
    } else {
      img.addEventListener("load", () => {
        img.classList.add("multimedia-fade-in");
      });
      img.addEventListener("error", () => {
        img.classList.add("multimedia-fade-in"); // Show even if error
      });
    }
  });

  // slider mechanics
  let index = 0;
  const gap = 16;

  function cardWidth() {
    const card = track.querySelector(".slider-card");
    if (!card) return 0;
    return card.getBoundingClientRect().width + gap;
  }

  function maxIndex() {
    const w = cardWidth();
    if (!w) return 0;
    const visible = Math.floor(viewport.getBoundingClientRect().width / w);
    return Math.max(0, featured.length - Math.max(1, visible));
  }

  function go(i) {
    const w = cardWidth();
    index = Math.max(0, Math.min(i, maxIndex()));
    track.style.transform = `translateX(${-index * w}px)`;
  }

function next() {
  if (index >= maxIndex()) go(0);
  else go(index + 1);
}
function prev() {
  if (index <= 0) go(maxIndex());
  else go(index - 1);
}

  prevBtn.addEventListener("click", () => {
    userInteracted();
    prev();
  });
  nextBtn.addEventListener("click", () => {
    userInteracted();
    next();
  });

  // Add to cart mini button (stop card click)
  track.querySelectorAll("[data-add-mini]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      userInteracted();
      const card = e.currentTarget.closest(".product-card");
      if (!card) return;
      
      // Check stock before adding
      const stock = parseInt(card.dataset.stock || "0", 10);
      if (stock === 0) {
        return; // Don't add out of stock items
      }
      
      addToCart(card.dataset.name, card.dataset.price);
      openCart();
    });
  });

  // Click card = open quick view modal (your existing openPV works)
  track.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", () => {
      userInteracted();
      // openPV موجود عندك بالسكيبت
      if (typeof openPV === "function") openPV(card);
      else {
        // fallback: فقط إضافة للسلة إذا المودال غير موجود
        addToCart(card.dataset.name, card.dataset.price);
        openCart();
      }
    });
  });

  // autoplay (every 3s) — pauses on user interaction
  let autoTimer = null;
  let idleTimer = null;

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      // لو وصلنا النهاية ارجع للبداية
      if (index >= maxIndex()) go(0);
      else next();
    }, 3000);
  }
  function stopAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  function userInteracted() {
    stopAuto();
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => startAuto(), 2500); // يرجع بعد ما يترك
  }

  // pause on hover/touch
  viewport.addEventListener("mouseenter", userInteracted);
  viewport.addEventListener("mouseleave", userInteracted);
  viewport.addEventListener("touchstart", userInteracted, { passive: true });
  window.addEventListener("resize", () => {
    userInteracted();
    go(index);
  });

  // start
  go(0);
  startAuto();
})();

// ===== Global Catalog (Auto build from your pages) + Amazon Search =====
(async function initGlobalAmazonSearch() {
  const input = document.getElementById("searchInput");
  const dd = document.getElementById("searchDD");
  if (!input || !dd) return;

  const PAGES = [
    "tshirts.html",
    "shirts.html",
    "pants.html",
    "jackets.html",
    "shoes.html",
    "accessories.html",
  ];

  const CATALOG_KEY = "zkm_catalog_v1";

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[m]));
  }

  function highlight(text, q) {
    if (!q) return escapeHtml(text);
    const safe = escapeHtml(text);
    const re = new RegExp(
      `(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "ig"
    );
    return safe.replace(re, `<span class="search-hi">$1</span>`);
  }

  function uniqByName(items) {
    const seen = new Set();
    return items.filter((p) => {
      const key = (p.name || "").toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async function buildCatalog() {
    // try cache
    const cached = localStorage.getItem(CATALOG_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {}
    }

    const out = [];
    for (const page of PAGES) {
      try {
        const res = await fetch(page, { cache: "no-store" });
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        doc.querySelectorAll(".product-card").forEach((card) => {
          const name = card.dataset.name || "";
          const price = card.dataset.price || "";
          const status = card.dataset.status || "";
          const desc = card.dataset.desc || "";
          const img =
            card.dataset.img || card.querySelector("img")?.getAttribute("src") || "";
          out.push({ name, price, status, desc, img, page });
        });
      } catch (e) {
        // لو صفحة ما انقرأَت، نتجاوزها بدون ما نكسر الموقع
      }
    }

    const catalog = uniqByName(out);
    localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
    return catalog;
  }

  const catalog = await buildCatalog();

  // Suggestions
  let activeIndex = -1;
  const MAX_SUGGEST = 7;

  function showNoResults(qRaw) {
    dd.innerHTML = `<div class="no-results">No results for "<b>${escapeHtml(
      qRaw
    )}</b>"</div>`;
    dd.hidden = false;
    activeIndex = -1;
  }

  function renderSuggestions(qRaw) {
    const q = qRaw.trim().toLowerCase();
    if (!q) {
      dd.hidden = true;
      dd.innerHTML = "";
      activeIndex = -1;
      return;
    }

    const matches = catalog
      .filter((p) => {
        const hay = (p.name + " " + p.desc).toLowerCase();
        return hay.includes(q);
      })
      .slice(0, MAX_SUGGEST);

    if (matches.length === 0) return showNoResults(qRaw);

    dd.innerHTML = matches
      .map(
        (p, i) => `
      <div class="search-item" data-idx="${i}">
        <img class="search-thumb" src="${escapeHtml(p.img)}" alt="" loading="lazy">
        <div class="search-text">
          <div class="search-name">${highlight(p.name, qRaw)}</div>
          <div class="search-sub">
            <span>${escapeHtml(p.status || "")}</span>
            <span>${escapeHtml(p.price || "")}</span>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    // Add fade-in class to dynamically created search images
    dd.querySelectorAll(".search-thumb").forEach((img) => {
      if (img.complete) {
        img.classList.add("multimedia-fade-in");
      } else {
        img.addEventListener("load", () => {
          img.classList.add("multimedia-fade-in");
        });
        img.addEventListener("error", () => {
          img.classList.add("multimedia-fade-in"); // Show even if error
        });
      }
    });

    dd.hidden = false;
    activeIndex = -1;

    dd.querySelectorAll(".search-item").forEach((row) => {
      row.addEventListener("click", () => {
        const idx = Number(row.getAttribute("data-idx"));
        const picked = matches[idx];
        if (!picked) return;

        // SECURITY FIX: Validate page URL before navigation
        const page = picked.page || "";
        // Only allow navigation to known pages (prevent open redirect)
        const allowedPages = ["tshirts.html", "shirts.html", "pants.html", "jackets.html", "shoes.html", "accessories.html", "index.html"];
        if (!allowedPages.includes(page)) {
          console.warn("Invalid page navigation attempt:", page);
          return;
        }
        const url = `${page}?q=${encodeURIComponent(picked.name || "")}`;
        window.location.href = url;
      });
    });
  }

  function setActive(rows) {
    rows.forEach((r) => r.classList.remove("active"));
    if (activeIndex >= 0 && activeIndex < rows.length)
      rows[activeIndex].classList.add("active");
  }

  input.addEventListener("input", () => renderSuggestions(input.value));

  input.addEventListener("keydown", (e) => {
    if (dd.hidden) return;
    const rows = Array.from(dd.querySelectorAll(".search-item"));
    if (rows.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % rows.length;
      setActive(rows);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + rows.length) % rows.length;
      setActive(rows);
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < rows.length) {
        e.preventDefault();
        rows[activeIndex].click();
      }
    } else if (e.key === "Escape") {
      dd.hidden = true;
    }
  });

  document.addEventListener("click", (e) => {
    const wrap = document.getElementById("topSearch");
    if (wrap && !wrap.contains(e.target)) dd.hidden = true;
  });
})();

// ===== Open product from ?q= in URL =====
(function openFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const q = (params.get("q") || "").trim().toLowerCase();
  if (!q) return;

  const card = Array.from(document.querySelectorAll(".product-card")).find(
    (c) => (c.dataset.name || "").toLowerCase() === q
  );

  if (card) {
    // فلترة اختياري (يخلي المنتج واضح)
    document.querySelectorAll(".product-card").forEach((c) => {
      c.style.display = c === card ? "" : "none";
    });

    // افتح المودال
    if (typeof openPV === "function") openPV(card);

    // نظّف الرابط (اختياري)
    history.replaceState({}, "", window.location.pathname);
  }
})();

// Footer year
const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();

// Back to top
const backTop = document.getElementById("backTop");
if (backTop) {
  backTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("newsletterForm");
  const emailInput = document.getElementById("newsletterEmail");
  const errorBox = document.getElementById("emailError");
  const btn = document.getElementById("subscribeBtn");

  // لو أي عنصر مش موجود، لا تكسر الموقع—بس وقف هون
  if (!form || !emailInput || !errorBox || !btn) return;

  // امنع أي submit افتراضي (خصوصًا Enter)
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    handleSubscribe();
  });

  // زر الاشتراك
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    handleSubscribe();
  });

  // Enter داخل الإيميل
  emailInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubscribe();
    }
  });

  function handleSubscribe() {
    const email = emailInput.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!email) return showError("Email is required");
    if (!valid) return showError("Please enter a valid email address");

    hideError();

    // نجاح (مؤقت)
    btn.textContent = "Subscribed ✓";
    btn.disabled = true;

    setTimeout(() => {
      btn.textContent = "Subscribe";
      btn.disabled = false;
      emailInput.value = "";
    }, 1200);
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.add("show");
    emailInput.classList.add("error");
  }

  function hideError() {
    errorBox.textContent = "";
    errorBox.classList.remove("show");
    emailInput.classList.remove("error");
  }
});

(async function initHomeFilters() {
  const catEl = document.getElementById("filterCat");
  const brandEl = document.getElementById("filterBrand");
  const rangeEl = document.getElementById("priceRange");
  const priceValue = document.getElementById("priceValue");
  const minusBtn = document.getElementById("priceMinus");
  const plusBtn = document.getElementById("pricePlus");
  const clearBtn = document.getElementById("clearFilters");
  const resultsBox = document.getElementById("filterResults");

  if (
    !catEl ||
    !brandEl ||
    !rangeEl ||
    !priceValue ||
    !minusBtn ||
    !plusBtn ||
    !clearBtn ||
    !resultsBox
  )
    return;

  const PAGES = [
    "tshirts.html",
    "shirts.html",
    "pants.html",
    "jackets.html",
    "shoes.html",
    "accessories.html",
  ];
  const KEY = "zkm_catalog_v3";

  const parsePrice = (s) => {
    const n = Number(String(s).replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    }[m]));
  }

  function uniqByName(items) {
    const seen = new Set();
    return items.filter((p) => {
      const k = (p.name || "").toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  async function buildCatalog() {
    const cached = localStorage.getItem(KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch {}
    }

    const out = [];
    for (const page of PAGES) {
      try {
        const res = await fetch(page, { cache: "no-store" });
        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, "text/html");

        doc.querySelectorAll(".product-card").forEach((card) => {
          const name = card.dataset.name || "";
          const priceRaw = card.dataset.price || "";
          const price = parsePrice(priceRaw);
          const status = card.dataset.status || "";
          const desc = card.dataset.desc || "";
          const img =
            card.dataset.img || card.querySelector("img")?.getAttribute("src") || "";
          const category = (card.dataset.category || page.replace(".html", "")).toLowerCase();
          const brand = (card.dataset.brand || "").toLowerCase();

          out.push({
            name,
            price,
            priceRaw,
            status,
            desc,
            img,
            category,
            brand,
            page,
          });
        });
      } catch {}
    }

    const catalog = uniqByName(out);
    localStorage.setItem(KEY, JSON.stringify(catalog));
    return catalog;
  }

  const catalog = await buildCatalog();

  // ===== Setup range min/max from real data
  const prices = catalog.map((p) => p.price).filter((n) => Number.isFinite(n));
  const minP = Math.min(...prices, 0);
  const maxP = Math.max(...prices, 999);

  rangeEl.min = String(minP);
  rangeEl.max = String(maxP);
  rangeEl.value = String(50);

  // ===== Fill brands automatically
  const brands = Array.from(new Set(catalog.map((p) => p.brand).filter(Boolean))).sort();
  // reset options
  brandEl.innerHTML =
    `<option value="all">All</option>` +
    brands
      .map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b.toUpperCase())}</option>`)
      .join("");

  function renderResults(list) {
    if (!list.length) {
      resultsBox.innerHTML = `<div class="fr-empty">No items match your filters.</div>`;
      resultsBox.hidden = false;
      return;
    }

    // نعرض 8 فقط (زي امازون)
    const view = list.slice(0, 8);
    resultsBox.innerHTML = view
      .map(
        (p) => `
      <div class="fr-item" data-page="${escapeHtml(p.page)}" data-name="${escapeHtml(p.name)}">
        <img class="fr-thumb" src="${escapeHtml(p.img)}" alt="" loading="lazy">
        <div class="fr-text">
          <div class="fr-name">${escapeHtml(p.name)}</div>
          <div class="fr-sub">
            <span>${escapeHtml(p.category || "")}</span>
            <span>${escapeHtml(p.priceRaw || ("$" + p.price))}</span>
          </div>
        </div>
      </div>
    `
      )
      .join("");

    // Add fade-in class to dynamically created filter result images
    resultsBox.querySelectorAll(".fr-thumb").forEach((img) => {
      if (img.complete) {
        img.classList.add("multimedia-fade-in");
      } else {
        img.addEventListener("load", () => {
          img.classList.add("multimedia-fade-in");
        });
        img.addEventListener("error", () => {
          img.classList.add("multimedia-fade-in"); // Show even if error
        });
      }
    });

    resultsBox.hidden = false;

    resultsBox.querySelectorAll(".fr-item").forEach((row) => {
      row.addEventListener("click", () => {
        const page = row.getAttribute("data-page");
        const name = row.getAttribute("data-name");
        if (!page || !name) return;
        // SECURITY FIX: Validate page URL before navigation
        const allowedPages = ["tshirts.html", "shirts.html", "pants.html", "jackets.html", "shoes.html", "accessories.html", "index.html"];
        if (!allowedPages.includes(page)) {
          console.warn("Invalid page navigation attempt:", page);
          return;
        }
        window.location.href = `${page}?q=${encodeURIComponent(name)}`;
      });
    });
  }

  function applyFilters() {
    const c = catEl.value;
    const b = brandEl.value;
    const maxPrice = Number(rangeEl.value);

    priceValue.textContent = `$${minP} — $${maxPrice}`;

    const filtered = catalog.filter((p) => {
      const okCat = c === "all" || p.category === c;
      const okBrand = b === "all" || p.brand === b;
      const okPrice = p.price <= maxPrice;
      return okCat && okBrand && okPrice;
    });

    // ✅ يفلتر كمان عناصر الصفحة الحالية (السلايدر/الـ grid لو موجود)
    document.querySelectorAll(".product-card").forEach((card) => {
      if (card.classList.contains("slider-card")) return;
      const cc = (
        card.dataset.category ||
        location.pathname.split("/").pop().replace(".html", "")
      )
        .trim()
        .toLowerCase();
      const bb = (card.dataset.brand || "").trim().toLowerCase();
      const pp = parsePrice(card.dataset.price || "");
      const okCat = c === "all" || cc === c;
      const okBrand = b === "all" || bb === b;
      const okPrice = pp <= maxPrice;
      card.style.display = okCat && okBrand && okPrice ? "" : "none";
    });

    renderResults(filtered);
  }

  // + / − controls (step)
  const step = 1;
  minusBtn.addEventListener("click", () => {
    rangeEl.value = String(
      Math.max(Number(rangeEl.min), Number(rangeEl.value) - step)
    );
    applyFilters();
  });
  plusBtn.addEventListener("click", () => {
    rangeEl.value = String(
      Math.min(Number(rangeEl.max), Number(rangeEl.value) + step)
    );
    applyFilters();
  });

  rangeEl.addEventListener("input", applyFilters);
  catEl.addEventListener("change", applyFilters);
  brandEl.addEventListener("change", applyFilters);

  clearBtn.addEventListener("click", () => {
    catEl.value = "all";
    brandEl.value = "all";
    rangeEl.value = String(rangeEl.max);
    applyFilters();
  });

  // init
  applyFilters();
})();

const ft = document.getElementById("filterToggle"),
  fp = document.getElementById("filterPop");
if (ft && fp) {
  ft.onclick = () => {
    fp.hidden = !fp.hidden;
  };
  document.addEventListener("click", (e) => {
    if (!fp.hidden && !fp.contains(e.target) && e.target !== ft) {
      fp.hidden = true;
    }
  });
}
function updateStockUI(card) {
  const stock = Number(card.dataset.stock || 0);
  const stockEl = card.querySelector(".stock");

  if (!stockEl) return;

  if (stock > 0) {
    stockEl.textContent = `In Stock (${stock})`;
    stockEl.classList.remove("out");
    stockEl.classList.add("in");
  } else {
    stockEl.textContent = "Out of Stock";
    stockEl.classList.remove("in");
    stockEl.classList.add("out");
  }
}

// ===================================================================
// ✅ STOCK PATCH (ADDED ONLY — no deletions)
// - Every time you add to cart, stock decreases by 1
// - When stock reaches 0 -> Out of Stock + cannot add anymore
// - Works for grid + slider clones (same data-name)
// ===================================================================

// Keep original function reference (no removal)
const __addToCart_original = addToCart;

// Find all cards by name (grid + slider)
// SECURITY FIX: Better escaping for CSS selector
function __getCardsByName(name) {
  if (!name || typeof name !== 'string') return [];
  // Escape special CSS selector characters
  const safe = String(name)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
  try {
    return Array.from(document.querySelectorAll(`.product-card[data-name="${safe}"]`));
  } catch (e) {
    console.warn("Invalid selector:", e);
    return [];
  }
}

// Prefer real product cards (non-slider) as source of truth
function __getPrimaryCardByName(name) {
  const cards = __getCardsByName(name);
  const real = cards.find((c) => !c.classList.contains("slider-card"));
  return real || cards[0] || null;
}

// Apply UI update to all matching cards
function __syncAllCardsUIByName(name) {
  __getCardsByName(name).forEach((c) => updateStockUI(c));
}

// Compute status text from stock
function __statusTextFromCard(card) {
  const stock = Number(card?.dataset?.stock || 0);
  if (stock > 0) return `In Stock (${stock})`;
  return "Out of Stock";
}

// Patch openPV status display if data-status was removed (no deletions, just override at runtime)
(function __patchOpenPVStatus() {
  if (typeof openPV !== "function") return;

  const __openPV_original = openPV;

  // overwrite reference safely
  window.openPV = openPV = function (card) {
    __openPV_original(card);

    // After original fills modal, fix status based on data-stock if present
    try {
      if (!pvStatus) return;
      const stock = Number(card?.dataset?.stock || 0);
      pvStatus.textContent = stock > 0 ? `In Stock (${stock})` : "Out of Stock";

      // also prevent add button if out
      if (pvAddBtn) {
        pvAddBtn.disabled = stock <= 0;
      }
    } catch {}
  };
})();

// Patch addToCart without deleting original logic
addToCart = function (name, priceTextOrNumber) {
  // 1) Check stock before allowing add
  const primary = __getPrimaryCardByName(name);
  if (primary && primary.dataset && "stock" in primary.dataset) {
    const stock = Number(primary.dataset.stock || 0);
    if (stock <= 0) {
      // ensure UI is correct (Out of Stock)
      __syncAllCardsUIByName(name);
      return; // block adding
    }
  }

  // 2) Run original cart logic unchanged
  __addToCart_original(name, priceTextOrNumber);

  // 3) Decrease stock by 1 (only if we have stock data)
  if (primary && primary.dataset && "stock" in primary.dataset) {
    const prev = Number(primary.dataset.stock || 0);
    const next = Math.max(0, prev - 1);
    primary.dataset.stock = String(next);

    // reflect on all matching cards (grid + slider)
    __getCardsByName(name).forEach((c) => {
      if (c === primary) return;
      if (c.dataset && "stock" in c.dataset) c.dataset.stock = String(next);
    });

    __syncAllCardsUIByName(name);

    // if modal is open for same product, update it too
    try {
      if (pvModal && pvModal.classList.contains("show")) {
        if (pvName && String(pvName.textContent || "") === String(name || "")) {
          if (pvStatus) pvStatus.textContent = next > 0 ? `In Stock (${next})` : "Out of Stock";
          if (pvAddBtn) pvAddBtn.disabled = next <= 0;
        }
      }
    } catch {}
  }
};

// keep window export consistent (no removal)
window.addToCart = addToCart;

// Init: ensure all product cards show correct stock label on load (if data-stock exists)
(function __initStockUI() {
  document.querySelectorAll(".product-card").forEach((card) => {
    if (card.dataset && "stock" in card.dataset) updateStockUI(card);
  });
})();
// ===================================================================
// ✅ STOCK PATCH v2 (ADD THIS AT VERY END OF FILE)
// - Cart (+) decreases stock
// - Cart (-) restores stock
// - Cart (Remove) restores stock by removed qty
// - Prevents adding beyond available stock (no infinite add)
// ===================================================================

// Keep originals (NO deletions)
const __increaseQtyByName_original = increaseQtyByName;
const __decreaseQtyByName_original = decreaseQtyByName;
const __removeFromCartByName_original = removeFromCartByName;

// helper: get primary (grid) product card by name
// SECURITY FIX: Better escaping for CSS selector
function __getPrimaryCardByName_v2(name) {
  if (!name || typeof name !== 'string') return null;
  const safe = String(name)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
  try {
    const cards = Array.from(document.querySelectorAll(`.product-card[data-name="${safe}"]`));
    const real = cards.find((c) => !c.classList.contains("slider-card"));
    return real || cards[0] || null;
  } catch (e) {
    console.warn("Invalid selector:", e);
    return null;
  }
}

// helper: sync stock to all cards (grid + slider clones)
// SECURITY FIX: Better escaping for CSS selector
function __setStockForAllCardsByName_v2(name, stock) {
  if (!name || typeof name !== 'string') return;
  const safe = String(name)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
  try {
    document.querySelectorAll(`.product-card[data-name="${safe}"]`).forEach((c) => {
      if (c.dataset && "stock" in c.dataset) c.dataset.stock = String(stock);
      if (typeof updateStockUI === "function") updateStockUI(c);
    });
  } catch (e) {
    console.warn("Invalid selector:", e);
  }

  // update modal if open
  try {
    if (pvModal && pvModal.classList.contains("show")) {
      if (pvName && String(pvName.textContent || "") === String(name || "")) {
        if (pvStatus) pvStatus.textContent = stock > 0 ? `In Stock (${stock})` : "Out of Stock";
        if (pvAddBtn) pvAddBtn.disabled = stock <= 0;
      }
    }
  } catch {}
}

// helper: get current stock
function __getStock_v2(card) {
  if (!card || !card.dataset || !("stock" in card.dataset)) return null;
  const n = Number(card.dataset.stock || 0);
  return Number.isFinite(n) ? n : 0;
}

// =====================
// Patch increase (+)
// =====================
increaseQtyByName = function (name) {
  const primary = __getPrimaryCardByName_v2(name);
  const stock = __getStock_v2(primary);

  // if stock tracking exists, enforce it
  if (stock !== null) {
    if (stock <= 0) {
      __setStockForAllCardsByName_v2(name, 0);
      return; // block infinite add
    }
  }

  // run original logic unchanged
  __increaseQtyByName_original(name);

  // decrease stock by 1
  if (stock !== null) {
    const next = Math.max(0, stock - 1);
    __setStockForAllCardsByName_v2(name, next);
  }
};

// =====================
// Patch decrease (-)
// =====================
decreaseQtyByName = function (name) {
  // capture BEFORE qty to know if something actually decreased
  const beforeItem = cart.find((i) => i.name === name);
  const beforeQty = beforeItem ? beforeItem.qty : 0;

  __decreaseQtyByName_original(name);

  // capture AFTER
  const afterItem = cart.find((i) => i.name === name);
  const afterQty = afterItem ? afterItem.qty : 0;

  // If qty reduced by 1 (or removed), restore 1 stock
  if (beforeQty > afterQty) {
    const primary = __getPrimaryCardByName_v2(name);
    const stock = __getStock_v2(primary);
    if (stock !== null) {
      __setStockForAllCardsByName_v2(name, stock + 1);
    }
  }
};

// =====================
// Patch remove (Remove)
// =====================
removeFromCartByName = function (name) {
  // capture qty removed
  const item = cart.find((i) => i.name === name);
  const removedQty = item ? item.qty : 0;

  __removeFromCartByName_original(name);

  if (removedQty > 0) {
    const primary = __getPrimaryCardByName_v2(name);
    const stock = __getStock_v2(primary);
    if (stock !== null) {
      __setStockForAllCardsByName_v2(name, stock + removedQty);
    }
  }
};

// keep exports consistent
window.increaseQtyByName = increaseQtyByName;
window.decreaseQtyByName = decreaseQtyByName;
window.removeFromCartByName = removeFromCartByName;



// ADD THIS (paste at the VERY END of script.js)
// =========================
// CHECKOUT MODAL PATCH (ADD-ONLY)
// =========================
(function initCheckoutModalPatch() {
  // ADD ONLY: inject checkout template safely (prevents DOM break from pasted HTML)
(function mountCheckoutTemplate() {
  if (document.getElementById("checkoutModal")) return; // already mounted
  const tpl = document.getElementById("checkoutTemplate");
  if (!tpl) return;
  document.body.appendChild(tpl.content.cloneNode(true));
})();

  const checkoutBtn = document.querySelector(".checkout-btn");
  const modal = document.getElementById("checkoutModal");
  const backdrop = document.getElementById("checkoutBackdrop");
  const closeBtn = document.getElementById("checkoutClose");
  const cancelBtn = document.getElementById("coCancel");
  const form = document.getElementById("checkoutForm");
  const toast = document.getElementById("checkoutToast");

  const summaryList = document.getElementById("coSummaryList");
  const totalItemsEl = document.getElementById("coTotalItems");
  const totalPriceEl = document.getElementById("coTotalPrice");

  if (!checkoutBtn || !modal || !backdrop || !form) return;

  let lastActive = null;

  function setHidden(el, hidden) {
    if (!el) return;
    el.hidden = !!hidden;
  }

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg || "✅ Order placed successfully";
    setHidden(toast, false);
    requestAnimationFrame(() => toast.classList.add("show"));
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => setHidden(toast, true), 240);
    }, 2200);
  }

  function getFocusable(container) {
    if (!container) return [];
    const selectors = [
      "a[href]",
      "button:not([disabled])",
      "input:not([disabled])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      "[tabindex]:not([tabindex='-1'])",
    ];
    return Array.from(container.querySelectorAll(selectors.join(","))).filter(
      (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)
    );
  }

  function trapFocus(e) {
    if (e.key !== "Tab") return;
    const focusables = getFocusable(modal);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
   // ADD ONLY: empty-cart warning toast
function showEmptyCartWarning() {
  const toast = document.createElement("div");
  toast.className = "checkout-toast warning";
  toast.textContent = " Your cart is empty ⚠️";

  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  }, 2200);
}

  function openCheckout() {
    if (typeof cart === "undefined" || !Array.isArray(cart) || cart.length === 0) {
      showEmptyCartWarning();
      return;
    }

    lastActive = document.activeElement;

    setHidden(backdrop, false);
    setHidden(modal, false);

    requestAnimationFrame(() => {
      backdrop.classList.add("show");
      modal.classList.add("show");
      modal.setAttribute("aria-hidden", "false");
    });

    renderOrderSummary();
    clearErrors();
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("keydown", trapFocus, true);

    const focusables = getFocusable(modal);
    (focusables[0] || modal).focus?.();
  }

  function closeCheckout() {
    modal.classList.remove("show");
    backdrop.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");

    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("keydown", trapFocus, true);

    setTimeout(() => {
      setHidden(modal, true);
      setHidden(backdrop, true);
      if (lastActive && typeof lastActive.focus === "function") lastActive.focus();
      lastActive = null;
    }, 220);
  }

  function onKeydown(e) {
    if (e.key === "Escape") closeCheckout();
  }

  function clickOutsideToClose(e) {
    if (e.target === backdrop) closeCheckout();
  }

 function renderOrderSummary() {
  if (!summaryList || !totalItemsEl || !totalPriceEl) return;
  if (typeof cart === "undefined" || !Array.isArray(cart)) return;

  summaryList.innerHTML = "";

  let count = 0;
  let total = 0; // subtotal = sum(price * qty)

  cart.forEach((item) => {
    const qty = Number(item.qty || 0);
    const price = Number(item.price || 0);

    if (qty <= 0) return;

    count += qty;
    total += price * qty;

    // SECURITY FIX: Use createElement and textContent to prevent XSS
    const row = document.createElement("div");
    row.className = "co-item";
    
    const nameDiv = document.createElement("div");
    nameDiv.className = "co-name";
    nameDiv.textContent = item.name || "";
    row.appendChild(nameDiv);
    
    const qtyDiv = document.createElement("div");
    qtyDiv.className = "co-qty";
    qtyDiv.textContent = `× ${qty}`;
    row.appendChild(qtyDiv);
    
    summaryList.appendChild(row);
  });

  // ===== Invoice / Summary (SAME LOGIC AS CART) =====
  const subtotal = total; // مجموع (price * qty)
  const taxRate = 0.08;
  const tax = Math.round(subtotal * taxRate * 100) / 100;

  const shipping = subtotal >= 60 ? 0 : subtotal > 0 ? 5 : 0;
  const grandTotal =
    Math.round((subtotal + tax + shipping) * 100) / 100;

  // Update totals in checkout modal
  totalItemsEl.textContent = count;
  totalPriceEl.textContent = `$${grandTotal.toFixed(2)}`;

  // Optional: expose for reuse (analytics / confirmation)
  window.cartGrandTotal = grandTotal;
}


  function errBox(forId) {
    return form.querySelector(`[data-err-for="${forId}"]`);
  }

  function setError(inputId, msg) {
    const input = document.getElementById(inputId);
    const box = errBox(inputId);
    if (input) input.classList.add("is-invalid");
    if (box) box.textContent = msg || "";
  }

  function clearErrors() {
    form.querySelectorAll(".field-error").forEach((b) => (b.textContent = ""));
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    const payBox = errBox("coPayment");
    if (payBox) payBox.textContent = "";
  }

  function getPaymentValue() {
    const chosen = form.querySelector('input[name="payment"]:checked');
    return chosen ? chosen.value : "";
  }

  function validateCheckout() {
    clearErrors();

    const fullName = String(document.getElementById("coFullName")?.value || "").trim();
    const phone = String(document.getElementById("coPhone")?.value || "").trim();
    const city = String(document.getElementById("coCity")?.value || "").trim();
    const street = String(document.getElementById("coStreet")?.value || "").trim();
    const building = String(document.getElementById("coBuilding")?.value || "").trim();
    const address = String(document.getElementById("coAddress")?.value || "").trim();
    const payment = getPaymentValue();

    let ok = true;

    if (!fullName) { setError("coFullName", "Full name is required."); ok = false; }
    if (!phone) { setError("coPhone", "Phone number is required."); ok = false; }
    if (phone && !/^\d+$/.test(phone)) { setError("coPhone", "Phone must be numeric."); ok = false; }
    if (phone && (phone.length < 9 || phone.length > 14)) { setError("coPhone", "Phone length must be 9–14 digits."); ok = false; }

    if (!city) { setError("coCity", "City is required."); ok = false; }
    if (!street) { setError("coStreet", "Street is required."); ok = false; }
    if (!building) { setError("coBuilding", "Building number is required."); ok = false; }
    if (!address) { setError("coAddress", "Full address is required."); ok = false; }

    if (!payment) {
      const payBox = errBox("coPayment");
      if (payBox) payBox.textContent = "Please select a payment method.";
      ok = false;
    }

    if (typeof cart === "undefined" || !Array.isArray(cart) || cart.length === 0) {
      ok = false;
      showToast("⚠️ Cart is empty");
      closeCheckout();
    }

    if (!ok) {
      const firstInvalid = form.querySelector(".is-invalid") || form.querySelector('[data-err-for="coPayment"]:not(:empty)');
      const focusTarget = firstInvalid?.id ? document.getElementById(firstInvalid.id) : form.querySelector(".is-invalid") || form.querySelector('input[name="payment"]');
      focusTarget?.focus?.();
    }

    return ok;
  }

  // CRITICAL: purchase clear MUST NOT RESTOCK
  function clearCartAfterPurchase() {
    if (typeof cart === "undefined") return;
    cart = [];
    try {
      localStorage.setItem("zkm_cart", JSON.stringify(cart));
    } catch {}

    if (typeof updateCart === "function") updateCart();
  }

  // keep summary synced with current cart state
  if (typeof updateCart === "function" && !updateCart.__checkoutWrapped) {
    const __updateCartOriginal = updateCart;
    updateCart = function () {
      __updateCartOriginal();
      try {
        if (!modal.hidden && modal.classList.contains("show")) renderOrderSummary();
      } catch {}
    };
    updateCart.__checkoutWrapped = true;
    window.updateCart = updateCart;
  }

  checkoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    openCheckout();
  });

  if (closeBtn) closeBtn.addEventListener("click", closeCheckout);
  if (cancelBtn) cancelBtn.addEventListener("click", closeCheckout);
  backdrop.addEventListener("click", clickOutsideToClose);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateCheckout()) return;

    clearCartAfterPurchase();
    closeCheckout();
    showToast("✅ Order placed successfully");
  });
})();
