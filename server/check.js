// Автоматична перевірка сервера: запускає його на вільному порту і перевіряє
// заголовки безпеки, відмову на службові файли та відповідь 400 на некоректний шлях.
// Запуск: npm test (у теці server). Код виходу 0 - усе гаразд, 1 - є помилки.

const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const PORT = 3100 + Math.floor(Math.random() * 500);
let failed = 0;

// Надсилає GET із шляхом "як є" (без нормалізації) і повертає статус, заголовки та тіло
function get(requestPath) {
    return new Promise((resolve, reject) => {
        const req = http.get({ host: 'localhost', port: PORT, path: requestPath }, res => {
            let body = '';
            res.on('data', chunk => { body += chunk; });
            res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
        });
        req.on('error', reject);
    });
}

function check(name, condition) {
    console.log(`${condition ? 'OK  ' : 'FAIL'} ${name}`);
    if (!condition) failed++;
}

async function run() {
    // Заголовки безпеки мають бути і на сторінці, і на файлах, і на API, і на помилках
    const securityPaths = ['/', '/css/style.css', '/api/wishes', '/%', '/server/server.js'];
    for (const p of securityPaths) {
        const { headers } = await get(p);
        const csp = headers['content-security-policy'] || '';
        check(`${p}: X-Content-Type-Options: nosniff`, headers['x-content-type-options'] === 'nosniff');
        check(`${p}: Referrer-Policy`, Boolean(headers['referrer-policy']));
        check(`${p}: CSP з default-src 'none' і без *`, csp.includes("default-src 'none'") && !/(^|[\s;])\*(\s|;|$)/.test(csp));
    }

    // Службові файли та вихід за межі теки мають давати 404
    const forbidden = [
        '/server/server.js',
        '/server/wishes.json',
        '/server/package.json',
        '/server/check.js',
        '/README.md',
        '/.git/config',
        '/css',
        '/css/..%2fserver%2fserver.js',
        '/..%2fREADME.md',
        '/%2e%2e/README.md'
    ];
    for (const p of forbidden) {
        const { status } = await get(p);
        check(`${p} -> 404`, status === 404);
    }

    // Некоректний шлях має давати 400 і JSON, а не падіння сервера
    for (const p of ['/%', '/%E0%A4%A', '/%00']) {
        const { status, headers, body } = await get(p);
        let isJson = false;
        try { isJson = typeof JSON.parse(body).error === 'string'; } catch (error) { isJson = false; }
        check(`${p} -> 400 з JSON`, status === 400 && /application\/json/.test(headers['content-type']) && isJson);
    }

    // Після некоректних запитів сервер має ще відповідати
    const alive = await get('/api/wishes');
    check('сервер живий після некоректних запитів', alive.status === 200);

    // Звичайні запити працюють
    check('/ -> 200', (await get('/')).status === 200);
    check('/css/style.css -> 200', (await get('/css/style.css')).status === 200);
    const api = await get('/api/wishes');
    check('/api/wishes -> 200 і масив', api.status === 200 && Array.isArray(JSON.parse(api.body)));
}

const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'inherit']
});

let started = false;
let finished = false;

// Якщо сервер завершився сам (наприклад, порт зайнятий) - це провал, а не успіх
server.on('exit', code => {
    if (finished) return;
    console.log(`FAIL сервер завершився до кінця перевірки (код ${code})`);
    process.exit(1);
});

// Якщо сервер не повідомив про запуск за 5 секунд
const startTimer = setTimeout(() => {
    if (started) return;
    console.log('FAIL сервер не запустився за 5 секунд');
    server.kill();
    process.exit(1);
}, 5000);

server.stdout.once('data', async () => {
    started = true;
    clearTimeout(startTimer);
    try {
        await run();
    } catch (error) {
        console.log('FAIL помилка під час перевірки:', error.message);
        failed++;
    }
    finished = true;
    server.kill();
    console.log(failed === 0 ? '\nУсі перевірки пройдено' : `\nПровалено перевірок: ${failed}`);
    process.exit(failed === 0 ? 0 : 1);
});

server.on('error', error => {
    console.log('FAIL не вдалося запустити сервер:', error.message);
    process.exit(1);
});
