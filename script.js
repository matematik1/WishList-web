// Практика 6 - основи JavaScript (вивід у консоль), практика 7 - робота з DOM.
// Імена змінних відрізняються від js/app.js, щоб вони не конфліктували.

console.log('script.js підключено');

// Дані: список бажань для тренування
const demoWishes = [
    { title: 'Ноутбук', price: 1200, priority: 'високий' },
    { title: 'Навушники', price: 250, priority: 'середній' },
    { title: 'Велосипед', price: 600, priority: 'високий' },
    { title: 'Книга', price: 30, priority: 'низький' },
    { title: 'Фотокамера', price: 800, priority: 'середній' }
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

// ---------- Практика 7: вивід списку на сторінку ----------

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

        // data-priority - атрибут із рівнем пріоритету
        card.dataset.priority = wish.priority;

        // Клас додаємо тільки для високого пріоритету
        if (wish.priority === 'високий') {
            card.classList.add('priority-high');
        }

        card.append(name, price);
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
