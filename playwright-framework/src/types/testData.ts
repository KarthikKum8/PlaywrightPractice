// One type per CSV file in data/. Field names must match the CSV header exactly.

export type LoginRow = {
  testId: string;
  description: string;
  username: string;
  password: string;
  expectedResult: 'success' | 'error';
  expectedMessage: string;
};

export type PlaygroundOptionRow = {
  testId: string;
  option: string;
  path: string;
  heading: string;
};

export type PlaygroundValueRow = {
  key: string;
  value: string;
};

export type CartRow = {
  testId: string;
  description: string;
  /** Product names separated by ";" */
  products: string;
  expectedCount: string;
  expectedTotal: string;
};

export type NetworkProductRow = {
  name: string;
  price: string;
};
