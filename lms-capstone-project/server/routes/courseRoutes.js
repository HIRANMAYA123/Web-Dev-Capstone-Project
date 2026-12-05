const express=require("express");
const Course=require("../models/Course");
const Enrollment=require("../models/Enrollment");
const Notification=require("../models/Notification");
const {protect,authorizeRoles}=require("../middleware/auth");

const router=express.Router();

router.get("/",function(req,res){
  const filter={status:"published"};
  if(req.query.category){
    filter.category=new RegExp(req.query.category,"i");
  }
  if(req.query.search){
    filter.title=new RegExp(req.query.search,"i");
  }

  Course.find(filter).populate("instructorId","name email")
    .then(function(courses){
      res.status(200).json(courses);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/instructor/mine",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const query=req.user.role==="Admin"?{}:{instructorId:req.user._id};
  Course.find(query).populate("instructorId","name")
    .then(function(courses){
      res.status(200).json(courses);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/:id",function(req,res){
  Course.findById(req.params.id).populate("instructorId","name email")
    .then(function(course){
      if(!course){
        res.status(404).json({message:"Course not found"});
        return;
      }
      res.status(200).json(course);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const title=req.body.title;
  const description=req.body.description;
  const category=req.body.category;
  const level=req.body.level||"Beginner";

  if(!title||!description||!category){
    res.status(400).json({message:"Title, description and category are required"});
    return;
  }

  const course=new Course({
    title:title,
    description:description,
    category:category,
    level:level,
    instructorId:req.user._id,
    status:"published",
    sections:[]
  });

  course.save()
    .then(function(saved){
      res.status(201).json(saved);
    })
    .catch(function(err){
      res.status(400).json({message:err.message});
    });
});

router.put("/:id",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  Course.findById(req.params.id)
    .then(function(course){
      if(!course){
        res.status(404).json({message:"Course not found"});
        return null;
      }
      if(req.user.role!=="Admin"&&String(course.instructorId)!==String(req.user._id)){
        res.status(403).json({message:"Not course owner"});
        return null;
      }
      if(req.body.title)course.title=req.body.title;
      if(req.body.description)course.description=req.body.description;
      if(req.body.category)course.category=req.body.category;
      if(req.body.status)course.status=req.body.status;
      return course.save();
    })
    .then(function(updated){
      if(updated)res.status(200).json(updated);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.delete("/:id",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  Course.findById(req.params.id)
    .then(function(course){
      if(!course){
        res.status(404).json({message:"Course not found"});
        return null;
      }
      if(req.user.role!=="Admin"&&String(course.instructorId)!==String(req.user._id)){
        res.status(403).json({message:"Not course owner"});
        return null;
      }
      return Course.findByIdAndDelete(req.params.id);
    })
    .then(function(deleted){
      if(deleted)res.status(200).json({message:"Course deleted"});
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/:id/sections",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const sectionTitle=req.body.sectionTitle;
  const lessonTitle=req.body.lessonTitle;
  const lessonType=req.body.lessonType||"video";
  const resourceUrl=req.body.resourceUrl;

  if(!sectionTitle||!lessonTitle||!resourceUrl){
    res.status(400).json({message:"Section title, lesson title and resource URL are required"});
    return;
  }

  Course.findById(req.params.id)
    .then(function(course){
      if(!course){
        res.status(404).json({message:"Course not found"});
        return null;
      }
      if(req.user.role!=="Admin"&&String(course.instructorId)!==String(req.user._id)){
        res.status(403).json({message:"Not course owner"});
        return null;
      }
      let section=null;
      for(let i=0;i<course.sections.length;i++){
        if(course.sections[i].title.toLowerCase()===sectionTitle.toLowerCase()){
          section=course.sections[i];
          break;
        }
      }
      if(!section){
        course.sections.push({
          title:sectionTitle,
          order:course.sections.length+1,
          lessons:[{title:lessonTitle,type:lessonType,resourceUrl:resourceUrl,order:1}]
        });
      }else{
        section.lessons.push({
          title:lessonTitle,
          type:lessonType,
          resourceUrl:resourceUrl,
          order:section.lessons.length+1
        });
      }
      return course.save();
    })
    .then(function(updated){
      if(updated){
        Enrollment.find({courseId:updated._id}).then(function(list){
          for(let i=0;i<list.length;i++){
            Notification.create({
              userId:list[i].studentId,
              message:"New lesson added in "+updated.title+": "+lessonTitle
            });
          }
        });
        res.status(201).json(updated);
      }
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/:id/enroll",protect,authorizeRoles("Student"),function(req,res){
  Enrollment.findOne({studentId:req.user._id,courseId:req.params.id})
    .then(function(existing){
      if(existing){
        res.status(400).json({message:"Already enrolled in this course"});
        return null;
      }
      const enrollment=new Enrollment({
        studentId:req.user._id,
        courseId:req.params.id,
        completedLessonIds:[],
        progress:0,
        status:"in-progress"
      });
      return enrollment.save();
    })
    .then(function(saved){
      if(saved){
        Notification.create({
          userId:req.user._id,
          message:"Successfully enrolled in course"
        });
        res.status(201).json(saved);
      }
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/student/enrollments",protect,authorizeRoles("Student"),function(req,res){
  Enrollment.find({studentId:req.user._id}).populate("courseId")
    .then(function(items){
      res.status(200).json(items);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/:id/students",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  Enrollment.find({courseId:req.params.id}).populate("studentId","name email")
    .then(function(items){
      res.status(200).json(items);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/:id/lessons/:lessonId/complete",protect,authorizeRoles("Student"),function(req,res){
  let currentCourse=null;
  Course.findById(req.params.id)
    .then(function(course){
      if(!course){
        res.status(404).json({message:"Course not found"});
        return null;
      }
      currentCourse=course;
      return Enrollment.findOne({studentId:req.user._id,courseId:req.params.id});
    })
    .then(function(enrollment){
      if(!currentCourse)return null;
      if(!enrollment){
        res.status(400).json({message:"Enroll in course first"});
        return null;
      }
      if(enrollment.completedLessonIds.indexOf(req.params.lessonId)===-1){
        enrollment.completedLessonIds.push(req.params.lessonId);
      }
      let totalLessons=0;
      for(let i=0;i<currentCourse.sections.length;i++){
        totalLessons+=currentCourse.sections[i].lessons.length;
      }
      const pct=totalLessons>0?Math.round((enrollment.completedLessonIds.length/totalLessons)*100):100;
      enrollment.progress=pct>100?100:pct;
      if(enrollment.progress===100){
        enrollment.status="completed";
      }
      return enrollment.save();
    })
    .then(function(updated){
      if(updated)res.status(200).json(updated);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

module.exports=router;
