const express=require("express");
const {protect}=require('../middleware/authMiddleware');
const {admin}=require('../middleware/adminMiddleware');
const {getadminStats}=require('../controller/analyticscontroller');

const router=express.Router();
router.get("/",protect,admin,getadminStats);

module.exports=router;
