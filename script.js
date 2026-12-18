const DEFAULT_PRODUCTS = [
  { id: 1, name: "Laptop", price: 1000, category: "Electronics", stock: 5 },
  { id: 2, name: "Headphones", price: 200, category: "Electronics", stock: 15 },
  { id: 3, name: "T-shirt", price: 20, category: "Apparel", stock: 0 },
];

const PROD_STORAGE_KEY = "b101";
const CART_STORAGE_KEY = "B101Cart";

const renderProdsListElmt = document.querySelector("#renderProdsList");
const prodNameElmt = document.querySelector("#prodName");
const prodCategoryElmt = document.querySelector("#prodCategory");
const prodPriceElmt = document.querySelector("#prodPrice");
const prodStockElmt = document.querySelector("#prodStock");
const btnAddEditElmt = document.querySelector("#btnAddEdit");
const btnCancelEditElmt = document.querySelector("#btnCancelEdit");
const searchInputElmt = document.querySelector("#searchInput");
const categoryFilterElmt = document.querySelector("#categoryFilter");
const renderCartElmt = document.querySelector("#renderCart");
const cartAmtElmt = document.querySelector("#cartAmt");
const cartLengthElmt = document.querySelector("#cartLength");
const orderAlertElmt = document.querySelector("#orderAlert");

let editingId = null;

function saveProdToLocal(products) {
  localStorage.setItem(PROD_STORAGE_KEY, JSON.stringify(products));
}

function getProdFromLocal() {
  try {
    const data = JSON.parse(localStorage.getItem(PROD_STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveCartToLocal(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function getCartFromLocal() {
  try {
    const data = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function updateCartBadge() {
  if (!cartLengthElmt) return;
  const cart = getCartFromLocal();
  const totalItems = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0,
  );
  cartLengthElmt.textContent = totalItems;
}

function populateCategoryFilter(products) {
  if (!categoryFilterElmt) return;
  const currentValue = categoryFilterElmt.value || "ALL";
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];

  categoryFilterElmt.innerHTML =
    `<option value="ALL">All Categories</option>` +
    categories
      .map(
        (cat) =>
          `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`,
      )
      .join("");

  if (categories.includes(currentValue)) {
    categoryFilterElmt.value = currentValue;
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function getFilteredProducts() {
  const products = getProdFromLocal();
  const query = (searchInputElmt?.value || "").trim().toLowerCase();
  const selectedCategory = categoryFilterElmt?.value || "ALL";

  return products.filter((prod) => {
    const matchesName = prod.name.toLowerCase().includes(query);
    const matchesCategory =
      selectedCategory === "ALL" || prod.category === selectedCategory;
    return matchesName && matchesCategory;
  });
}

function renderProducts(products = getFilteredProducts()) {
  if (!renderProdsListElmt) return;

  populateCategoryFilter(getProdFromLocal());

  if (products.length === 0) {
    renderProdsListElmt.innerHTML = `
            <div class="col-12 text-center py-5">
                <p class="text-muted fs-5 mb-0">No matching products found.</p>
            </div>
        `;
    return;
  }

  renderProdsListElmt.innerHTML = products
    .map((pro) => {
      const inStock = Number(pro.stock) > 0;
      return `
            <div class="col-sm-6 col-md-4">
                <div class="card h-100 shadow-sm">
                    <div class="card-body d-flex flex-column justify-content-between">
                        <div>
                            <span class="badge bg-secondary mb-2">${escapeHtml(pro.category)}</span>
                            <h5 class="card-title fw-bold">${escapeHtml(pro.name)}</h5>
                            <p class="card-text fs-5 text-danger fw-semibold mb-1">₹ ${Number(pro.price).toFixed(2)}</p>
                            <p class="small ${inStock ? "text-success" : "text-danger"} fw-medium">
                                ${inStock ? `In Stock (${pro.stock} available)` : "Out of Stock"}
                            </p>
                        </div>
                        <div class="d-flex flex-wrap gap-2 mt-3">
                            <button type="button" class="btn btn-sm btn-outline-dark" onclick="editProdInfo(${pro.id})">Edit</button>
                            <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteProduct(${pro.id})">Delete</button>
                            <button type="button" class="btn btn-sm btn-danger ms-auto" ${inStock ? "" : "disabled"} onclick="addToCart(${pro.id})">
                                ${inStock ? "Add to Cart" : "Sold Out"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    })
    .join("");
}

function resetForm() {
  if (!prodNameElmt) return;
  prodNameElmt.value = "";
  prodCategoryElmt.value = "";
  prodPriceElmt.value = "";
  prodStockElmt.value = "";
  editingId = null;
  btnAddEditElmt.textContent = "Add New Product";
  btnCancelEditElmt?.classList.add("d-none");
}

function addOrEditProduct() {
  const name = prodNameElmt.value.trim();
  const category = prodCategoryElmt.value.trim();
  const price = Number(prodPriceElmt.value);
  const stock = Number(prodStockElmt.value);

  if (!name || !category) {
    alert("Please enter both product name and category.");
    return;
  }
  if (Number.isNaN(price) || price <= 0) {
    alert("Please enter a valid price greater than 0.");
    return;
  }
  if (Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
    alert("Please enter a valid whole number (0 or more) for stock.");
    return;
  }

  const products = getProdFromLocal();

  if (editingId === null) {
    products.push({
      id: Date.now(),
      name,
      category,
      price,
      stock,
    });
  } else {
    const index = products.findIndex((p) => p.id === editingId);
    if (index !== -1) {
      products[index] = {
        id: editingId,
        name,
        category,
        price,
        stock,
      };
    }
  }

  saveProdToLocal(products);
  resetForm();
  renderProducts();
}

function editProdInfo(id) {
  const products = getProdFromLocal();
  const product = products.find((p) => p.id === id);

  if (!product) {
    alert("Product not found.");
    return;
  }

  editingId = product.id;
  prodNameElmt.value = product.name;
  prodCategoryElmt.value = product.category;
  prodPriceElmt.value = product.price;
  prodStockElmt.value = product.stock;
  btnAddEditElmt.textContent = "Update Product";
  btnCancelEditElmt?.classList.remove("d-none");
  prodNameElmt.focus();
}

function deleteProduct(id) {
  const products = getProdFromLocal();
  const index = products.findIndex((p) => p.id === id);

  if (index === -1) {
    alert("Product not found.");
    return;
  }

  if (!confirm(`Delete "${products[index].name}"?`)) return;

  products.splice(index, 1);
  saveProdToLocal(products);

  if (editingId === id) {
    resetForm();
  }

  renderProducts();
}

function addToCart(id) {
  const products = getProdFromLocal();
  const product = products.find((p) => p.id === id);

  if (!product || Number(product.stock) <= 0) {
    alert("This product is currently out of stock.");
    return;
  }

  const cart = getCartFromLocal();
  const existingIndex = cart.findIndex((item) => item.prodID === id);
  const currentQty = existingIndex !== -1 ? cart[existingIndex].quantity : 0;

  if (currentQty + 1 > Number(product.stock)) {
    alert(`Only ${product.stock} unit(s) available in stock.`);
    return;
  }

  if (existingIndex === -1) {
    cart.push({
      prodID: product.id,
      prodName: product.name,
      prodPrice: Number(product.price),
      quantity: 1,
    });
  } else {
    cart[existingIndex].quantity += 1;
  }

  saveCartToLocal(cart);
  updateCartBadge();
}

function renderCart() {
  if (!renderCartElmt || !cartAmtElmt) return;

  const cart = getCartFromLocal();

  if (cart.length === 0) {
    renderCartElmt.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5">
                    <p class="text-muted fs-5">Your Cart is Empty</p>
                    <a href="./index.html" class="btn btn-danger">SHOP NOW</a>
                </td>
            </tr>
        `;
    cartAmtElmt.innerHTML = `
            <h5 class="fw-bold mb-2">Price Summary</h5>
            <p class="text-muted mb-0">Add items to see your total.</p>
        `;
    updateCartBadge();
    return;
  }

  renderCartElmt.innerHTML = cart
    .map((item, idx) => {
      const lineTotal = Number(item.prodPrice) * Number(item.quantity);
      return `
            <tr>
                <th scope="row">${idx + 1}</th>
                <td>${escapeHtml(item.prodName)}</td>
                <td>₹ ${Number(item.prodPrice).toFixed(2)}</td>
                <td>
                    <button type="button" class="btn btn-sm btn-outline-danger" onclick="decreaseQuantity(${item.prodID})">-</button>
                    <span class="mx-2 fw-semibold">${item.quantity}</span>
                    <button type="button" class="btn btn-sm btn-outline-danger" onclick="increaseQuantity(${item.prodID})">+</button>
                </td>
                <td class="fw-semibold">₹ ${lineTotal.toFixed(2)}</td>
            </tr>
        `;
    })
    .join("");

  const totalMRP = cart.reduce(
    (sum, item) => sum + Number(item.prodPrice) * Number(item.quantity),
    0,
  );
  const disPercent = 20;
  const disOnMRP = (totalMRP * disPercent) / 100;
  const platformFee = 100;
  const deliveryCharges = 100;
  const totalAmount =
    Math.max(0, totalMRP - disOnMRP) + platformFee + deliveryCharges;

  cartAmtElmt.innerHTML = `
        <h5 class="fw-bold mb-3">Order Summary</h5>
        <div class="d-flex justify-content-between mb-2">
            <span>Total MRP</span>
            <span>₹ ${totalMRP.toFixed(2)}</span>
        </div>
        <div class="d-flex justify-content-between mb-2 text-success">
            <span>Discount (${disPercent}%)</span>
            <span>- ₹ ${disOnMRP.toFixed(2)}</span>
        </div>
        <div class="d-flex justify-content-between mb-2">
            <span>Platform Fee</span>
            <span>₹ ${platformFee.toFixed(2)}</span>
        </div>
        <div class="d-flex justify-content-between mb-2">
            <span>Delivery Charges</span>
            <span>₹ ${deliveryCharges.toFixed(2)}</span>
        </div>
        <hr>
        <div class="d-flex justify-content-between fs-5 fw-bold mb-3">
            <span>Total Amount</span>
            <span class="text-danger">₹ ${totalAmount.toFixed(2)}</span>
        </div>
        <button type="button" class="btn btn-danger w-100" onclick="placeOrder(${totalAmount})">Place Order</button>
    `;

  updateCartBadge();
}

function increaseQuantity(id) {
  const cart = getCartFromLocal();
  const products = getProdFromLocal();
  const cartIndex = cart.findIndex((item) => item.prodID === id);
  if (cartIndex === -1) return;

  const product = products.find((p) => p.id === id);
  const maxStock = product ? Number(product.stock) : Infinity;

  if (cart[cartIndex].quantity + 1 > maxStock) {
    alert(`Cannot add more. Only ${maxStock} in stock.`);
    return;
  }

  cart[cartIndex].quantity += 1;
  saveCartToLocal(cart);
  renderCart();
}

function decreaseQuantity(id) {
  const cart = getCartFromLocal();
  const cartIndex = cart.findIndex((item) => item.prodID === id);
  if (cartIndex === -1) return;

  if (cart[cartIndex].quantity > 1) {
    cart[cartIndex].quantity -= 1;
  } else {
    cart.splice(cartIndex, 1);
  }

  saveCartToLocal(cart);
  renderCart();
}

function placeOrder(totalAmount) {
  const cart = getCartFromLocal();
  if (cart.length === 0) return;

  const products = getProdFromLocal();
  cart.forEach((item) => {
    const prodIndex = products.findIndex((p) => p.id === item.prodID);
    if (prodIndex !== -1) {
      products[prodIndex].stock = Math.max(
        0,
        Number(products[prodIndex].stock) - Number(item.quantity),
      );
    }
  });

  saveProdToLocal(products);
  saveCartToLocal([]);
  renderCart();

  if (orderAlertElmt) {
    orderAlertElmt.textContent = `Order placed successfully! Total paid: ₹ ${Number(totalAmount).toFixed(2)}.`;
    orderAlertElmt.classList.remove("d-none");
  }
}

if (btnAddEditElmt) {
  btnAddEditElmt.addEventListener("click", addOrEditProduct);
}
if (btnCancelEditElmt) {
  btnCancelEditElmt.addEventListener("click", resetForm);
}
if (searchInputElmt) {
  searchInputElmt.addEventListener("input", () => renderProducts());
}
if (categoryFilterElmt) {
  categoryFilterElmt.addEventListener("change", () => renderProducts());
}

window.addEventListener("DOMContentLoaded", () => {
  let products = getProdFromLocal();
  if (products.length === 0 && !localStorage.getItem(PROD_STORAGE_KEY)) {
    saveProdToLocal(DEFAULT_PRODUCTS);
    products = DEFAULT_PRODUCTS;
  }

  if (!localStorage.getItem(CART_STORAGE_KEY)) {
    saveCartToLocal([]);
  }

  if (renderProdsListElmt) {
    renderProducts(products);
  }

  if (renderCartElmt) {
    renderCart();
  } else {
    updateCartBadge();
  }
});
