const express=require("express");
const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");
const User=require("../models/User");
const {protect}=require("../middleware/auth");

const router=express.Router();

function makeToken(user){
  return jwt.sign({id:user._id,role:user.role},process.env.JWT_SECRET,{expiresIn:"7d"});
}

router.post("/register",function(req,res){
  const name=req.body.name;
  const email=req.body.email;
  const password=req.body.password;
  const role=req.body.role||"Student";

  if(!name||!email||!password){
    res.status(400).json({message:"Name, email and password are required"});
    return;
  }

  if(["Student","Instructor"].indexOf(role)===-1){
    res.status(400).json({message:"Invalid role selection"});
    return;
  }

  User.findOne({email:email.toLowerCase()})
    .then(function(existing){
      if(existing){
        res.status(400).json({message:"Email already registered"});
        return null;
      }
      return bcrypt.hash(password,10);
    })
    .then(function(hash){
      if(!hash)return null;
      const user=new User({name:name,email:email,passwordHash:hash,role:role});
      return user.save();
    })
    .then(function(saved){
      if(!saved)return;
      res.status(201).json({
        token:makeToken(saved),
        user:{id:saved._id,name:saved.name,email:saved.email,role:saved.role,bio:saved.bio}
      });
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/login",function(req,res){
  const email=req.body.email;
  const password=req.body.password;

  if(!email||!password){
    res.status(400).json({message:"Email and password are required"});
    return;
  }

  let foundUser=null;
  User.findOne({email:email.toLowerCase()})
    .then(function(user){
      if(!user||!user.isActive){
        res.status(401).json({message:"Invalid credentials or deactivated account"});
        return null;
      }
      foundUser=user;
      return bcrypt.compare(password,user.passwordHash);
    })
    .then(function(isMatch){
      if(isMatch===null)return;
      if(!isMatch){
        res.status(401).json({message:"Invalid credentials"});
        return;
      }
      res.status(200).json({
        token:makeToken(foundUser),
        user:{id:foundUser._id,name:foundUser.name,email:foundUser.email,role:foundUser.role,bio:foundUser.bio}
      });
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/reset-password",function(req,res){
  const email=req.body.email;
  const newPassword=req.body.newPassword;

  if(!email||!newPassword){
    res.status(400).json({message:"Email and new password are required"});
    return;
  }

  User.findOne({email:email.toLowerCase()})
    .then(function(user){
      if(!user){
        res.status(404).json({message:"Account not found"});
        return null;
      }
      return bcrypt.hash(newPassword,10).then(function(hash){
        user.passwordHash=hash;
        return user.save();
      });
    })
    .then(function(updated){
      if(updated){
        res.status(200).json({message:"Password reset successful"});
      }
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/profile",protect,function(req,res){
  res.status(200).json(req.user);
});

router.put("/profile",protect,function(req,res){
  const name=req.body.name;
  const bio=req.body.bio;

  User.findById(req.user._id)
    .then(function(user){
      if(name)user.name=name;
      if(bio!==undefined)user.bio=bio;
      return user.save();
    })
    .then(function(saved){
      res.status(200).json({id:saved._id,name:saved.name,email:saved.email,role:saved.role,bio:saved.bio});
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

module.exports=router;
