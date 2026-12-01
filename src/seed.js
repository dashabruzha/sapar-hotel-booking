const bcrypt=require('bcryptjs');const {Hotel,User,Booking}=require('./models');
async function seed(){
 await Promise.all([Hotel.init(),User.init(),Booking.init()]);
 if(!(await Hotel.countDocuments()))await Hotel.insertMany(require('../public/hotels.json'));
 if(process.env.SEED_DEMO==='true'||(process.env.NODE_ENV!=='production'&&process.env.SEED_DEMO!=='false')){
  for(const u of [{name:'Дарья',email:'daria@example.com',password:'Daria402!',role:'guest'},{name:'Администратор',email:'admin@sapar.local',password:'SaparAdmin402!',role:'admin'}]){
   if(!(await User.exists({email:u.email})))await User.create({name:u.name,email:u.email,role:u.role,passwordHash:await bcrypt.hash(u.password,12)});
  }
 }
 const email=process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
 const password=process.env.BOOTSTRAP_ADMIN_PASSWORD;
 if(email||password){
  if(!email||!password||password.length<12)throw Error('Bootstrap admin needs email and password of at least 12 characters');
  const existing=await User.findOne({email});
  if(existing&&existing.role!=='admin')throw Error('Bootstrap email already belongs to a guest');
  if(!existing)await User.create({name:'Администратор',email,role:'admin',passwordHash:await bcrypt.hash(password,12)});
 }
}
module.exports=seed;
