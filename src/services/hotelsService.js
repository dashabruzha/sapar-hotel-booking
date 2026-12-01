const {Hotel,Booking}=require('../models');
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
async function list(q){
 const filter={};if(q.city)filter.city=q.city;if(q.search)filter.$or=[{name:new RegExp(escape(q.search),'i')},{city:new RegExp(escape(q.search),'i')}];
 if(q.minPrice||q.maxPrice){filter.price={};if(q.minPrice)filter.price.$gte=+q.minPrice;if(q.maxPrice)filter.price.$lte=+q.maxPrice;}
 if(q.stars)filter.stars=+q.stars;if(q.rating)filter.rating={$gte:+q.rating};if(q.tag)filter.tags=String(q.tag);
 const sort={recommended:{rating:-1,_id:1},price_asc:{price:1,_id:1},price_desc:{price:-1,_id:1},name:{name:1,_id:1}}[q.sort]||{rating:-1,_id:1};
 const page=+q.page||1,limit=Math.min(100,+q.limit||6);
 // Availability is calculated before pagination so totals describe bookable hotels.
 const guests=+q.guests||1;
 let occupied=[];
 if(q.checkIn&&q.checkOut){if(new Date(q.checkOut)<=new Date(q.checkIn))throw Object.assign(Error('Дата выезда должна быть позже заезда'),{status:400});occupied=await Booking.aggregate([{$match:{status:'confirmed',checkIn:{$lt:new Date(q.checkOut)},checkOut:{$gt:new Date(q.checkIn)}}},{$group:{_id:{hotel:'$hotel',room:'$room'},count:{$sum:1}}}]);}
 if(q.checkIn&&q.checkOut){
  const candidates=await Hotel.find(filter).select('rooms').lean();
  const available=candidates.filter(h=>h.rooms.some(r=>r.capacity>=guests&&r.count>(occupied.find(o=>String(o._id.hotel)===String(h._id)&&o._id.room===r.name)?.count||0))).map(h=>h._id);
  filter._id={$in:available};
 }else filter.rooms={$elemMatch:{capacity:{$gte:guests}}};
 const [items,total]=await Promise.all([Hotel.find(filter).sort(sort).skip((page-1)*limit).limit(limit).lean(),Hotel.countDocuments(filter)]);
 return {items,pagination:{total,page,limit,pages:Math.max(1,Math.ceil(total/limit))}};
}
module.exports={list};
