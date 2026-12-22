const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    user:{type: mongoose.Schema.Types.ObjectId, ref:'User',required:true},
    products:[{
        product:{type: mongoose.Schema.Types.ObjectId, ref:'Product',required:true},
        quantity:{type:Number,required:true,min:1},
        price:{type:Number,required:true}
    }
  ],
  totalAmount:{type:Number,required:true},
  address:{
    fullname:{type:String,required:true},
    street:{type:String,required:true},
    city:{type:String,required:true},
    postalCode:{type:String,required:true},
    country:{type:String,required:true}
  },
  paymentMethod:{type:String, enum:['cod'], default:'cod', required:true},
  paymentStatus:{type:String, enum:['pending','paid'], default:'pending', required:true},
  status:{type:String,enum:['pending','shipped','delivered'],default:'pending'}
   },{timestamps: true});

module.exports = mongoose.model('Order', orderSchema);
