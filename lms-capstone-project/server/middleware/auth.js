const jwt=require("jsonwebtoken");
const User=require("../models/User");

function protect(req,res,next){
  const header=req.headers.authorization;
  if(!header||!header.startsWith("Bearer ")){
    res.status(401).json({message:"Not authorized, token missing"});
    return;
  }

  const token=header.split(" ")[1];
  try{
    const decoded=jwt.verify(token,process.env.JWT_SECRET);
    User.findById(decoded.id).select("-passwordHash")
      .then(function(user){
        if(!user||!user.isActive){
          res.status(401).json({message:"User inactive or not found"});
          return;
        }
        req.user=user;
        next();
      })
      .catch(function(){
        res.status(401).json({message:"Authorization failed"});
      });
  }catch(err){
    res.status(401).json({message:"Invalid token"});
  }
}

function authorizeRoles(){
  const allowedRoles=Array.prototype.slice.call(arguments);
  return function(req,res,next){
    if(!req.user||allowedRoles.indexOf(req.user.role)===-1){
      res.status(403).json({message:"Access denied for role: "+(req.user?req.user.role:"Guest")});
      return;
    }
    next();
  };
}

module.exports={protect:protect,authorizeRoles:authorizeRoles};
