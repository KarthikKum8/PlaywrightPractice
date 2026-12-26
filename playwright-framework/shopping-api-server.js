const http = require('node:http');

const PORT = Number(process.env.SHOPPING_API_PORT || 4174);
const products = [
  { id: 'P1', name: 'Headphones', price: 1999, stock: 5 },
  { id: 'P2', name: 'Smart watch', price: 3499, stock: 2 },
  { id: 'P3', name: 'Backpack', price: 899, stock: 10 },
  { id: 'P4', name: 'Running shoes', price: 2499, stock: 0 },
];
const cart = new Map();
let couponApplied = false;
let nextOrderNumber = 1001;

class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function writeJson(res, status, body) {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(body));
}

function writeEmpty(res, status) {
  res.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  });
  res.end();
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) {
      throw new ApiError(413, 'REQUEST_TOO_LARGE');
    }
  }

  try {
    const parsedBody = JSON.parse(body);
    req.transactionBody = parsedBody;
    return parsedBody;
  } catch {
    throw new ApiError(400, 'INVALID_JSON');
  }
}

function redactRequestBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return body;
  }

  const safeBody = { ...body };
  for (const field of ['name', 'address', 'pincode', 'pin']) {
    if (field in safeBody) {
      safeBody[field] = '[REDACTED]';
    }
  }
  return safeBody;
}

function logTransaction(req, pathname, status, durationMs, requestBody, responseBody) {
  const entry = {
    time: new Date().toISOString(),
    method: req.method,
    path: pathname,
    status,
    durationMs,
  };
  if (requestBody !== undefined) {
    entry.request = redactRequestBody(requestBody);
  }
  if (responseBody) {
    try {
      entry.response = JSON.parse(responseBody);
    } catch {
      entry.response = responseBody;
    }
  }
  console.log(JSON.stringify(entry));
}

function getCart() {
  const items = [...cart.values()].map(({ product, qty }) => ({
    id: product.id,
    productId: product.id,
    name: product.name,
    price: product.price,
    stock: product.stock,
    qty,
    lineTotal: product.price * qty,
  }));
  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  if (subtotal < 3000) {
    couponApplied = false;
  }

  const discount = couponApplied ? Math.min(Math.round(subtotal * 0.1), 500) : 0;
  const shipping = subtotal === 0 || subtotal - discount >= 2000 ? 0 : 99;

  return {
    items,
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping,
  };
}

function getProduct(productId) {
  return products.find((product) => product.id === productId);
}

function requireQuantity(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new ApiError(400, 'INVALID_QUANTITY');
  }
}

async function handleRequest(req, res) {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') {
    writeEmpty(res, 204);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/v1/products') {
    writeJson(res, 200, products);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/v1/cart') {
    writeJson(res, 200, getCart());
    return;
  }

  if (req.method === 'POST' && pathname === '/api/v1/cart/items') {
    const body = await readJson(req);
    const product = getProduct(body.productId);
    if (!product) {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND');
    }
    if (product.stock === 0) {
      throw new ApiError(409, 'OUT_OF_STOCK');
    }
    requireQuantity(body.qty);
    if (body.qty > Math.min(3, product.stock)) {
      throw new ApiError(409, 'QTY_LIMIT');
    }

    cart.set(product.id, { product, qty: body.qty });
    writeJson(res, 201, getCart());
    return;
  }

  const itemMatch = pathname.match(/^\/api\/v1\/cart\/items\/([^/]+)$/);
  if (itemMatch && (req.method === 'PATCH' || req.method === 'DELETE')) {
    const productId = decodeURIComponent(itemMatch[1]);
    const existing = cart.get(productId);
    if (!existing) {
      throw new ApiError(404, 'CART_ITEM_NOT_FOUND');
    }

    if (req.method === 'DELETE') {
      cart.delete(productId);
      getCart();
      writeEmpty(res, 204);
      return;
    }

    const body = await readJson(req);
    requireQuantity(body.qty);
    if (body.qty > Math.min(3, existing.product.stock)) {
      throw new ApiError(409, 'QTY_LIMIT');
    }
    cart.set(productId, { ...existing, qty: body.qty });
    writeJson(res, 200, getCart());
    return;
  }

  if (req.method === 'POST' && pathname === '/api/v1/cart/coupon') {
    const body = await readJson(req);
    const subtotal = getCart().subtotal;
    couponApplied = typeof body.code === 'string'
      && body.code.trim().toUpperCase() === 'SAVE10'
      && subtotal >= 3000;

    if (!couponApplied) {
      throw new ApiError(422, 'INVALID_COUPON');
    }
    writeJson(res, 200, getCart());
    return;
  }

  if (req.method === 'POST' && pathname === '/api/v1/orders') {
    const body = await readJson(req);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const pinCode = typeof body.pincode === 'string' ? body.pincode : body.pin;
    const orderCart = getCart();

    if (
      !name
      || !address
      || typeof pinCode !== 'string'
      || !/^[1-9]\d{5}$/.test(pinCode)
      || !['UPI', 'Card', 'COD'].includes(body.payment)
      || orderCart.items.length === 0
      || (body.payment === 'COD' && orderCart.total > 5000)
    ) {
      throw new ApiError(422, 'VALIDATION_ERROR');
    }

    for (const item of orderCart.items) {
      const product = getProduct(item.productId);
      product.stock -= item.qty;
    }
    cart.clear();
    couponApplied = false;
    writeJson(res, 201, {
      orderId: `ORD-${nextOrderNumber++}`,
      status: 'CONFIRMED',
    });
    return;
  }

  throw new ApiError(404, 'NOT_FOUND');
}

const server = http.createServer((req, res) => {
  const startedAt = Date.now();
  const { pathname } = new URL(req.url, 'http://localhost');
  let responseBody = '';
  const originalEnd = res.end;
  res.end = function (chunk) {
    if (chunk !== undefined && chunk !== null) {
      responseBody = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
    }
    return originalEnd.apply(this, arguments);
  };

  res.on('finish', () => {
    logTransaction(
      req,
      pathname,
      res.statusCode,
      Date.now() - startedAt,
      req.transactionBody,
      responseBody,
    );
  });

  handleRequest(req, res).catch((error) => {
    if (error instanceof ApiError) {
      writeJson(res, error.status, { error: error.code });
      return;
    }
    console.error('Shopping API request failed:', error);
    writeJson(res, 500, { error: 'INTERNAL_SERVER_ERROR' });
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Shopping API server running at http://127.0.0.1:${PORT}`);
});
