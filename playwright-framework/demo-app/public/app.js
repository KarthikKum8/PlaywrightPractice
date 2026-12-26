const PRODUCTS = [
  { name: 'Backpack', price: 29.99 },
  { name: 'Bike Light', price: 9.99 },
  { name: 'Fleece Jacket', price: 49.99 },
  { name: 'T-Shirt', price: 15.99 },
];
const USERS = { demo_user: 'demo_pass', locked_user: 'demo_pass' };

const money = (value) => `$${value.toFixed(2)}`;
const getCart = () => JSON.parse(localStorage.getItem('cart') || '[]');
const setCart = (cart) => localStorage.setItem('cart', JSON.stringify(cart));

function requireLogin() {
  if (!localStorage.getItem('user')) location.href = 'index.html';
}

function initLoginPage() {
  const error = document.getElementById('login-error');
  const showError = (message) => {
    error.textContent = message;
    error.hidden = false;
  };

  document.getElementById('login-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!username) return showError('Username is required');
    if (!password) return showError('Password is required');
    if (USERS[username] !== password) return showError('Username and password do not match');
    if (username === 'locked_user') return showError('This account has been locked');

    localStorage.setItem('user', username);
    location.href = 'products.html';
  });
}

function initProductsPage() {
  requireLogin();
  const list = document.getElementById('products');
  const count = document.querySelector('[data-testid="cart-count"]');
  const sorters = {
    name: (a, b) => a.name.localeCompare(b.name),
    'price-low': (a, b) => a.price - b.price,
    'price-high': (a, b) => b.price - a.price,
  };

  const render = () => {
    count.textContent = getCart().length;
    list.innerHTML = '';
    [...PRODUCTS].sort(sorters[document.getElementById('sort').value]).forEach((product) => {
      const inCart = getCart().includes(product.name);
      const item = document.createElement('li');
      item.innerHTML = `<span><strong class="name">${product.name}</strong> <span class="price">${money(product.price)}</span></span>`;
      const button = document.createElement('button');
      button.textContent = inCart ? 'Remove' : 'Add to cart';
      button.addEventListener('click', () => {
        setCart(inCart ? getCart().filter((name) => name !== product.name) : [...getCart(), product.name]);
        render();
      });
      item.append(button);
      list.append(item);
    });
  };

  document.getElementById('sort').addEventListener('change', render);
  document.getElementById('logout').addEventListener('click', () => {
    localStorage.clear();
    location.href = 'index.html';
  });
  render();
}

function initCartPage() {
  requireLogin();
  const rows = document.getElementById('cart-rows');
  const total = document.querySelector('[data-testid="cart-total"]');

  const render = () => {
    rows.innerHTML = '';
    let sum = 0;
    getCart().forEach((name) => {
      const product = PRODUCTS.find((p) => p.name === name);
      sum += product.price;
      const row = document.createElement('tr');
      row.innerHTML = `<td>${product.name}</td><td>${money(product.price)}</td><td></td>`;
      const button = document.createElement('button');
      button.textContent = 'Remove';
      button.addEventListener('click', () => {
        setCart(getCart().filter((item) => item !== name));
        render();
      });
      row.lastElementChild.append(button);
      rows.append(row);
    });
    total.textContent = money(sum);
  };

  document.getElementById('clear-cart').addEventListener('click', () => {
    if (confirm('Remove all items from the cart?')) {
      setCart([]);
      render();
    }
  });
  document.getElementById('checkout').addEventListener('click', () => {
    setCart([]);
    render();
    document.getElementById('confirmation').hidden = false;
  });
  render();
}
