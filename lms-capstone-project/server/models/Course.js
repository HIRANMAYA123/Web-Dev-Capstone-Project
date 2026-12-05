const mongoose=require("mongoose");

const lessonSchema=new mongoose.Schema({
  title:{type:String,required:true},
  type:{type:String,enum:["video","pdf","notes"],default:"video"},
  resourceUrl:{type:String,required:true},
  order:{type:Number,default:1}
});

const sectionSchema=new mongoose.Schema({
  title:{type:String,required:true},
  order:{type:Number,default:1},
  lessons:[lessonSchema]
});

const courseSchema=new mongoose.Schema({
  title:{type:String,required:true,trim:true},
  description:{type:String,required:true},
  category:{type:String,required:true,trim:true},
  level:{type:String,enum:["Beginner","Intermediate","Advanced"],default:"Beginner"},
  thumbnail:{type:String,default:"https://via.placeholder.com/400x200?text=Course"},
  instructorId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
  status:{type:String,enum:["draft","published","deactivated"],default:"draft"},
  sections:[sectionSchema]
},{timestamps:true});

module.exports=mongoose.model("Course",courseSchema);
