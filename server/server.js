// Простий сервер на вбудованому модулі http (без npm-залежностей).
// Робить дві речі: віддає дані через /api/wishes і роздає файли застосунку.
// Запуск: npm start (у теці server), потім відкрити http://localhost:3000

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');
const wishes = JSON.parse(fs.readFileSync(path.join(__dirname, 'wishes.json'), 'utf8'));

// Які файли застосунку можна віддавати (решта проєкту недоступна)
const PUBLIC_FILES = ['index.html', 'script.js'];
const PUBLIC_DIRS = ['css', 'js'];

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml'
};

// Політика безпеки: дозволені лише власні файли та Vue з unpkg.
// 'unsafe-eval' потрібен, бо Vue компілює шаблони в браузері (new Function)
const CSP = [
    "default-src 'none'",
    "script-src 'self' https://unpkg.com 'unsafe-eval'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'"
].join('; ');

// Заголовки безпеки для кожної відповіді сервера
function setSecurityHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', CSP);
    res.setHeader('Referrer-Policy', 'no-referrer');
}

// Відповідь у форматі JSON з потрібним кодом статусу
function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
}

// Віддає файл із теки застосунку; 400 для некоректного шляху, 404 якщо файлу немає або він не з дозволеного списку
function sendStatic(res, urlPath) {
    let requested;
    try {
        requested = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).slice(1);
    } catch (error) {
        // decodeURIComponent кидає помилку на шляхах типу /%
        return sendJson(res, 400, { error: 'Некоректний шлях' });
    }
    if (requested.includes('\0')) {
        return sendJson(res, 400, { error: 'Некоректний шлях' });
    }

    // Нормалізований шлях відносно ROOT: ".." всередині шляху вже враховано
    const filePath = path.resolve(ROOT, requested);
    const relative = path.relative(ROOT, filePath);

    // Вихід за межі теки застосунку
    if (relative === '' || relative.startsWith('..') || path.isAbsolute(relative)) {
        return sendJson(res, 404, { error: 'Не знайдено' });
    }

    // Список перевіряємо вже за нормалізованим шляхом
    const firstPart = relative.split(/[\\/]/)[0];
    const allowed = PUBLIC_FILES.includes(relative) || (PUBLIC_DIRS.includes(firstPart) && relative !== firstPart);
    if (!allowed) {
        return sendJson(res, 404, { error: 'Не знайдено' });
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            return sendJson(res, 404, { error: 'Не знайдено' });
        }
        const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    setSecurityHeaders(res);
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && pathname.startsWith('/api/')) {
        // GET /api/wishes - увесь список
        if (pathname === '/api/wishes') {
            return sendJson(res, 200, wishes);
        }

        // GET /api/wishes/:id - одне бажання або 404
        const match = pathname.match(/^\/api\/wishes\/([^/]+)$/);
        if (match) {
            const wish = wishes.find(item => String(item.id) === match[1]);
            return wish ? sendJson(res, 200, wish) : sendJson(res, 404, { error: 'Бажання не знайдено' });
        }

        return sendJson(res, 404, { error: 'Не знайдено' });
    }

    if (req.method === 'GET') {
        return sendStatic(res, pathname);
    }

    sendJson(res, 405, { error: 'Метод не підтримується' });
});

server.listen(PORT, () => console.log(`Сервер запущено на http://localhost:${PORT}`));
