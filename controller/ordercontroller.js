
const Order = require('../model/order');
const Product = require('../model/product');
const mongoose = require('mongoose');
const sendEmail = require('../utils/sendEmail');

//create new order
const createOrder = async (req, res) => {
    const reservedProducts = [];

    try {
        const { products, address, paymentMethod = 'cod' } = req.body;

        const requiredAddressFields = ['fullname', 'street', 'city', 'postalCode', 'country'];
        const validAddress = address && typeof address === 'object' && !Array.isArray(address) &&
            requiredAddressFields.every((field) => typeof address[field] === 'string' && address[field].trim());
        if (!Array.isArray(products) || products.length === 0 || !validAddress || paymentMethod !== 'cod') {
            return res.status(400).json({ message: 'Invalid order data' });
        }

        const requested = new Map();
        for (const item of products) {
            const productId = item?.product;
            const quantity = Number(item?.quantity);
            if (!mongoose.isValidObjectId(productId) || !Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({ message: 'Each product needs a valid product ID and positive integer quantity' });
            }
            requested.set(String(productId), (requested.get(String(productId)) || 0) + quantity);
        }

        const catalogProducts = await Product.find({ _id: { $in: [...requested.keys()] } });
        if (catalogProducts.length !== requested.size) {
            return res.status(400).json({ message: 'One or more products were not found' });
        }

        const orderProducts = catalogProducts.map((product) => {
            const quantity = requested.get(String(product._id));
            return { product: product._id, quantity, price: product.price };
        });

        for (const item of orderProducts) {
            const result = await Product.updateOne(
                { _id: item.product, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.quantity } }
            );
            if (result.modifiedCount !== 1) {
                throw Object.assign(new Error('Insufficient stock for one or more products'), { statusCode: 409 });
            }
            reservedProducts.push(item);
        }

        const calculatedTotal = orderProducts.reduce((sum, item) => sum + item.price * item.quantity, 0);

        const order = new Order({
            user: req.user._id,
            products: orderProducts,
            totalAmount: calculatedTotal,
            address,
            paymentMethod
        });

        await order.save();
        // Stock is now committed to this order. Do not restore it if email delivery fails.
        reservedProducts.length = 0;

        const message = `Hello ${req.user.name},

Thank you for shopping with ShopNest!

We're delighted to inform you that your order has been successfully placed.

ORDER DETAILS
--------------------------------
Order ID: ${order._id}
Total Amount: ₹${order.totalAmount}
Order Status: Confirmed

Your order is now being processed.
We'll keep you updated on its progress.

Thank you for choosing ShopNest.
We truly appreciate your trust in us!

Best Regards,
The ShopNest Team

Happy Shopping!
`;

        try {
            await sendEmail(req.user.email, `ShopNest order confirmation — ${order._id}`, message);
        } catch (emailError) {
            // The order is already saved; do not report it as failed and invite a duplicate order.
            console.error('Order confirmation email failed:', emailError.message);
        }

        res.status(201).json({
            message: 'Order created successfully',
            order
        });

    } catch (error) {
        if (reservedProducts.length) {
            try {
                await Promise.all(reservedProducts.map((item) =>
                    Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })
                ));
            } catch (rollbackError) {
                console.error('Could not restore reserved stock:', rollbackError.message);
            }
        }
        if (error.statusCode) {
            return res.status(error.statusCode).json({ message: error.message });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({
            message: 'Error creating order',
            error: error.message
        });
    }
};

const getOrders = async (req, res) => {
    try {
        const orders = await Order.find({}).populate('user', 'name email').sort({ createdAt: -1 });
        return res.json(orders);
    } catch (error) {
        console.error('Get orders failed:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .populate('products.product', 'name imageUrl')
            .sort({ createdAt: -1 });
        return res.json(orders);
    } catch (error) {
        console.error('Get user orders failed:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const allowedStatuses = ['pending', 'shipped', 'delivered'];
        const { status } = req.body;
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: `Status must be one of: ${allowedStatuses.join(', ')}` });
        }

        const update = { status };
        if (status === 'delivered') update.paymentStatus = 'paid';
        const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        return res.json(order);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid order ID' });
        console.error('Update order status failed:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};


module.exports = { createOrder, getOrders, getMyOrders, updateOrderStatus };
