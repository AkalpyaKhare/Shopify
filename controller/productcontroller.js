const Product=require("../model/product");

const cloudinary=require("../config/cloudinary");

const getProducts= async(req,res) =>{
    try{
        const Products=await Product.find({});
        res.json(Products);
    }catch(error){
        res.status(500).json({message: 'server error'});

    }
};

const getProductById=async (req,res) =>{
    try{
        const product=await Product.findById(req.params.id);
        if(product){
            res.json(product);
        }else{
            res.status(404).json({message:'Product not found'});  
        }
    }catch(error){
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid product ID' });
        res.status(500).json({message:'Server Error'});
    }
};  

const createProduct=async (req,res) =>  {
    try{
        const {name,description,price,category,stock}=req.body;
        let imageUrl='';
        if(req.file){
            const result=await cloudinary.uploader.upload(req.file.path);
            console.log(result);
            imageUrl=result.secure_url;
        }
        const product= new Product({
            name,
            description,
            price,
            category,
            stock,
            imageUrl
        });
        const savedProduct=await product.save();
        res.status(201).json(savedProduct);

    }catch(error){
        if (error.name === 'CastError' || error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({message:'Server Error'});
    } 
};

const updateProduct=async(req,res)=>{
    try{
        const { name, description, price, category, stock } = req.body;
        const product= await Product.findById(req.params.id);
        if(product){
            if (name !== undefined) product.name = name;
            if (description !== undefined) product.description = description;
            if (price !== undefined) product.price = price;
            if (category !== undefined) product.category = category;
            if (stock !== undefined) product.stock = stock;
            if(req.file){
                const result=await cloudinary.uploader.upload(req.file.path);
                product.imageUrl=result.secure_url;               
            }
            const updatedProduct=await product.save();
            res.json(updatedProduct);    
        }else{
            res.status(404).json({message:'Product not found'});
        }
    }catch(error){
        if (error.name === 'CastError' || error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({message:'Server Error'});
    }
};

const deleteProduct = async (req,res) =>{
    try{
        const product=await Product.findById(req.params.id);
        if(product){
            await product.deleteOne();
            res.json({message:'Product Removed'});
        }else{
            res.status(404).json({message : 'Product not Found'});
        }
    }catch(error){
        if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid product ID' });
        res.status(500).json({message : 'server error'});
    }
};

module.exports={
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
}; 
