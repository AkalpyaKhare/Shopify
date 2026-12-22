
const Order = require('../model/order');
const sendEmail = require('../utils/sendEmail');

//create new order
const createOrder = async (req, res) => {

    try {
        const { products, totalAmount, address, paymentId } = req.body;

        if (!Array.isArray(products) || products.length === 0 || !Number.isFinite(Number(totalAmount)) || Number(totalAmount) <= 0 || !address || !paymentId) {
            return res.status(400).json({ message: 'Invalid order data' });
        }

        const order = new Order({
            user: req.user._id,
            products,
            totalAmount: Number(totalAmount),
            address,
            paymentId
        });

        await order.save();

        const message = `Hello ${req.user.name},

Thank you for shopping with ShopNest!

We're delighted to inform you that your order has been successfully placed.

ORDER DETAILS
--------------------------------
Order ID: ${order._id}
Total Amount: ₹${totalAmount}
Order Status: Confirmed

Your order is now being processed.
We'll keep you updated on its progress.

Thank you for choosing ShopNest.
We truly appreciate your trust in us!

Best Regards,
The ShopNest Team

Happy Shopping!
`;

        await sendEmail(req.user.email, `ShopNest order confirmation — ${order._id}`, message);

        res.status(201).json({
            message: 'Order created successfully',
            order
        });

    } catch (error) {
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

        const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
        if (!order) return res.status(404).json({ message: 'Order not found' });
        return res.json(order);
    } catch (error) {
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid order ID' });
        console.error('Update order status failed:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};


module.exports = { createOrder, getOrders, getMyOrders, updateOrderStatus };
