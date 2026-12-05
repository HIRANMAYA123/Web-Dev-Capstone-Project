const mongoose=require("mongoose");

const submissionSchema=new mongoose.Schema({
  assignmentId:{type:mongoose.Schema.Types.ObjectId,ref:"Assignment",required:true},
  studentId:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
  contentUrl:{type:String,required:true},
  status:{type:String,enum:["submitted","graded"],default:"submitted"},
  score:{type:Number,default:null},
  feedback:{type:String,default:""}
},{timestamps:true});

module.exports=mongoose.model("Submission",submissionSchema);
