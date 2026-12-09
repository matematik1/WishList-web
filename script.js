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

// --- Вивід списку на сторінку ---

// Прибираємо статичну заглушку з HTML (динамічне видалення)
const placeholder = document.querySelector('#wishlist .wish-placeholder');
if (placeholder) {
    placeholder.remove();
}

// Контейнер, у який додаємо картки
const listContainer = document.querySelector('#wishlist');

// Створює картку для кожного бажання з масиву і додає її в контейнер
function renderWishlist(items) {
    listContainer.innerHTML = '';

    items.forEach(wish => {
        const card = document.createElement('article');
        card.className = 'wish-card glass';

        const name = document.createElement('h3');
        name.className = 'wish-title';
        name.textContent = wish.title;

        const price = document.createElement('p');
        price.className = 'wish-price';
        price.textContent = `${wish.price}$`;

        // data-priority - атрибут із рівнем пріоритету, data-id - номер бажання
        card.dataset.priority = wish.priority;
        card.dataset.id = wish.id;

        // Клас додаємо тільки для високого пріоритету
        if (wish.priority === 'високий') {
            card.classList.add('priority-high');
        }

        // Список для зміни пріоритету вже доданого бажання
        const select = document.createElement('select');
        select.className = 'priority-select';
        select.setAttribute('aria-label', `Пріоритет: ${wish.title}`);

        for (const level of ['високий', 'середній', 'низький']) {
            const option = document.createElement('option');
            option.value = level;
            option.textContent = level;
            select.append(option);
        }
        select.value = wish.priority;

        card.append(name, price, select);
        listContainer.append(card);
    });
}

// Оновлює підсумок під списком (змінюємо вже наявний елемент)
function updateTotalPrice(items) {
    const totalElement = document.querySelector('#total-price');
    totalElement.textContent = `Загальна вартість: ${calcTotalPrice(items)}$`;
}

renderWishlist(demoWishes);
updateTotalPrice(demoWishes);

const demoForm = document.querySelector('#demo-form');
const demoNameInput = document.querySelector('#demo-name');
const demoPriceInput = document.querySelector('#demo-price');
const demoPrioritySelect = document.querySelector('#demo-priority');
let nextWishId = demoWishes.length + 1;

// Додаткова перевірка: ціна не може бути від'ємною
demoPriceInput.addEventListener('input', () => {
    if (demoPriceInput.value !== '' && Number(demoPriceInput.value) < 0) {
        demoPriceInput.setCustomValidity("Ціна не може бути від'ємною");
    } else {
        demoPriceInput.setCustomValidity('');
    }
});

// Додає нове бажання з форми в масив і перемальовує список
demoForm.addEventListener('submit', event => {
    event.preventDefault();

    const newWish = {
        id: nextWishId++,
        title: demoNameInput.value.trim(),
        price: Number(demoPriceInput.value),
        priority: demoPrioritySelect.value
    };

    demoWishes.push(newWish);
    renderWishlist(demoWishes);
    updateTotalPrice(demoWishes);
    demoForm.reset();
});

// Змінює пріоритет бажання без перемальовування всього списку (делегування)
listContainer.addEventListener('change', event => {
    if (!event.target.matches('.priority-select')) {
        return;
    }

    const card = event.target.closest('article');
    const wish = demoWishes.find(item => item.id === Number(card.dataset.id));

    wish.priority = event.target.value;
    card.dataset.priority = wish.priority;
    card.classList.toggle('priority-high', wish.priority === 'високий');
});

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
