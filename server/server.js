// Простий сервер на вбудованому модулі http (без npm-залежностей).
// Робить дві речі: віддає дані через /api/wishes і роздає файли застосунку.
// Запуск: npm start (у теці server), потім відкрити http://localhost:3000

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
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

// Відповідь у форматі JSON з потрібним кодом статусу
function sendJson(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
}

// Віддає файл із теки застосунку; 404, якщо його немає або він не з дозволеного списку
function sendStatic(res, urlPath) {
    const relative = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).slice(1);
    const filePath = path.join(ROOT, relative);
    const firstPart = relative.split(/[\\/]/)[0];
    const allowed = PUBLIC_FILES.includes(relative) || (PUBLIC_DIRS.includes(firstPart) && relative !== firstPart);

    // startsWith захищає від шляхів типу /../secret
    if (!allowed || !filePath.startsWith(ROOT)) {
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
