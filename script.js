// Практика з основами JavaScript. Тут усе виводиться тільки в консоль.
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
