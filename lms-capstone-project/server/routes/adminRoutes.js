const express=require("express");
const User=require("../models/User");
const Course=require("../models/Course");
const Enrollment=require("../models/Enrollment");
const Notification=require("../models/Notification");
const {protect,authorizeRoles}=require("../middleware/auth");

const router=express.Router();

router.get("/notifications",protect,function(req,res){
  Notification.find({userId:req.user._id}).sort({createdAt:-1})
    .then(function(list){
      res.status(200).json(list);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.put("/notifications/:id/read",protect,function(req,res){
  Notification.findOneAndUpdate({_id:req.params.id,userId:req.user._id},{isRead:true},{new:true})
    .then(function(item){
      res.status(200).json(item);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/stats",protect,authorizeRoles("Admin"),function(req,res){
  Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Enrollment.countDocuments()
  ])
    .then(function(counts){
      res.status(200).json({
        totalUsers:counts[0],
        totalCourses:counts[1],
        totalEnrollments:counts[2]
      });
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/users",protect,authorizeRoles("Admin"),function(req,res){
  User.find().select("-passwordHash").sort({createdAt:-1})
    .then(function(users){
      res.status(200).json(users);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.put("/users/:id/toggle",protect,authorizeRoles("Admin"),function(req,res){
  User.findById(req.params.id)
    .then(function(user){
      if(!user){
        res.status(404).json({message:"User not found"});
        return null;
      }
      user.isActive=!user.isActive;
      return user.save();
    })
    .then(function(saved){
      if(saved)res.status(200).json(saved);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/courses",protect,authorizeRoles("Admin"),function(req,res){
  Course.find().populate("instructorId","name email").sort({createdAt:-1})
    .then(function(courses){
      res.status(200).json(courses);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

module.exports=router;
