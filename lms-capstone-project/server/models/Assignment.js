const mongoose=require("mongoose");

const assignmentSchema=new mongoose.Schema({
  courseId:{type:mongoose.Schema.Types.ObjectId,ref:"Course",required:true},
  title:{type:String,required:true},
  instructions:{type:String,required:true},
  dueDate:{type:Date,required:true},
  marks:{type:Number,default:100}
},{timestamps:true});

module.exports=mongoose.model("Assignment",assignmentSchema);
