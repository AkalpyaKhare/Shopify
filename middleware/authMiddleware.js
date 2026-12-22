const jwt=require('jsonwebtoken');
const User=require('../model/user');

const protect=async (req,res,next)=>{
    let token;
    if(req.headers.authorization && req.headers.authorization.startsWith('Bearer ')){
        try{
            token=req.headers.authorization.split(' ')[1];
            const decoded=jwt.verify(token,process.env.JWT_SECRET);
            req.user=await User.findById(decoded.id).select('-password');
            if (!req.user) return res.status(401).json({message:'Not Authorised, user not found'});
            next();    
        }
        catch(error){
            res.status(401).json({message:'Not Authorised, token failed'});

        }
    }
    else {
        res.status(401).json({message:'Not Authorised, no token'});
    }
};

module.exports={protect};
