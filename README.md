# WishList Web Application



A clean, responsive web application for creating and managing personal wishlists with priority tagging and real-time budget tracking.



## ✨ Features

- **Add Items:** Quickly add new wishes with a title, price, and priority level.

- **Wishlist Cards:** Structured card layout displaying item details and priority tags.

- **Budget Tracking:** Automatic real-time calculation of the total cost of all desired items.

- **Responsive Design:** Adapts smoothly to desktop and mobile screens.



## 🛠️ Tech Stack

- **HTML5** — semantic page structure

- **CSS3** — modular styling and responsive layout

- **Vanilla JavaScript** — DOM manipulation, item management, and cost calculation



## 🚀 Getting Started

1. Clone the repository: `git clone [https://github.com/matematik1/WishList-web.git](https://github.com/matematik1/WishList-web.git)`

2. Open `index.html` in any modern web browser.



## 📌 Status

*Responsive layout implemented — mobile, tablet, and desktop layouts are supported.*

## 🔒 Security review

- **XSS via `innerHTML`:** every `innerHTML` in the project only clears a container (`= ''`). User and API text is inserted with `textContent` or Vue `{{ }}`, which escape HTML. Checked with `<img src=x onerror="alert('XSS')">` as a title: it is shown as plain text, no script runs.
- **Found and fixed (wish `url`):** the link field accepted `javascript:alert(1)` and put it into `href`. Now `safeUrl()` allows only `http:` and `https:` links. The form rejects other schemes, and old saved records with a bad link are rendered without the link.
- **Storage:** `localStorage` and IndexedDB hold only wishes (title, price, link, priority, purchased, saved amount). No passwords, tokens or personal data are stored.
- **Secrets:** no keys or passwords in the code. The Node server only serves `index.html`, `script.js`, `css/` and `js/`.
- **HTTPS:** localhost works over HTTP for development. For the final publication use a host with HTTPS by default (GitHub Pages, Netlify or Vercel).

