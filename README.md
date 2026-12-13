# 🛒 CartKart – Shopping Cart

CartKart is a dynamic shopping cart web app. Users can browse products, add or remove items, change quantities and watch the total price update automatically. It is built with plain HTML, CSS and JavaScript – no frameworks or libraries.

## Features

- Product grid with search, category filter and sorting (price, name)
- Add to cart, remove items, increase / decrease quantity (1–10 per product)
- Automatic calculation of subtotal, discount, shipping, tax and **total**
- Promo codes: `SAVE10` (10% off) and `FREESHIP` (free shipping)
- Free shipping over $50, with a hint showing how much more to add
- Cart badge with item count and "In cart" label on products
- Slide-in cart drawer (works on desktop and mobile), closes with the ✕ button, overlay click or **Esc**
- Demo checkout with an order confirmation message
- Cart is saved in `localStorage`, so it survives a page refresh
- Prices stored in cents to avoid floating-point rounding errors
- Empty-cart and no-results messages
- Responsive layout (4 → 3 → 2 columns) and keyboard accessible

## Technologies

- HTML5
- CSS3 (Grid, Flexbox, CSS variables, media queries)
- JavaScript (DOM manipulation, event delegation, `Intl.NumberFormat`, `localStorage`)

## Project Structure

```
ShoppingCart/
├── index.html
├── style.css
├── script.js
└── README.md
```

## How It Works

- `PRODUCTS` in `script.js` holds the product list (name, category, price in cents, emoji).
- The cart is an object like `{ "1": 2, "4": 1 }` (product id → quantity).
- `calculateTotals()` computes subtotal → discount → shipping → tax → total.
- `renderCart()` redraws the cart and saves it every time something changes.

### Customize

Edit the settings at the top of `script.js`: `CURRENCY` (e.g. `"INR"`), `TAX_RATE`, `FREE_SHIPPING_FROM`, `SHIPPING_FEE`, `MAX_QTY`, `PROMO_CODES` and the `PRODUCTS` list.

## Run Locally

1. Download or clone the project.
2. Open `index.html` in any modern browser (or use VS Code Live Server).

## Deploy to GitHub Pages

1. Create a new GitHub repository (e.g. `shopping-cart`).
2. Upload the four project files to the repository root, or push with Git:
   ```bash
   git init
   git add .
   git commit -m "Add CartKart shopping cart"
   git branch -M main
   git remote add origin https://github.com/<your-username>/shopping-cart.git
   git push -u origin main
   ```
3. Open **Settings → Pages**.
4. Set **Source** to **Deploy from a branch**, choose **main** and **/ (root)**, then **Save**.
5. After a minute or two the site is live at `https://<your-username>.github.io/shopping-cart/`.
