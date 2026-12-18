// Все в функції, щоб змінні не змішувались з іншими скриптами
(function () {
    // Контейнер для фону і полотно в ньому
    const container = document.getElementById('bg-container');
    const canvas = document.createElement('canvas');
    container.appendChild(canvas);

    // ctx - щоб малювати на полотні
    const ctx = canvas.getContext('2d');

    // Приховане полотно для плям: вони не рухаються, тому малюю їх один раз
    const bg = document.createElement('canvas');
    const bgCtx = bg.getContext('2d');

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = null;

    // Одна пляма: центр, радіус, колір
    function drawBlob(x, y, radius, color) {
        const gradient = bgCtx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(248, 242, 234, 0)');
        bgCtx.fillStyle = gradient;
        bgCtx.fillRect(0, 0, viewW, viewH);
    }

    // Лінійний градієнт
    function drawLinear(x, y, width, height, color1, color2) {
        const gradient = bgCtx.createLinearGradient(x, y, x + width, y + height);
        gradient.addColorStop(0, color1);
        gradient.addColorStop(1, color2);
        bgCtx.fillStyle = gradient;
        bgCtx.fillRect(0, 0, viewW, viewH);
    }

    // Фон із плямами
    function renderBackground() {
        bgCtx.fillStyle = '#dfcece';
        bgCtx.fillRect(0, 0, viewW, viewH);

        const size = Math.max(viewW, viewH);
        drawBlob(viewW * 0, viewH * 0, size / 2, '#ff00009c');
        drawBlob(viewW * 1, viewH * 0, size / 2, '#ff00009c');
        drawBlob(viewW * 0, viewH * 1, size / 2, '#ff00009c');
        drawBlob(viewW * 1, viewH * 1, size / 2, '#ff00009c');
    }

    // Нахил смуг
    const ANGLE = -Math.PI / 6;

    // Максимум, який дає формула (1 / 21.7), щоб привести її до 0..1
    const FORMULA_MAX = 0.0461;

    // Розмиття боків: смуга малюється кількома шарами
    // EDGE_ALPHA - прозорість на краю (1 - різкий край, 0.1 - м'який)
    // SIDE_FADE - яка частина ширини розмивається, SIDE_LAYERS - кількість шарів
    const EDGE_ALPHA = 0.1;
    const SIDE_FADE = 0.25;
    const SIDE_LAYERS = 4;

    // Скільки смуга виходить за екран, перш ніж з'явитись знову справа
    const PAD = 240;

    // Сніг: SNOW_MAX - найбільша кількість сніжинок, SNOW_ALPHAS - різні прозорості
    const SNOW_MAX = 250;
    const SNOW_ALPHAS = [0.25, 0.4, 0.55, 0.7];

    // Смуги-хвилі: у кожної своя швидкість і форма, а колір один (червоний і білий по черзі, як льодяник)
    // min / max - діапазон швидкості, every - як часто формула дає нове значення (у кадрах)
    // ampMin / ampMax - висота хвилі, lenMin / lenMax - довжина хвилі
    // place - де середина смуги спочатку (0..1 уздовж екрана), cover - ширина смуги (у частках reach)
    // color - колір, alpha - прозорість
    const ribbons = [
        { min: 0.1, max: 0.6, every: 30, ampMin: 30, ampMax: 140, lenMin: 240, lenMax: 520,
          place: 0.88, cover: 0.55, color: '#ff8f8f', alpha: 0.22, shift: 0 },
        { min: 0.15, max: 0.444, every: 41, ampMin: 50, ampMax: 170, lenMin: 300, lenMax: 640,
          place: 0.68, cover: 0.65, color: '#ff0000', alpha: 0.24, shift: 1.7 },
        { min: 0.09, max: 0.5, every: 23, ampMin: 20, ampMax: 100, lenMin: 180, lenMax: 400,
          place: 0.42, cover: 0.8, color: '#ff8989', alpha: 0.22, shift: 3.1 },
        { min: 0.12, max: 0.77, every: 37, ampMin: 40, ampMax: 150, lenMin: 220, lenMax: 480,
          place: 0.05, cover: 0.5, color: '#ff0000', alpha: 0.22, shift: 2.3 }
    ];

    // Службові поля: x - позиція, phase - зсув хвилі, raw / i - стан формули швидкості,
    // speed - нова швидкість, current - поточна, timer - скільки кадрів минуло до нового значення формули
    for (const ribbon of ribbons) {
        ribbon.x = 0;
        ribbon.width = 0;
        ribbon.phase = 0;
        ribbon.raw = 0;
        ribbon.i = 0;
        ribbon.speed = ribbon.min;
        ribbon.current = ribbon.min;
        ribbon.timer = ribbon.every;
    }

    // Малюємо в меншій роздільності і розтягуємо: смуги м'які, різниці не видно, а заливати треба менше пікселів
    const RENDER_SCALE = 0.5;
    let viewW = 0;  // розмір вікна в пікселях сторінки
    let viewH = 0;
    let reach = 0;  // половина діагоналі екрана
    let frameId = null;          // номер запланованого кадру, null - анімація зупинена
    let lastTime = 0;            // час попереднього кадру
    const STEP_MS = 1000 / 60;   // скільки мілісекунд триває один "кадр" при 60 Гц

    // Чи просить користувач менше руху (налаштування системи)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Моя формула з Python:
    // time = float(f"{math.fabs((math.sin(start + i - (end - time) * math.fabs(math.pi - time))))/21.7:.4f}")
    // time тут це state.raw, i це state.i. Результат ділимо на FORMULA_MAX, виходить t від 0 до 1
    function formulaStep(state, start, end) {
        const value = Math.abs(Math.sin(start + state.i - (end - state.raw) * Math.abs(Math.PI - state.raw))) / 21.7;
        state.raw = Math.round(value * 10000) / 10000;
        state.i += 1;
        return Math.min(state.raw / FORMULA_MAX, 1);
    }

    // Нова швидкість: t з формули розтягуємо на min..max
    function nextSpeed(ribbon) {
        const t = formulaStep(ribbon, ribbon.min, ribbon.max);
        ribbon.speed = ribbon.min + (ribbon.max - ribbon.min) * t;
    }

    // Форма хвилі від швидкості: швидше - вища і коротша
    function waveShape(ribbon) {
        const t = (ribbon.current - ribbon.min) / (ribbon.max - ribbon.min);
        return {
            amp: ribbon.ampMin + (ribbon.ampMax - ribbon.ampMin) * t,
            length: ribbon.lenMax - (ribbon.lenMax - ribbon.lenMin) * t
        };
    }

    // Ширина смуг залежить від розміру екрана
    function updateWidths() {
        for (const ribbon of ribbons) {
            ribbon.width = ribbon.cover * reach;
        }
    }

    // Розставляємо смуги: place - це середина смуги
    function startRibbons() {
        for (const ribbon of ribbons) {
            ribbon.x = (ribbon.place - 0.5) * reach * 2 - ribbon.width / 2;
        }
    }

    // Сніжинки: випадкове місце, розмір, швидкість і прозорість
    let snow = [];
    function makeSnow() {
        const count = Math.min(SNOW_MAX, Math.round(viewW * viewH / 5000));
        snow = [];
        for (let n = 0; n < count; n++) {
            const r = 1 + Math.random() * 4;
            snow.push({
                x: Math.random() * viewW,
                y: Math.random() * viewH,
                r: r,
                speed: 0.5 + r * 0.45 + Math.random() * 0.5,
                swing: Math.random() * Math.PI * 2,
                alphaIndex: Math.floor(Math.random() * SNOW_ALPHAS.length)
            });
        }
    }

    // Сніжинки падають вниз і трохи хитаються; внизу з'являються знову зверху
    function moveSnow(step) {
        for (const flake of snow) {
            flake.y += flake.speed * step;
            flake.swing += 0.02 * step;
            flake.x += Math.sin(flake.swing) * 0.4 * step;
            if (flake.y > viewH + flake.r) {
                flake.y = -flake.r;
                flake.x = Math.random() * viewW;
            }
        }
    }

    // Малює сніг: сніжинки однакової прозорості в один шлях
    function drawSnow() {
        ctx.fillStyle = '#dfcece';
        SNOW_ALPHAS.forEach((alpha, alphaIndex) => {
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            for (const flake of snow) {
                if (flake.alphaIndex === alphaIndex) {
                    ctx.moveTo(flake.x + flake.r, flake.y);
                    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
                }
            }
            ctx.fill();
        });
        ctx.globalAlpha = 1;
    }

    // Розмір під вікно і перемальовуємо фон
    function resize() {
        viewW = window.innerWidth;
        viewH = window.innerHeight;
        canvas.width = Math.round(viewW * RENDER_SCALE);
        canvas.height = Math.round(viewH * RENDER_SCALE);
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        bg.width = canvas.width;
        bg.height = canvas.height;
        bgCtx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);
        reach = Math.hypot(viewW, viewH) / 2;
        renderBackground();
        updateWidths();
        startRibbons();
        makeSnow();
    }

    // Зсуви хвилі для точок контуру: рахуємо один раз на смугу, а не окремо для кожного шару
    const POINT_STEP = 14;
    let offsets = new Float32Array(0);

    // Одна смуга
    function drawRibbon(ribbon, shape) {
        const k = (Math.PI * 2) / shape.length;
        const top = -reach;
        const bottom = reach;
        const count = Math.floor((bottom - top) / POINT_STEP) + 1;

        if (offsets.length < count) {
            offsets = new Float32Array(count);
        }
        // Зсув хвилі в кожній точці y
        for (let n = 0; n < count; n++) {
            const y = top + n * POINT_STEP;
            const a = Math.sin(y * k + ribbon.phase + ribbon.shift) * shape.amp;
            const b = Math.sin(y * k * 0.5 - ribbon.phase * 0.7 + ribbon.shift) * shape.amp * 0.4;
            offsets[n] = a + b;
        }

        // Контур смуги, звужений з боків на inset
        function path(inset) {
            ctx.beginPath();
            // Лівий край
            for (let n = 0; n < count; n++) {
                const x = ribbon.x + inset + offsets[n];
                const y = top + n * POINT_STEP;
                if (n === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            // Правий край
            for (let n = count - 1; n >= 0; n--) {
                ctx.lineTo(ribbon.x + ribbon.width - inset + offsets[n], top + n * POINT_STEP);
            }
            ctx.closePath();
        }

        ctx.fillStyle = ribbon.color;
        let previous = 0;
        for (let n = 0; n < SIDE_LAYERS; n++) {
            // u = 0 на краю, 1 в середині
            const u = n / (SIDE_LAYERS - 1);
            const smooth = u * u * (3 - 2 * u);

            // Прозорість, яка має вийти після цього шару
            const target = ribbon.alpha * (EDGE_ALPHA + (1 - EDGE_ALPHA) * smooth);
            // Шари накладаються, тому рахую прозорість самого шару
            const layerAlpha = 1 - (1 - target) / (1 - previous);
            previous = target;

            path((ribbon.width / 2) * SIDE_FADE * u);
            ctx.globalAlpha = layerAlpha;
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    // Рух: step - скільки "кадрів по 60 Гц" минуло з попереднього кадру
    function update(step) {
        for (const ribbon of ribbons) {
            // Нове значення формули, коли минуло every кадрів
            ribbon.timer += step;
            if (ribbon.timer >= ribbon.every) {
                ribbon.timer -= ribbon.every;
                nextSpeed(ribbon);
            }
            // Плавне наближення до нової швидкості не залежить від кількості кадрів
            ribbon.current += (ribbon.speed - ribbon.current) * (1 - Math.pow(1 - 0.05, step));
            ribbon.phase += ribbon.current * 0.25 * step;

            // Їде вліво, вийшла за екран - з'являється справа
            ribbon.x -= ribbon.current * 9 * step;
            if (ribbon.x + ribbon.width + PAD < -reach) {
                ribbon.x = reach + PAD;
            }
        }
        moveSnow(step);
    }

    // Малює один кадр (без руху)
    function renderFrame() {
        // Якщо розмір вікна 0, кадр пропускаємо
        if (canvas.width <= 0 || canvas.height <= 0) {
            return;
        }

        // Фон уже в потрібній роздільності, малюємо його без масштабу
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(bg, 0, 0);

        // Далі малюємо в розмірах сторінки, а масштаб зменшує їх до розміру полотна
        ctx.setTransform(RENDER_SCALE, 0, 0, RENDER_SCALE, 0, 0);

        // Повертаємо координати, щоб смуги йшли навскіс
        ctx.save();
        ctx.translate(viewW / 2, viewH / 2);
        ctx.rotate(ANGLE);
        for (const ribbon of ribbons) {
            drawRibbon(ribbon, waveShape(ribbon));
        }
        ctx.restore();

        // Сніг поверх усього
        drawSnow();
    }

    // Цикл анімації: now - час кадру від браузера (мс)
    function animate(now) {
        // Різниця з попереднім кадром; не більше 50 мс, щоб після паузи не було стрибка
        const dt = Math.max(0, Math.min(now - lastTime, 50));
        lastTime = now;

        update(dt / STEP_MS);
        renderFrame();
        frameId = requestAnimationFrame(animate);
    }

    function start() {
        if (frameId !== null) {
            return;
        }
        lastTime = performance.now();
        frameId = requestAnimationFrame(animate);
    }

    function stop() {
        if (frameId === null) {
            return;
        }
        cancelAnimationFrame(frameId);
        frameId = null;
    }

    // Анімація йде, лише коли вкладку видно і користувач не просив менше руху
    function updateMotion() {
        if (document.hidden || reduceMotion.matches) {
            stop();
            if (reduceMotion.matches) {
                renderFrame();
            }
        } else {
            start();
        }
    }

    document.addEventListener('visibilitychange', updateMotion);
    reduceMotion.addEventListener('change', updateMotion);

    window.addEventListener('resize', () => {
        resize();
        // Якщо анімація стоїть, після зміни розміру треба перемалювати кадр
        if (frameId === null) {
            renderFrame();
        }
    });

    resize();
    updateMotion();
})();
