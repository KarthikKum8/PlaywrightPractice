import type { Page, Route } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '../src/fixtures/testFixtures';

const SHOPPING_API = 'http://127.0.0.1:4174';
const SHOPPING_HTML = pathToFileURL(resolve(__dirname, '../html/shopping-mock.html')).href;

type Product = { id: string; name: string; price: number; stock: number };
type ShoppingRequestBody = {
  productId?: string;
  qty?: number;
  code?: string;
  name?: string;
  address?: string;
  pincode?: string;
  payment?: string;
};

type ApiExchange = {
  method: string;
  url: string;
  requestBody: string | null;
  responseStatus: number;
  responseBody: string | null;
};

const apiExchangesByPage = new WeakMap<Page, ApiExchange[]>();

const INITIAL_PRODUCTS: Product[] = [
  { id: 'P1', name: 'Headphones', price: 1999, stock: 5 },
  { id: 'P2', name: 'Smart watch', price: 3499, stock: 2 },
  { id: 'P3', name: 'Backpack', price: 899, stock: 10 },
  { id: 'P4', name: 'Running shoes', price: 2499, stock: 0 },
];

async function mockShoppingApi(page: Page): Promise<void> {
  const products = INITIAL_PRODUCTS.map((product) => ({ ...product }));
  const cart = new Map<string, number>();
  let couponApplied = false;
  let nextOrderNumber = 1001;
  const apiExchanges: ApiExchange[] = [];
  apiExchangesByPage.set(page, apiExchanges);
  const corsHeaders = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': 'Content-Type, Accept',
  };

  const cartResponse = () => {
    const items = [...cart.entries()].map(([productId, qty]) => {
      const product = products.find((candidate) => candidate.id === productId);
      if (!product) {
        throw new Error(`Unknown product in mocked cart: ${productId}`);
      }
      return { ...product, productId, qty, lineTotal: product.price * qty };
    });
    const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
    if (subtotal < 3000) {
      couponApplied = false;
    }
    const discount = couponApplied ? Math.min(Math.round(subtotal * 0.1), 500) : 0;
    const shipping = subtotal === 0 || subtotal - discount >= 2000 ? 0 : 99;

    return { items, subtotal, discount, shipping, total: subtotal - discount + shipping };
  };

  // Fulfill shopping API requests here; they never reach the live API server.
  await page.route(`${SHOPPING_API}/api/v1/**`, async (route: Route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method();
    let status = 200;
    let body: unknown;

    if (method === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: corsHeaders });
      apiExchanges.push({
        method,
        url: request.url(),
        requestBody: request.postData(),
        responseStatus: 204,
        responseBody: null,
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/v1/products') {
      body = products;
    } else if (method === 'GET' && pathname === '/api/v1/cart') {
      body = cartResponse();
    } else if (method === 'POST' && pathname === '/api/v1/cart/items') {
      const requestBody = request.postDataJSON() as ShoppingRequestBody;
      const product = products.find((candidate) => candidate.id === requestBody.productId);
      const qty = requestBody.qty;
      if (!product) {
        status = 404;
        body = { error: 'PRODUCT_NOT_FOUND' };
      } else if (product.stock === 0) {
        status = 409;
        body = { error: 'OUT_OF_STOCK' };
      } else if (typeof qty !== 'number' || !Number.isSafeInteger(qty) || qty < 1) {
        status = 400;
        body = { error: 'INVALID_QUANTITY' };
      } else if (qty > Math.min(3, product.stock)) {
        status = 409;
        body = { error: 'QTY_LIMIT' };
      } else {
        cart.set(product.id, qty);
        body = cartResponse();
        status = 201;
      }
    } else if (/^\/api\/v1\/cart\/items\/[^/]+$/.test(pathname)) {
      const productId = decodeURIComponent(pathname.split('/').pop() ?? '');
      const product = products.find((candidate) => candidate.id === productId);
      if (!cart.has(productId) || !product) {
        status = 404;
        body = { error: 'CART_ITEM_NOT_FOUND' };
      } else if (method === 'DELETE') {
        cart.delete(productId);
        cartResponse();
        status = 204;
      } else if (method === 'PATCH') {
        const requestBody = request.postDataJSON() as ShoppingRequestBody;
        const qty = requestBody.qty;
        if (typeof qty !== 'number' || !Number.isSafeInteger(qty) || qty < 1) {
          status = 400;
          body = { error: 'INVALID_QUANTITY' };
        } else if (qty > Math.min(3, product.stock)) {
          status = 409;
          body = { error: 'QTY_LIMIT' };
        } else {
          cart.set(productId, qty);
          body = cartResponse();
        }
      } else {
        status = 404;
        body = { error: 'NOT_FOUND' };
      }
    } else if (method === 'POST' && pathname === '/api/v1/cart/coupon') {
      const requestBody = request.postDataJSON() as ShoppingRequestBody;
      couponApplied = requestBody.code?.trim().toUpperCase() === 'SAVE10' && cartResponse().subtotal >= 3000;
      if (!couponApplied) {
        status = 422;
        body = { error: 'INVALID_COUPON' };
      } else {
        body = cartResponse();
      }
    } else if (method === 'POST' && pathname === '/api/v1/orders') {
      const requestBody = request.postDataJSON() as ShoppingRequestBody;
      const currentCart = cartResponse();
      const pinCode = requestBody.pincode;
      if (
        !requestBody.name?.trim()
        || !requestBody.address?.trim()
        || typeof pinCode !== 'string'
        || !/^[1-9]\d{5}$/.test(pinCode)
        || !['UPI', 'Card', 'COD'].includes(requestBody.payment ?? '')
        || currentCart.items.length === 0
        || (requestBody.payment === 'COD' && currentCart.total > 5000)
      ) {
        status = 422;
        body = { error: 'VALIDATION_ERROR' };
      } else {
        for (const item of currentCart.items) {
          const product = products.find((candidate) => candidate.id === item.productId);
          if (product) {
            product.stock -= item.qty;
          }
        }
        cart.clear();
        couponApplied = false;
        body = { orderId: `ORD-${nextOrderNumber++}`, status: 'CONFIRMED' };
        status = 201;
      }
    } else {
      status = 404;
      body = { error: 'NOT_FOUND' };
    }

    await route.fulfill({
      status,
      headers: {
        ...corsHeaders,
        ...(body === undefined ? {} : { 'content-type': 'application/json; charset=utf-8' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    apiExchanges.push({
      method,
      url: request.url(),
      requestBody: request.postData(),
      responseStatus: status,
      responseBody: body === undefined ? null : JSON.stringify(body),
    });
  });
}

async function openMockShoppingPage(page: Page): Promise<void> {
  await mockShoppingApi(page);
  await page.goto(SHOPPING_HTML);
}

test.describe('Shopping mock', () => {
  test.afterEach(async ({ page, shoppingMockPage }, testInfo) => {
    const apiExchanges = apiExchangesByPage.get(page) ?? [];
    await testInfo.attach('shopping-api-requests-responses.json', {
      body: JSON.stringify(apiExchanges, null, 2),
      contentType: 'application/json',
    });
    await shoppingMockPage.common.attachScreenshot(testInfo, 'shopping-mock-page');
    apiExchangesByPage.delete(page);
  });

  test('shows stock status and logs the product-list response', async ({ page, shoppingMockPage, report }) => {
    await openMockShoppingPage(page);

    await expect(shoppingMockPage.heading).toHaveText('Product list');
    await expect(shoppingMockPage.products).toHaveCount(4);
    await expect(shoppingMockPage.outOfStockButton).toBeDisabled();
    await expect(shoppingMockPage.log).toContainText('GET /api/v1/products → 200');
    report('The product list displays all four products, disables the out-of-stock item, and logs its initial response');
  });

  test('keeps checkout disabled when the cart is empty', async ({ page, shoppingMockPage, report }) => {
    await openMockShoppingPage(page);
    await shoppingMockPage.openCart();

    await expect(shoppingMockPage.screen.getByRole('button', { name: 'Checkout', exact: true })).toBeDisabled();
    report('Checkout stayed disabled because the mocked cart is empty');
  });

  test('enforces the lower of the quantity cap and available stock', async ({ page, shoppingMockPage, report }) => {
    await openMockShoppingPage(page);
    await shoppingMockPage.addProduct('Smart watch');
    await expect(shoppingMockPage.log).toContainText('"productId":"P2"');
    await shoppingMockPage.openCart();
    await expect(shoppingMockPage.product('Smart watch').getByRole('button', { name: 'Increase' })).toBeVisible();
    await shoppingMockPage.increaseProduct('Smart watch');
    await expect(shoppingMockPage.log).toContainText('PATCH /api/v1/cart/items/P2 → 200');
    await shoppingMockPage.increaseProduct('Smart watch');

    await expect(shoppingMockPage.product('Smart watch')).toContainText('₹3,499 × 2');
    await expect(shoppingMockPage.message).toHaveText('Limit reached for this product.');
    await expect(shoppingMockPage.log).toContainText('PATCH /api/v1/cart/items/P2 → 409');
    report('The cart stayed at the two available watches and logged the rejected increase');
  });

  test('applies the capped coupon discount and calculates free shipping', async ({ page, shoppingMockPage, report }) => {
    await openMockShoppingPage(page);
    await shoppingMockPage.addProduct('Headphones');
    await expect(shoppingMockPage.log).toContainText('"productId":"P1"');
    await shoppingMockPage.addProduct('Smart watch');
    await expect(shoppingMockPage.log).toContainText('"productId":"P2"');
    await shoppingMockPage.addProduct('Backpack');
    await expect(shoppingMockPage.log).toContainText('"productId":"P3"');
    await shoppingMockPage.openCart();
    await expect(shoppingMockPage.couponCode).toBeVisible();
    await shoppingMockPage.applyCoupon('save10');

    await expect(shoppingMockPage.products).toContainText(['Headphones', 'Smart watch', 'Backpack']);
    await expect(shoppingMockPage.totals).toHaveText([
      'Subtotal₹6,397',
      'Discount₹-500',
      'Shipping₹0',
      'Total₹5,897',
    ]);
    await expect(shoppingMockPage.message).toHaveText('Coupon applied.');
    await expect(shoppingMockPage.log).toContainText('POST /api/v1/cart/coupon → 200');
    await shoppingMockPage.openCheckout();
    await expect(shoppingMockPage.totals).toHaveText([
      'Subtotal₹6,397',
      'Discount₹-500',
      'Shipping₹0',
      'Total₹5,897',
    ]);
    report('Checkout showed the ₹500 SAVE10 cap, free shipping, and expected total');
  });

  test('shows the shipping fee and rejects SAVE10 below the coupon threshold on checkout', async ({
    page,
    shoppingMockPage,
    report,
  }) => {
    await openMockShoppingPage(page);
    await shoppingMockPage.addProduct('Backpack');
    await expect(shoppingMockPage.log).toContainText('"productId":"P3"');
    await shoppingMockPage.openCart();
    await shoppingMockPage.applyCoupon('SAVE10');

    await expect(shoppingMockPage.message).toHaveText('Use SAVE10 on ₹3,000 or more.');
    await expect(shoppingMockPage.log).toContainText('POST /api/v1/cart/coupon → 422');
    await expect(shoppingMockPage.totals).toHaveText([
      'Subtotal₹899',
      'Discount₹-0',
      'Shipping₹99',
      'Total₹998',
    ]);

    await shoppingMockPage.openCheckout();
    await expect(shoppingMockPage.totals).toHaveText([
      'Subtotal₹899',
      'Discount₹-0',
      'Shipping₹99',
      'Total₹998',
    ]);
    report('Checkout retained ₹99 shipping and no discount for a subtotal below ₹3,000');
  });

  test('validates checkout details and confirms a valid UPI order', async ({ page, shoppingMockPage, report }) => {
    await openMockShoppingPage(page);
    await shoppingMockPage.addProduct('Headphones');
    await expect(shoppingMockPage.log).toContainText('"productId":"P1"');
    await shoppingMockPage.addProduct('Smart watch');
    await expect(shoppingMockPage.log).toContainText('"productId":"P2"');
    await shoppingMockPage.openCart();
    await expect(shoppingMockPage.couponCode).toBeVisible();
    await shoppingMockPage.openCheckout();
    await expect(shoppingMockPage.fullName).toBeVisible();

    await shoppingMockPage.placeOrder();
    await expect(shoppingMockPage.message).toHaveText('Enter your name and address.');
    await expect(shoppingMockPage.log).toContainText('POST /api/v1/orders → 422');
    report('Checkout rejected the missing name and address');

    await shoppingMockPage.enterCheckoutDetails('Alex Shopper', '1 Main Street', '012345');
    await shoppingMockPage.placeOrder();
    await expect(shoppingMockPage.message).toHaveText('Enter a valid 6-digit PIN code.');
    report('Checkout rejected a PIN code beginning with zero');

    await shoppingMockPage.enterCheckoutDetails('Alex Shopper', '1 Main Street', '123456');
    await shoppingMockPage.choosePayment('COD');
    await shoppingMockPage.placeOrder();
    await expect(shoppingMockPage.message).toHaveText('Cash on delivery is limited to ₹5,000. Choose UPI or card.');
    report('Checkout rejected cash on delivery for an order over ₹5,000');

    await shoppingMockPage.enterCheckoutDetails('Alex Shopper', '1 Main Street', '123456');
    await shoppingMockPage.choosePayment('UPI');
    await shoppingMockPage.placeOrder();
    await expect(shoppingMockPage.heading).toHaveText('Checkout');
    await expect(shoppingMockPage.screen).toContainText('Order ORD-1001 is confirmed.');
    await expect(shoppingMockPage.log).toContainText('POST /api/v1/orders → 201');
    report('UPI checkout created a confirmed order');
  });
});
