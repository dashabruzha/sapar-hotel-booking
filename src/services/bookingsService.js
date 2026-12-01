const crypto=require('node:crypto');const {Hotel,Booking}=require('../models');
const queues=new Map();
// Serialize inventory updates per hotel within this single Node process.
async function withLock(key,fn){const prev=queues.get(key)||Promise.resolve();let release;const gate=new Promise(r=>release=r);const tail=prev.then(()=>gate);queues.set(key,tail);await prev;try{return await fn();}finally{release();if(queues.get(key)===tail)queues.delete(key);}}
const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
async function create(data,user){return withLock(data.hotel,async()=>{
 const h=await Hotel.findById(data.hotel).lean();if(!h)fail('Отель не найден',404);
 const room=h.rooms.find(r=>r.name===data.room);if(!room)fail('Номер не найден');
 const start=new Date(data.checkIn),end=new Date(data.checkOut);const today=new Date().toISOString().slice(0,10);
 const nights=(end-start)/86400000;if(data.checkIn<today||!Number.isInteger(nights)||nights<1||nights>30)fail('Выберите от 1 до 30 ночей, начиная с сегодняшнего дня');
 if(data.guests>room.capacity)fail('В номере недостаточно мест');
 const n=await Booking.countDocuments({hotel:h._id,room:room.name,status:'confirmed',checkIn:{$lt:end},checkOut:{$gt:start}});
 if(n>=room.count)fail('На эти даты нет свободных номеров',409);
 return Booking.create({user:user._id,hotel:h._id,hotelName:h.name,city:h.city,image:h.image,room:room.name,checkIn:start,checkOut:end,guests:data.guests,nights,total:Math.round(h.price*room.multiplier)*nights,reference:'SP-'+crypto.randomBytes(4).toString('hex').toUpperCase()});
});}
module.exports={create,withLock};
