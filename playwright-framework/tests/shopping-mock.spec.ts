import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '../src/fixtures/testFixtures';

const SHOPPING_API = 'http://127.0.0.1:4174';

async function emptyApiCart(request: APIRequestContext, report: (message: string) => void): Promise<void> {
  const response = await request.get(`${SHOPPING_API}/api/v1/cart`);
  expect(response.status()).toBe(200);
  const cart: { items: { productId: string }[] } = await response.json();
  report('The API server returned the cart for test cleanup');

  for (const item of cart.items) {
    const deleteResponse = await request.delete(
      `${SHOPPING_API}/api/v1/cart/items/${encodeURIComponent(item.productId)}`,
    );
    expect(deleteResponse.status()).toBe(204);
    report(`Removed ${item.productId} from the API cart`);
  }
}

test.describe('Shopping mock', () => {
  test('shows stock status and logs the product-list response', async ({ shoppingMockPage, report }) => {
    await shoppingMockPage.open();

    await expect(shoppingMockPage.heading).toHaveText('Product list');
    await expect(shoppingMockPage.products).toHaveCount(4);
    await expect(shoppingMockPage.outOfStockButton).toBeDisabled();
    await expect(shoppingMockPage.log).toContainText('GET /api/v1/products → 200');
    report('The product list displays all four products, disables the out-of-stock item, and logs its initial response');
  });

  test('enforces the lower of the quantity cap and available stock', async ({ shoppingMockPage, report }) => {
    await shoppingMockPage.open();
    await shoppingMockPage.addProduct('Smart watch');
    await shoppingMockPage.openCart();
    await shoppingMockPage.increaseProduct('Smart watch');
    await shoppingMockPage.increaseProduct('Smart watch');

    await expect(shoppingMockPage.product('Smart watch')).toContainText('₹3,499 × 2');
    await expect(shoppingMockPage.message).toHaveText('Limit reached for Smart watch.');
    await expect(shoppingMockPage.log).toContainText('PATCH /api/v1/cart/items/P2 → 409');
    report('The cart stayed at the two available watches and logged the rejected increase');
  });

  test('applies the capped coupon discount and calculates free shipping', async ({ shoppingMockPage, report }) => {
    await shoppingMockPage.open();
    await shoppingMockPage.addProduct('Headphones');
    await shoppingMockPage.addProduct('Smart watch');
    await shoppingMockPage.addProduct('Backpack');
    await shoppingMockPage.openCart();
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
    report('SAVE10 applied its ₹500 cap, removed shipping, and produced the expected total');
  });

  test('validates checkout details and confirms a valid UPI order', async ({ shoppingMockPage, report }) => {
    await shoppingMockPage.open();
    await shoppingMockPage.addProduct('Headphones');
    await shoppingMockPage.addProduct('Smart watch');
    await shoppingMockPage.openCart();
    await shoppingMockPage.openCheckout();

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

    await shoppingMockPage.choosePayment('UPI');
    await shoppingMockPage.placeOrder();
    await expect(shoppingMockPage.heading).toHaveText('Checkout');
    await expect(shoppingMockPage.screen).toContainText('Order ORD-1001 is confirmed.');
    await expect(shoppingMockPage.log).toContainText('POST /api/v1/orders → 201');
    report('UPI checkout created a confirmed order');
  });
});

test.describe('Shopping API server', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(async ({ request, report }) => {
    await emptyApiCart(request, report);
  });

  test.afterEach(async ({ request, report }) => {
    await emptyApiCart(request, report);
  });

  test('returns the product catalog', async ({ request, report }) => {
    const response = await request.get(`${SHOPPING_API}/api/v1/products`);
    expect(response.status()).toBe(200);
    const products: { id: string; name: string; price: number; stock: number }[] = await response.json();
    expect(products.map(({ id, name, price }) => ({ id, name, price }))).toEqual([
      { id: 'P1', name: 'Headphones', price: 1999 },
      { id: 'P2', name: 'Smart watch', price: 3499 },
      { id: 'P3', name: 'Backpack', price: 899 },
      { id: 'P4', name: 'Running shoes', price: 2499 },
    ]);
    expect(products.find((product) => product.id === 'P4')?.stock).toBe(0);
    report('The live API returned the expected product catalog and out-of-stock product');
  });

  test('enforces stock and quantity limits when adding cart items', async ({ request, report }) => {
    const productsResponse = await request.get(`${SHOPPING_API}/api/v1/products`);
    expect(productsResponse.status()).toBe(200);
    const products: { id: string; name: string; price: number; stock: number }[] = await productsResponse.json();
    const inStockProduct = products.find((product) => product.stock > 0);
    expect(inStockProduct).toBeDefined();
    report('The catalog contains an available product to exercise cart limits');
    if (!inStockProduct) {
      throw new Error('The API has no in-stock products to test cart additions.');
    }

    const outOfStockResponse = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: 'P4', qty: 1 },
    });
    expect(outOfStockResponse.status()).toBe(409);
    expect(await outOfStockResponse.json()).toEqual({ error: 'OUT_OF_STOCK' });
    report('The API rejected a product with zero stock');

    const limit = Math.min(3, inStockProduct.stock);
    const overLimitResponse = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: inStockProduct.id, qty: limit + 1 },
    });
    expect(overLimitResponse.status()).toBe(409);
    expect(await overLimitResponse.json()).toEqual({ error: 'QTY_LIMIT' });
    report('The API rejected a quantity greater than the product limit');

    const addResponse = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: inStockProduct.id, qty: 1 },
    });
    expect(addResponse.status()).toBe(201);
    const cart = await addResponse.json();
    expect(cart.items).toHaveLength(1);
    expect(cart.subtotal).toBe(inStockProduct.price);
    report('The API added an available product and returned the updated cart');
  });

  test('calculates coupon, shipping, patch and delete responses', async ({ request, report }) => {
    const headphones = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: 'P1', qty: 2 },
    });
    expect(headphones.status()).toBe(201);
    report('Added two headphones to the API cart');

    const watch = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: 'P2', qty: 1 },
    });
    expect(watch.status()).toBe(201);
    report('Added a watch to the API cart');

    const couponResponse = await request.post(`${SHOPPING_API}/api/v1/cart/coupon`, {
      data: { code: 'SAVE10' },
    });
    expect(couponResponse.status()).toBe(200);
    const discountedCart = await couponResponse.json();
    expect(discountedCart).toMatchObject({
      subtotal: 7497,
      discount: 500,
      shipping: 0,
      total: 6997,
    });
    report('SAVE10 applied the maximum discount and free shipping');

    const invalidCouponResponse = await request.post(`${SHOPPING_API}/api/v1/cart/coupon`, {
      data: { code: 'NOT-A-COUPON' },
    });
    expect(invalidCouponResponse.status()).toBe(422);
    expect(await invalidCouponResponse.json()).toEqual({ error: 'INVALID_COUPON' });
    report('The API rejected an invalid coupon');

    const patchResponse = await request.patch(`${SHOPPING_API}/api/v1/cart/items/P1`, {
      data: { qty: 1 },
    });
    expect(patchResponse.status()).toBe(200);
    const patchedCart = await patchResponse.json();
    expect(patchedCart).toMatchObject({ subtotal: 5498, discount: 0, shipping: 0, total: 5498 });
    report('PATCH updated the item quantity and returned recalculated cart totals');

    const deleteResponse = await request.delete(`${SHOPPING_API}/api/v1/cart/items/P2`);
    expect(deleteResponse.status()).toBe(204);
    const remainingCartResponse = await request.get(`${SHOPPING_API}/api/v1/cart`);
    expect(remainingCartResponse.status()).toBe(200);
    const remainingCart = await remainingCartResponse.json();
    expect(remainingCart).toMatchObject({ subtotal: 1999, discount: 0, shipping: 99, total: 2098 });
    report('DELETE removed the watch and recalculated shipping for the remaining item');
  });

  test('rejects invalid order details and cash on delivery above the limit', async ({ request, report }) => {
    const addResponse = await request.post(`${SHOPPING_API}/api/v1/cart/items`, {
      data: { productId: 'P1', qty: 3 },
    });
    expect(addResponse.status()).toBe(201);
    report('Added an order over the cash-on-delivery limit');

    const missingDetails = await request.post(`${SHOPPING_API}/api/v1/orders`, {
      data: { name: '', address: '', pincode: '123456', payment: 'UPI' },
    });
    expect(missingDetails.status()).toBe(422);
    expect(await missingDetails.json()).toEqual({ error: 'VALIDATION_ERROR' });
    report('The API rejected missing checkout name and address');

    const invalidPin = await request.post(`${SHOPPING_API}/api/v1/orders`, {
      data: { name: 'Test Buyer', address: '1 Main Street', pincode: '012345', payment: 'UPI' },
    });
    expect(invalidPin.status()).toBe(422);
    expect(await invalidPin.json()).toEqual({ error: 'VALIDATION_ERROR' });
    report('The API rejected a PIN code beginning with zero');

    const codOverLimit = await request.post(`${SHOPPING_API}/api/v1/orders`, {
      data: { name: 'Test Buyer', address: '1 Main Street', pincode: '123456', payment: 'COD' },
    });
    expect(codOverLimit.status()).toBe(422);
    expect(await codOverLimit.json()).toEqual({ error: 'VALIDATION_ERROR' });
    report('The API rejected cash on delivery for an order over ₹5,000');
  });
});
