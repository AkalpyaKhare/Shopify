// Both order endpoints use the same server-side product and price validation.
const { createOrder } = require('./ordercontroller');

module.exports = { createCodOrder: createOrder };
