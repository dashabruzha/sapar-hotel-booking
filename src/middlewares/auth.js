const jwt=require('jsonwebtoken');const {User}=require('../models');
async function auth(req,res,next){
 const h=req.get('authorization')||'';
 if(!h.startsWith('Bearer '))return res.status(401).json({error:'Войдите в аккаунт'});
 try{const p=jwt.verify(h.slice(7),process.env.JWT_SECRET,{algorithms:['HS256'],issuer:'sapar'});req.user=await User.findById(p.sub).lean();if(!req.user)throw Error();next();}
 catch{return res.status(401).json({error:'Сессия истекла. Войдите снова'});}
}
const roleGuard=(role)=>(req,res,next)=>req.user.role===role?next():res.status(403).json({error:'Недостаточно прав'});
module.exports={auth,roleGuard};
