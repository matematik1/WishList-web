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

// Обрано Vue 3: підключається одним script-тегом без збірки, а шаблони схожі на звичайний HTML.
// Раніше список малювала функція renderWishlist через DOM API, тепер її замінює компонент WishItem.

// Компонент одного бажання: дані приходять через props, клік по чекбоксу передає подію батьківському
const WishItem = {
    props: ['id', 'name', 'price', 'priority', 'bought'],
    emits: ['toggle', 'priority-change'],
    template: `
        <article
            class="wish-card glass"
            :class="{ 'priority-high': priority === 'високий', 'wish--bought': bought }"
            :data-priority="priority"
        >
            <h3 class="wish-title">{{ name }}</h3>
            <p class="wish-price">{{ price }}$</p>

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
                <input type="checkbox" :checked="bought" @change="$emit('toggle', id)">
                придбано
            </label>
        </article>
    `
};

// Головний застосунок: тут лежить стан списку і форми
Vue.createApp({
    components: { WishItem },
    data() {
        return {
            items: demoWishes.map(wish => ({ ...wish, bought: false })),
            newName: '',
            newPrice: '',
            newPriority: 'середній',
            nextId: demoWishes.length + 1
        };
    },
    computed: {
        // Сума бажань, які ще не куплені (перераховується сама)
        total() {
            return this.items
                .filter(wish => !wish.bought)
                .reduce((sum, wish) => sum + wish.price, 0);
        }
    },
    methods: {
        // Перемикає «придбано» для бажання з цим id
        toggleWish(id) {
            const wish = this.items.find(item => item.id === id);
            wish.bought = !wish.bought;
        },

        // Змінює пріоритет бажання
        changePriority(id, value) {
            const wish = this.items.find(item => item.id === id);
            wish.priority = value;
        },

        // Додає нове бажання з форми
        addWish(event) {
            const form = event.target;

            this.items.push({
                id: this.nextId++,
                title: this.newName,
                price: Number(this.newPrice),
                priority: this.newPriority,
                bought: false
            });

            this.newName = '';
            this.newPrice = '';
            this.newPriority = 'середній';

            // reset() прибирає червону підсвітку полів після очищення
            this.$nextTick(() => form.reset());
        },

        // Власне повідомлення, якщо ціна від'ємна
        checkPrice(event) {
            const input = event.target;
            const isNegative = input.value !== '' && Number(input.value) < 0;

            input.setCustomValidity(isNegative ? "Ціна не може бути від'ємною" : '');
        }
    }
}).mount('#demo-section');

const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=2';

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
        status.textContent = item.completed ? 'вже придбано' : 'ще в планах';

        card.classList.toggle('wish--bought', item.completed);
        card.append(title, status);
        apiList.append(card);
    });
}

// Завантажує список бажань з API JSONPlaceholder (https://jsonplaceholder.typicode.com/todos?userId=2)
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
