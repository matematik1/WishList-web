console.log('script.js підключено');

// Дані: список бажань для тренування
const demoWishes = [
    { id: 1, title: 'Ноутбук', price: 1200, priority: 'високий' },
    { id: 2, title: 'Навушники', price: 250, priority: 'середній' },
    { id: 3, title: 'Велосипед', price: 600, priority: 'високий' },
    { id: 4, title: 'Книга', price: 30, priority: 'низький' },
    { id: 5, title: 'Фотокамера', price: 800, priority: 'середній' }
];

// Рахує загальну вартість усіх бажань (цикл for)
function calcTotalPrice(items) {
    let total = 0;

    for (let i = 0; i < items.length; i++) {
        total += items[i].price;
    }

    return total;
}

// Виводить кожне бажання в консоль і позначає ті, що мають високий пріоритет
function printWishes(items) {
    for (const wish of items) {
        if (wish.priority === 'високий') {
            console.log(`${wish.title} - ${wish.price}$ [ВИСОКИЙ ПРІОРИТЕТ]`);
        } else {
            console.log(`${wish.title} - ${wish.price}$`);
        }
    }
}

// Стрілкова функція: чи вкладається ціна в бюджет
const withinBudget = (price, budget) => price <= budget;

// Запускаємо все по черзі
console.log('--- Список бажань ---');
printWishes(demoWishes);

const totalPrice = calcTotalPrice(demoWishes);
console.log(`Бажань: ${demoWishes.length}, загальна вартість: ${totalPrice}$`);

const budget = 700;
console.log(`--- Що вкладається в бюджет ${budget}$ ---`);
for (const wish of demoWishes) {
    const result = withinBudget(wish.price, budget) ? 'вкладається' : 'не вкладається';
    console.log(`${wish.title}: ${result}`);
}

// ---------- Безпека ----------
// Пропускає тільки http/https посилання. Схеми на кшталт javascript: або data: відкидаються,
// бо інакше href міг би виконати чужий код при кліку
function safeUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch (error) {
        return '';
    }
}

// ---------- Збереження даних ----------
// Один запис: { id, title, price, url, priority, purchased }

// localStorage: синхронне сховище, зберігає тільки рядки, тому масив перетворюємо через JSON
function saveToLocalStorage(items) {
    localStorage.setItem('wishes', JSON.stringify(items));
}

// Якщо дані пошкоджені, JSON.parse кине помилку - тоді починаємо з порожнього списку
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem('wishes');
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// IndexedDB: база WishDB, версія 1, сховище wishes з ключем id
// Сховище створюється тільки в onupgradeneeded (коли бази ще немає)
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('WishDB', 1);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('wishes')) {
                db.createObjectStore('wishes', { keyPath: 'id' });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Додає запис або оновлює наявний з тим самим id (put)
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('wishes', 'readwrite');
        tx.objectStore('wishes').put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Те саме, що addItem: put замінює запис з таким самим id
const updateItem = addItem;

// Читає всі записи зі сховища
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('wishes', 'readonly');
        const request = tx.objectStore('wishes').getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Видаляє запис за id
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction('wishes', 'readwrite');
        tx.objectStore('wishes').delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Одноразова міграція: якщо сховище порожнє, переносимо дані з localStorage
// Прапорець migrated не дає зробити це вдруге
async function migrateFromLocalStorage() {
    const stored = await getAllItems();
    if (stored.length > 0 || localStorage.getItem('migrated') === 'true') {
        return stored;
    }

    const oldItems = loadFromLocalStorage();
    for (const item of oldItems) {
        await addItem(item);
    }

    localStorage.setItem('migrated', 'true');
    return oldItems;
}

// ---------- Маршрутизація (hash) ----------
// Адреса сторінки лежить після # (наприклад, index.html#/wishes/3), тому сервер не потрібен.
// Таблиця маршрутів: шлях -> яку сторінку (view) показати. :id - параметр з адреси.
const routes = [
    { path: '/', view: 'home' },
    { path: '/purchased', view: 'purchased' },
    { path: '/wishes/:id', view: 'detail' }
];

// Поточний шлях з адресного рядка
function getPath() {
    return location.hash.slice(1) || '/';
}

// Шукає маршрут за шляхом і витягує параметри; якщо не знайшов - null (сторінка 404)
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });

        if (isMatch) return { view: route.view, params };
    }

    return null;
}

// Обрано Vue 3: підключається одним script-тегом без збірки, а шаблони схожі на звичайний HTML.
// Раніше список малювала функція renderWishlist через DOM API, тепер її замінює компонент WishItem.

// Компонент одного бажання: дані приходять через props, дії передає батьківському через події
const WishItem = {
    props: ['id', 'name', 'price', 'url', 'priority', 'purchased', 'saved'],
    emits: ['toggle', 'priority-change', 'remove', 'deposit'],
    data() {
        return { amount: '' };
    },
    computed: {
        // Посилання, яке не небезпечне (порожнє, якщо схема не http/https)
        safeLink() {
            return safeUrl(this.url);
        },

        // Скільки відсотків ціни вже накопичено (не більше 100)
        percent() {
            return this.price > 0 ? Math.min(100, Math.round(this.saved / this.price * 100)) : 0;
        }
    },
    methods: {
        // Віддає батьківському суму, яку користувач відклав
        deposit() {
            if (this.amount > 0) {
                this.$emit('deposit', this.id, this.amount);
            }
            this.amount = '';
        }
    },
    template: `
        <article
            class="wish-card glass"
            :class="{ 'priority-high': priority === 'високий', 'wish--bought': purchased }"
            :data-priority="priority"
        >
            <h3 class="wish-title">{{ name }}</h3>
            <p class="wish-price">{{ price }}$</p>
            <a class="wish-link" :href="'#/wishes/' + id">Деталі</a>
            <a v-if="safeLink" class="wish-link" :href="safeLink" target="_blank" rel="noopener">Посилання</a>

            <!-- Прогрес-бар: ширину заповнення плавно змінює CSS transition -->
            <div
                class="progress"
                role="progressbar"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="percent"
                :aria-label="'Накопичено на ' + name"
            >
                <div class="progress__fill" :class="{ 'progress__fill--full': percent === 100 }" :style="{ width: percent + '%' }"></div>
            </div>
            <p class="wish-saved">Накопичено {{ saved }}$ з {{ price }}$ ({{ percent }}%)</p>

            <form class="wish-deposit" @submit.prevent="deposit">
                <input type="number" min="1" step="1" placeholder="Сума, $" v-model.number="amount" :aria-label="'Скільки відкласти на ' + name">
                <button type="submit">Відкласти</button>
            </form>

            <select
                class="priority-select"
                :value="priority"
                :aria-label="'Пріоритет: ' + name"
                @change="$emit('priority-change', id, $event.target.value)"
            >
                <option>високий</option>
                <option>середній</option>
                <option>низький</option>
            </select>

            <label class="wish-check">
                <input type="checkbox" :checked="purchased" @change="$emit('toggle', id)">
                куплено
            </label>

            <button type="button" class="wish-remove" @click="$emit('remove', id)">Видалити</button>
        </article>
    `
};

// Головний застосунок: тут лежить стан списку і форми
Vue.createApp({
    components: { WishItem },
    data() {
        return {
            items: [],
            newName: '',
            newPrice: '',
            newUrl: '',
            newPriority: 'середній',
            storageError: '',
            useFallback: false,
            loaded: false,
            route: matchRoute(getPath())
        };
    },
    computed: {
        // Сума бажань, які ще не куплені (перераховується сама)
        total() {
            return this.items
                .filter(wish => !wish.purchased)
                .reduce((sum, wish) => sum + wish.price, 0);
        },

        // Що показувати у списку: усі бажання або тільки куплені
        visibleItems() {
            if (this.route && this.route.view === 'purchased') {
                return this.items.filter(wish => wish.purchased);
            }
            return this.items;
        },

        // Бажання для сторінки деталей: шукаємо за id з адреси
        selected() {
            if (!this.route || this.route.view !== 'detail') return null;
            return this.items.find(wish => wish.id === Number(this.route.params.id)) || null;
        },

        nextId() {
            return this.items.reduce((max, wish) => Math.max(max, wish.id), 0) + 1;
        }
    },
    // Слухаємо зміну адреси: кнопки назад/вперед і кліки по посиланнях теж викликають hashchange
    created() {
        window.addEventListener('hashchange', () => {
            this.route = matchRoute(getPath());
        });
    },
    // Список беремо зі сховища при запуску сторінки
    async mounted() {
        try {
            const stored = await migrateFromLocalStorage();

            if (stored.length === 0 && localStorage.getItem('seeded') !== 'true') {
                // Перший запуск: кладемо в сховище початкові бажання
                for (const wish of demoWishes) {
                    const item = { ...wish, url: '', purchased: false, saved: 0 };
                    await addItem(item);
                    stored.push(item);
                }
                localStorage.setItem('seeded', 'true');
            }

            this.items = stored;
        } catch (error) {
            // IndexedDB недоступна (наприклад, приватний режим): працюємо через localStorage
            console.error(error);
            this.useFallback = true;
            this.storageError = 'IndexedDB недоступна, дані зберігаються у localStorage';
            this.items = loadFromLocalStorage();
        } finally {
            this.loaded = true;
        }
    },
    methods: {
        // Перетворює бажання на props для компонента WishItem
        cardProps(wish) {
            return {
                id: wish.id,
                name: wish.title,
                price: wish.price,
                url: wish.url,
                priority: wish.priority,
                purchased: wish.purchased,
                saved: wish.saved || 0
            };
        },

        // Записує зміну в сховище; у запасному режимі зберігає весь масив у localStorage
        async saveItem(item) {
            if (this.useFallback) {
                saveToLocalStorage(this.items);
                return;
            }

            try {
                await updateItem({ ...item });
            } catch (error) {
                console.error(error);
                this.storageError = 'Не вдалося зберегти зміни';
            }
        },

        // Перемикає «куплено» для бажання з цим id
        async toggleWish(id) {
            const wish = this.items.find(item => item.id === id);
            wish.purchased = !wish.purchased;
            await this.saveItem(wish);
        },

        // Змінює пріоритет бажання
        async changePriority(id, value) {
            const wish = this.items.find(item => item.id === id);
            wish.priority = value;
            await this.saveItem(wish);
        },

        // Додає відкладену суму до накопиченого (не більше ціни) і зберігає
        async depositWish(id, amount) {
            const wish = this.items.find(item => item.id === id);
            wish.saved = Math.min(wish.price, (wish.saved || 0) + amount);
            await this.saveItem(wish);
        },

        // Видаляє бажання зі списку і зі сховища
        async removeWish(id) {
            this.items = this.items.filter(item => item.id !== id);

            // Якщо видалили бажання зі сторінки деталей, повертаємось до списку
            if (this.route && this.route.view === 'detail') {
                location.hash = '#/';
            }

            if (this.useFallback) {
                saveToLocalStorage(this.items);
                return;
            }

            try {
                await deleteItem(id);
            } catch (error) {
                console.error(error);
                this.storageError = 'Не вдалося видалити зі сховища';
            }
        },

        // Додає нове бажання з форми
        async addWish(event) {
            const form = event.target;

            const wish = {
                id: this.nextId,
                title: this.newName,
                price: Number(this.newPrice),
                url: this.newUrl,
                priority: this.newPriority,
                purchased: false,
                saved: 0
            };
            this.items.push(wish);

            this.newName = '';
            this.newPrice = '';
            this.newUrl = '';
            this.newPriority = 'середній';

            // reset() прибирає червону підсвітку полів після очищення
            this.$nextTick(() => form.reset());

            await this.saveItem(wish);
        },

        // Не дає ввести посилання з небезпечною схемою (наприклад, javascript:)
        checkUrl(event) {
            const input = event.target;
            const isBad = input.value !== '' && safeUrl(input.value) === '';

            input.setCustomValidity(isBad ? 'Дозволені лише посилання http:// або https://' : '');
        },

        // Безпечне посилання для сторінки деталей
        safeUrl,

        // Власне повідомлення, якщо ціна від'ємна
        checkPrice(event) {
            const input = event.target;
            const isNegative = input.value !== '' && Number(input.value) < 0;

            input.setCustomValidity(isNegative ? "Ціна не може бути від'ємною" : '');
        }
    }
}).mount('#demo-section');

// Список бажань віддає наш Node-сервер (папка server), працює, коли застосунок відкрито через нього
const API_URL = '/api/wishes';

const apiList = document.querySelector('#api-list');
const apiLoading = document.querySelector('#api-loading');
const apiError = document.querySelector('#api-error');
const apiRefreshButton = document.querySelector('#api-refresh');

// Малює картки бажань з даних сервера
function renderApiWishes(items) {
    apiList.innerHTML = '';

    items.forEach(item => {
        const card = document.createElement('article');
        card.className = 'wish-card glass';

        const title = document.createElement('h3');
        title.className = 'wish-title';
        title.textContent = item.title;

        const status = document.createElement('p');
        status.className = 'wish-status';
        status.textContent = `${item.price}$, ${item.purchased ? 'вже придбано' : 'ще в планах'}`;

        card.classList.toggle('wish--bought', item.purchased);
        card.append(title, status);
        apiList.append(card);
    });
}

// Завантажує список бажань з нашого сервера (GET /api/wishes)
async function loadApiWishes() {
    apiLoading.hidden = false;
    apiError.hidden = true;
    apiRefreshButton.disabled = true;

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }

        const data = await response.json();
        renderApiWishes(data);
    } catch (error) {
        apiList.innerHTML = '';
        apiError.textContent = error instanceof TypeError
            ? 'Список бажань недоступний офлайн'
            : 'Не вдалося завантажити список. Спробуйте пізніше.';
        apiError.hidden = false;
        console.error(error);
    } finally {
        apiLoading.hidden = true;
        apiRefreshButton.disabled = false;
    }
}

apiRefreshButton.addEventListener('click', loadApiWishes);
loadApiWishes();
