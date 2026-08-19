const API_URL = "http://localhost:3000/api";

let token = localStorage.getItem("token");
let userRole = localStorage.getItem("role");
let userName = localStorage.getItem("name");

let cart = [];

// LOGIN
async function login() {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            email,
            password
        })
    });

    const data = await response.json();

    if (!response.ok) {
        document.getElementById("loginMessage").textContent =
            data.message;
        return;
    }

    token = data.token;
    userRole = data.role;
    userName = data.name;

    localStorage.setItem("token", token);
    localStorage.setItem("role", userRole);
    localStorage.setItem("name", userName);

    showStore();
}

// SHOW STORE
function showStore() {
    document.getElementById("loginSection").style.display = "none";
    document.getElementById("storeSection").style.display = "grid";

    document.getElementById("welcome").textContent =
        `Welcome, ${userName}`;

    if (userRole === "admin") {
        document.getElementById("adminSection").style.display = "block";
    }

    loadProducts();
}

// SHOW LOGIN
function showLogin() {
    document.getElementById("loginSection").style.display = "block";
    document.getElementById("storeSection").style.display = "none";
    document.getElementById("adminSection").style.display = "none";
}

// LOGOUT
function logout() {
    localStorage.clear();

    token = null;
    userRole = null;
    userName = null;
    cart = [];

    document.getElementById("welcome").textContent = "";

    showLogin();
}

// LOAD PRODUCTS
async function loadProducts() {
    const response = await fetch(`${API_URL}/products`);

    const products = await response.json();

    const productList = document.getElementById("productList");

    productList.innerHTML = "";

    products.forEach(product => {
        const productElement = document.createElement("div");

        productElement.className = "product";

        productElement.innerHTML = `
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <h3>₹${product.price}</h3>
            <button onclick="addToCart(${product.id})">
                Add to Cart
            </button>

            ${
                userRole === "admin"
                    ? `<button onclick="deleteProduct(${product.id})">
                        Delete
                       </button>`
                    : ""
            }
        `;

        productList.appendChild(productElement);
    });

    window.currentProducts = products;
}

// ADD TO CART
function addToCart(id) {
    const product = window.currentProducts.find(
        product => product.id === id
    );

    const existingItem = cart.find(
        item => item.id === id
    );

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    displayCart();
}

// DISPLAY CART
function displayCart() {
    const cartItems = document.getElementById("cartItems");

    cartItems.innerHTML = "";

    let total = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;

        const itemElement = document.createElement("div");

        itemElement.className = "cart-item";

        itemElement.innerHTML = `
            <b>${item.name}</b>
            <p>
                ₹${item.price} × ${item.quantity}
            </p>
        `;

        cartItems.appendChild(itemElement);
    });

    document.getElementById("total").textContent = total;
}

// CHECKOUT
async function checkout() {
    if (!token) {
        alert("Please login first");
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty");
        return;
    }

    const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            items: cart
        })
    });

    const data = await response.json();

    if (response.ok) {
        alert("Order placed successfully!");

        cart = [];

        displayCart();
    } else {
        alert(data.message);
    }
}

// ADD PRODUCT - ADMIN
async function addProduct() {
    const name =
        document.getElementById("productName").value;

    const price =
        document.getElementById("productPrice").value;

    const description =
        document.getElementById(
            "productDescription"
        ).value;

    const response = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
            name,
            price,
            description
        })
    });

    const data = await response.json();

    if (response.ok) {
        alert("Product added successfully!");

        document.getElementById("productName").value = "";
        document.getElementById("productPrice").value = "";
        document.getElementById("productDescription").value = "";

        loadProducts();
    } else {
        alert(data.message);
    }
}

// DELETE PRODUCT - ADMIN
async function deleteProduct(id) {
    const response = await fetch(
        `${API_URL}/products/${id}`,
        {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    if (response.ok) {
        alert("Product deleted successfully!");
        loadProducts();
    } else {
        alert(data.message);
    }
}

// LOAD ORDERS
async function loadOrders() {
    if (!token) {
        alert("Please login first");
        return;
    }

    const response = await fetch(`${API_URL}/orders`, {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const orders = await response.json();

    const orderList = document.getElementById("orderList");

    orderList.innerHTML = "";

    if (orders.length === 0) {
        orderList.innerHTML = "<p>No orders yet.</p>";
        return;
    }

    orders.forEach(order => {
        const orderElement = document.createElement("div");

        orderElement.className = "order";

        orderElement.innerHTML = `
            <h3>Order #${order.id}</h3>
            <p>Status: ${order.status}</p>
            <p>Total: ₹${order.total}</p>
        `;

        orderList.appendChild(orderElement);
    });
}

// AUTO LOGIN IF SESSION EXISTS
if (token && userName) {
    showStore();
}