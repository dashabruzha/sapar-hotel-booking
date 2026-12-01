const bcrypt=require('bcryptjs');const jwt=require('jsonwebtoken');const {User}=require('../models');
const safe=u=>({_id:u._id,name:u.name,email:u.email,role:u.role});
const session=u=>({user:safe(u),token:jwt.sign({role:u.role},process.env.JWT_SECRET,{algorithm:'HS256',subject:String(u._id),issuer:'sapar',expiresIn:'2h'})});
exports.register=async(req,res)=>{const {name,email,password}=req.body;if(await User.exists({email}))return res.status(409).json({error:'Этот email уже зарегистрирован'});const u=await User.create({name,email,passwordHash:await bcrypt.hash(password,12),role:'guest'});res.status(201).json(session(u));};
exports.login=async(req,res)=>{const u=await User.findOne({email:req.body.email}).select('+passwordHash');if(!u||!await bcrypt.compare(req.body.password,u.passwordHash))return res.status(401).json({error:'Неверный email или пароль'});res.json(session(u));};
exports.profile=(req,res)=>res.json(safe(req.user));
