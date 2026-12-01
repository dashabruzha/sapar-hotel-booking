const mongoose = require('mongoose');
const { Schema } = mongoose;
const roomSchema = new Schema({name:{type:String,required:true},capacity:{type:Number,min:1,required:true},count:{type:Number,min:1,required:true},multiplier:{type:Number,min:1,default:1}}, {_id:false});
const hotelSchema = new Schema({
 name:{type:String,required:true,trim:true,minlength:2,maxlength:100},
 city:{type:String,required:true,trim:true,maxlength:60}, address:{type:String,required:true},
 price:{type:Number,required:true,min:1000,max:1000000}, rating:{type:Number,min:0,max:10,default:9},
 stars:{type:Number,min:1,max:5,default:4}, description:{type:String,required:true,maxlength:2000},
 image:{type:String,required:true}, tags:[String], rooms:{type:[roomSchema],validate:v=>v.length>0}
},{timestamps:true});
hotelSchema.index({city:1,price:1});
hotelSchema.index({name:1});
hotelSchema.index({name:'text',description:'text'});
const userSchema = new Schema({name:{type:String,required:true,trim:true},email:{type:String,required:true,unique:true,lowercase:true},passwordHash:{type:String,required:true,select:false},role:{type:String,enum:['guest','admin'],default:'guest'}},{timestamps:true});
const bookingSchema = new Schema({
 user:{type:Schema.Types.ObjectId,ref:'User',required:true}, hotel:{type:Schema.Types.ObjectId,ref:'Hotel',required:true},
 hotelName:{type:String,required:true},city:String,image:String,room:{type:String,required:true},
 checkIn:{type:Date,required:true},checkOut:{type:Date,required:true},guests:{type:Number,min:1,max:6,required:true},
 nights:{type:Number,min:1,required:true},total:{type:Number,required:true,min:0},
 status:{type:String,enum:['confirmed','cancelled'],default:'confirmed'},reference:{type:String,unique:true,required:true}
},{timestamps:true});
bookingSchema.index({user:1,createdAt:-1});
bookingSchema.index({hotel:1,room:1,status:1,checkIn:1,checkOut:1});
module.exports={Hotel:mongoose.model('Hotel',hotelSchema),User:mongoose.model('User',userSchema),Booking:mongoose.model('Booking',bookingSchema)};
