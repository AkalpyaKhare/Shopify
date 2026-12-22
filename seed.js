require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Product = require('./model/product');
const User = require('./model/user');

const sampleProducts = [
    {
        name: 'Wireless Headphones',
        description: 'Over-ear wireless headphones with clear sound and a comfortable fit.',
        price: 2499,
        category: 'Electronics',
        stock: 25,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Everyday Backpack',
        description: 'A durable backpack with a padded laptop compartment and spacious storage.',
        price: 1799,
        category: 'Accessories',
        stock: 30,
        imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Insulated Water Bottle',
        description: 'Reusable stainless steel bottle designed to keep drinks at temperature.',
        price: 699,
        category: 'Home',
        stock: 40,
        imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Classic Wristwatch',
        description: 'Minimal everyday wristwatch with a clean dial and adjustable strap.',
        price: 3299,
        category: 'Accessories',
        stock: 18,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Running Sneakers',
        description: 'Lightweight cushioned sneakers for daily walks and running.',
        price: 2899,
        category: 'Fashion',
        stock: 22,
        imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Sunglasses',
        description: 'Lightweight sunglasses with a classic frame for everyday wear.',
        price: 1199,
        category: 'Accessories',
        stock: 16,
        imageUrl: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Ceramic Coffee Mug',
        description: 'A sturdy ceramic mug for coffee, tea, and other hot drinks.',
        price: 449,
        category: 'Home',
        stock: 35,
        imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558f17b23?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Portable Bluetooth Speaker',
        description: 'Compact wireless speaker for music at home or on the go.',
        price: 2199,
        category: 'Electronics',
        stock: 14,
        imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Desk Lamp',
        description: 'Adjustable table lamp that gives focused light for reading or work.',
        price: 1499,
        category: 'Home',
        stock: 20,
        imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=640&q=80'
    },
    {
        name: 'Mechanical Keyboard',
        description: 'Compact mechanical keyboard with tactile keys for typing and gaming.',
        price: 3999,
        category: 'Electronics',
        stock: 12,
        imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=640&q=80'
    }
];

const sampleUsers = [
    { name: 'Aarav Demo', email: 'aarav.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Mira Demo', email: 'mira.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Rohan Demo', email: 'rohan.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Isha Demo', email: 'isha.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Kabir Demo', email: 'kabir.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Anaya Demo', email: 'anaya.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Dev Demo', email: 'dev.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Tara Demo', email: 'tara.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Neel Demo', email: 'neel.demo@example.com', password: 'ShopNestDemo123!' },
    { name: 'Zoya Demo', email: 'zoya.demo@example.com', password: 'ShopNestDemo123!' }
];

async function seed() {
    if (!process.env.MONGO_URI) {
        throw new Error('MONGO_URI must be set before running the seed script');
    }

    await mongoose.connect(process.env.MONGO_URI);

    let productsAdded = 0;
    for (const product of sampleProducts) {
        const result = await Product.updateOne(
            { name: product.name, category: product.category },
            { $setOnInsert: product },
            { upsert: true }
        );
        if (result.upsertedCount) productsAdded += 1;
    }
    console.log(`Seeded products: ${productsAdded} added, ${sampleProducts.length - productsAdded} already existed.`);

    let usersAdded = 0;
    for (const sampleUser of sampleUsers) {
        const existingUser = await User.findOne({ email: sampleUser.email });
        if (existingUser) continue;

        const password = await bcrypt.hash(sampleUser.password, 10);
        await User.create({
            name: sampleUser.name,
            email: sampleUser.email,
            password,
            role: 'user',
            Verified: true
        });
        usersAdded += 1;
    }
    console.log(`Seeded users: ${usersAdded} added, ${sampleUsers.length - usersAdded} already existed.`);
    console.log('Demo user password: ShopNestDemo123!');

    const adminName = process.env.SEED_ADMIN_NAME;
    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;

    if (adminName || adminEmail || adminPassword) {
        if (!adminName || !adminEmail || !adminPassword || adminPassword.length < 8) {
            throw new Error('Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, and SEED_ADMIN_PASSWORD (at least 8 characters) together');
        }

        const existingAdmin = await User.findOne({ email: adminEmail });
        if (existingAdmin) {
            console.log(`Admin account ${adminEmail} already exists; left unchanged.`);
        } else {
            const password = await bcrypt.hash(adminPassword, 10);
            await User.create({
                name: adminName.trim(),
                email: adminEmail,
                password,
                role: 'admin',
                Verified: true
            });
            console.log(`Created verified admin account: ${adminEmail}`);
        }
    }
}

seed()
    .catch((error) => {
        console.error('Seed failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
