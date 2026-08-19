const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

const JWT_SECRET = "ecommerce_demo_secret";

// TEMPORARY USERS
const users = [
    {
        id: 1,
        name: "Admin",
        email: "admin@test.com",
        password: bcrypt.hashSync("admin123", 10),
        role: "admin"
    },
    {
        id: 2,
        name: "User",
        email: "user@test.com",
        password: bcrypt.hashSync("user123", 10),
        role: "user"
    }
];

// TEMPORARY PRODUCTS
let products = [
    {
        id: 1,
        name: "Wireless Headphones",
        price: 1999,
        description: "High quality wireless headphones"
    },
    {
        id: 2,
        name: "Smart Watch",
        price: 2999,
        description: "Modern smart watch with fitness tracking"
    },
    {
        id: 3,
        name: "Laptop Backpack",
        price: 1499,
        description: "Spacious backpack for laptops and daily use"
    },
    {
        id: 4,
        name: "Bluetooth Speaker",
        price: 999,
        description: "Portable wireless speaker"
    }
];

let orders = [];
let nextProductId = 5;
let nextOrderId = 1;

// AUTH MIDDLEWARE
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch (error) {
        res.status(403).json({
            message: "Invalid token"
        });
    }
}

// ADMIN MIDDLEWARE
function adminOnly(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Admin access required"
        });
    }

    next();
}

// LOGIN
app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;

    const user = users.find(user => user.email === email);

    if (!user) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    const passwordMatch = await bcrypt.compare(
        password,
        user.password
    );

    if (!passwordMatch) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    const token = jwt.sign(
        {
            userId: user.id,
            name: user.name,
            role: user.role
        },
        JWT_SECRET,
        { expiresIn: "1d" }
    );

    res.json({
        message: "Login successful",
        token,
        role: user.role,
        name: user.name
    });
});

// GET PRODUCTS
app.get("/api/products", (req, res) => {
    res.json(products);
});

// ADD PRODUCT - ADMIN ONLY
app.post(
    "/api/products",
    authenticateToken,
    adminOnly,
    (req, res) => {
        const { name, price, description } = req.body;

        if (!name || !price) {
            return res.status(400).json({
                message: "Product name and price are required"
            });
        }

        const product = {
            id: nextProductId++,
            name,
            price: Number(price),
            description: description || ""
        };

        products.push(product);

        res.status(201).json(product);
    }
);

// DELETE PRODUCT - ADMIN ONLY
app.delete(
    "/api/products/:id",
    authenticateToken,
    adminOnly,
    (req, res) => {
        const index = products.findIndex(
            product => product.id === Number(req.params.id)
        );

        if (index === -1) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        products.splice(index, 1);

        res.json({
            message: "Product deleted"
        });
    }
);

// CREATE ORDER / CHECKOUT
app.post(
    "/api/orders",
    authenticateToken,
    (req, res) => {
        const { items } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({
                message: "Cart is empty"
            });
        }

        const total = items.reduce(
            (sum, item) =>
                sum + item.price * item.quantity,
            0
        );

        const order = {
            id: nextOrderId++,
            userId: req.user.userId,
            items,
            total,
            status: "Placed"
        };

        orders.push(order);

        res.status(201).json({
            message: "Order placed successfully",
            order
        });
    }
);

// GET USER ORDERS
app.get(
    "/api/orders",
    authenticateToken,
    (req, res) => {
        if (req.user.role === "admin") {
            return res.json(orders);
        }

        const userOrders = orders.filter(
            order => order.userId === req.user.userId
        );

        res.json(userOrders);
    }
);

// SERVE FRONTEND
app.use(express.static(path.join(__dirname, "client")));

app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});