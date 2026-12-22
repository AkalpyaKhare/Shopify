
const User = require('../model/user');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');

const generateToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// Generate OTP
const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Register a new user
const registerUser = async (req, res) => {
    const { name, email, password } = req.body;

    try {
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: 'User already exists'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name,
            email,
            password: hashedPassword
        });

        // Generate OTP
        const otp = generateOTP();

        // Hash OTP
        const hashedOTP = await bcrypt.hash(otp, 10);

        // Save OTP
        user.otp = hashedOTP;
        user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
        user.otpAttempts = 0;

        await user.save();

        // Send OTP email
        const message = `
            Welcome to ShopNest, ${name}!

            Your OTP for registration is: ${otp}

            This OTP expires in 5 minutes.
        `;

        await sendEmail(
            email,
            'ShopNest - OTP Verification',
            message
        );

        return res.status(201).json({
            message: 'Registration successful. Please verify your email.'
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Server error'
        });
    }
};


// Verify OTP
const verifyOTP = async (req, res) => {
    const { email, otp } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        if (user.Verified) {
            return res.status(400).json({
                message: 'User already verified'
            });
        }

        if (!user.otp || !user.otpExpiry) {
            return res.status(400).json({
                message: 'OTP not found'
            });
        }

        if (user.otpExpiry < new Date()) {
            return res.status(400).json({
                message: 'OTP expired'
            });
        }

        if (user.otpAttempts >= 5) {
            return res.status(429).json({
                message: 'Too many attempts. Request a new OTP.'
            });
        }

        const isMatch = await bcrypt.compare(otp, user.otp);

        if (!isMatch) {
            user.otpAttempts += 1;
            await user.save();

            return res.status(400).json({
                message: 'Invalid OTP'
            });
        }

        // OTP verified successfully
        user.Verified = true;
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpAttempts = 0;

        await user.save();

        return res.status(200).json({
            message: 'Email verified successfully',
            token: generateToken(user._id)
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Server error'
        });
    }
};


// Login user
const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (user && (await bcrypt.compare(password, user.password))) {

            if (!user.Verified) {
                return res.status(403).json({
                    message: 'Please verify your email first'
                });
            }

            return res.json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id)
            });

        } else {
            return res.status(400).json({
                message: 'Invalid email or password'
            });
        }

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: 'Server Error'
        });
    }
};


// Get users
const getUsers = async (req, res) => {
    try {
        const users = await User.find({}).select('-password -otp');

        res.json(users);

    } catch (error) {
        res.status(500).json({
            message: 'Server error'
        });
    }
};


module.exports = {
    registerUser,
    verifyOTP,
    loginUser,
    getUsers
};
