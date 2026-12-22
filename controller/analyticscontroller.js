const Order = require('../model/order');
const Product = require('../model/product');

const getadminStats = async (req, res) => {
    try {
        const [totalProducts, totalOrders, revenueResult, ordersByStatus, recentOrders, topProducts] = await Promise.all([
            Product.countDocuments(),
            Order.countDocuments(),
            Order.aggregate([
                { $match: { paymentStatus: 'paid' } },
                { $group: { _id: null, total: { $sum: '$totalAmount' } } }
            ]),
            Order.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } }
            ]),
            Order.find()
                .populate('user', 'name email')
                .sort({ createdAt: -1 })
                .limit(5),
            Order.aggregate([
                { $unwind: '$products' },
                {
                    $group: {
                        _id: '$products.product',
                        quantitySold: { $sum: '$products.quantity' },
                        revenue: { $sum: { $multiply: ['$products.price', '$products.quantity'] } }
                    }
                },
                { $sort: { quantitySold: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: Product.collection.name,
                        localField: '_id',
                        foreignField: '_id',
                        as: 'product'
                    }
                },
                { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        _id: 1,
                        name: { $ifNull: ['$product.name', 'Deleted product'] },
                        quantitySold: 1,
                        revenue: 1
                    }
                }
            ])
        ]);

        const statusCounts = { pending: 0, shipped: 0, delivered: 0 };
        for (const item of ordersByStatus) {
            statusCounts[item._id] = item.count;
        }

        return res.json({
            totalProducts,
            totalOrders,
            totalRevenue: revenueResult[0]?.total || 0,
            ordersByStatus: statusCounts,
            recentOrders,
            topProducts
        });
    } catch (error) {
        console.error('Get admin analytics failed:', error);
        return res.status(500).json({ message: 'Unable to load analytics' });
    }
};

module.exports = { getadminStats };
