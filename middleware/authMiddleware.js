const jwt = require('jsonwebtoken');
const User = require('../model/user');

const protect = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Not authorised, no token' });
    }

    let decoded;
    try {
        const token = authorization.slice('Bearer '.length).trim();
        if (!token) return res.status(401).json({ message: 'Not authorised, no token' });
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return res.status(401).json({ message: 'Not authorised, token failed' });
    }

    try {
        req.user = await User.findById(decoded.id).select('-password -otp');
        if (!req.user) return res.status(401).json({ message: 'Not authorised, user not found' });
        return next();
    } catch (error) {
        console.error('Authentication lookup failed:', error.message);
        return res.status(500).json({ message: 'Authentication service unavailable' });
    }
};

module.exports = { protect };
