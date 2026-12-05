const express=require("express");
const mongoose=require("mongoose");
const cors=require("cors");
const path=require("path");
require("dotenv").config();

const authRoutes=require("./routes/authRoutes");
const courseRoutes=require("./routes/courseRoutes");
const assessmentRoutes=require("./routes/assessmentRoutes");
const adminRoutes=require("./routes/adminRoutes");

const app=express();
const PORT=process.env.PORT||5000;

app.use(cors());
app.use(express.json());

app.use("/api/auth",authRoutes);
app.use("/api/courses",courseRoutes);
app.use("/api/assessments",assessmentRoutes);
app.use("/api/admin",adminRoutes);

app.use(express.static(path.join(__dirname,"../client")));

app.use("/api/*",function(req,res){
  res.status(404).json({message:"API route not found"});
});

app.use(function(err,req,res,next){
  console.error(err.stack);
  res.status(500).json({message:"Internal server error"});
});

mongoose.connect(process.env.MONGO_URI)
  .then(function(){
    console.log("MongoDB connected");
    app.listen(PORT,function(){
      console.log("LMS server running on http://localhost:"+PORT);
    });
  })
  .catch(function(err){
    console.error("MongoDB connection error:",err.message);
  });
