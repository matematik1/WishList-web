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


## 🛡️ Server hardening and automated check

- **Paths:** the server decodes the URL inside `try/catch`; a malformed path such as `/%` gets `400` with a JSON error. The folder boundary is checked with `path.resolve` + `path.relative`, and the allow-list is applied to the normalized path, so `/css/..%2fserver%2fserver.js` is a `404`.
- **Headers on every response:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and a `Content-Security-Policy` with `default-src 'none'`. Scripts are allowed only from the app itself and `https://unpkg.com` (Vue, pinned to 3.5.48 with an `integrity` hash). Everything else (styles, images, fonts, `fetch`) is limited to the same origin; framing, `<base>` and plugins are blocked.
- **Known trade-off:** the CSP contains `'unsafe-eval'`, because Vue compiles the templates in the browser (`new Function`). Removing it would need precompiled templates and a build step.

### Automated check

```
cd server
npm test
```

`check.js` starts the server on a random free port and checks that:

1. every response (page, CSS, API, 400 and 404 errors) has the three security headers and a CSP without `*`;
2. service files (`server/*`, `.git`, `README.md`, a bare directory, `..` tricks in encoded form) return `404`;
3. malformed paths (`/%`, `/%E0%A4%A`, `/%00`) return `400` with JSON and the server stays alive;
4. normal requests (`/`, `/css/style.css`, `/api/wishes`) still return `200`.

The exit code is `0` when everything passes and `1` otherwise (also if the server fails to start), so the script can be used in CI.
