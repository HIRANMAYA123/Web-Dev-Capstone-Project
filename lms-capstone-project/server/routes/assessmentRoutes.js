const express=require("express");
const Assignment=require("../models/Assignment");
const Submission=require("../models/Submission");
const Quiz=require("../models/Quiz");
const QuizAttempt=require("../models/QuizAttempt");
const Enrollment=require("../models/Enrollment");
const Notification=require("../models/Notification");
const {protect,authorizeRoles}=require("../middleware/auth");

const router=express.Router();

router.get("/course/:courseId",protect,function(req,res){
  Promise.all([
    Assignment.find({courseId:req.params.courseId}),
    Quiz.find({courseId:req.params.courseId})
  ])
    .then(function(results){
      res.status(200).json({assignments:results[0],quizzes:results[1]});
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/assignments",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const courseId=req.body.courseId;
  const title=req.body.title;
  const instructions=req.body.instructions;
  const dueDate=req.body.dueDate;
  const marks=req.body.marks||100;

  if(!courseId||!title||!instructions||!dueDate){
    res.status(400).json({message:"All assignment fields are required"});
    return;
  }

  const item=new Assignment({
    courseId:courseId,
    title:title,
    instructions:instructions,
    dueDate:dueDate,
    marks:marks
  });

  item.save()
    .then(function(saved){
      Enrollment.find({courseId:courseId}).then(function(list){
        for(let i=0;i<list.length;i++){
          Notification.create({
            userId:list[i].studentId,
            message:"New assignment posted: "+title
          });
        }
      });
      res.status(201).json(saved);
    })
    .catch(function(err){
      res.status(400).json({message:err.message});
    });
});

router.post("/assignments/:id/submit",protect,authorizeRoles("Student"),function(req,res){
  const contentUrl=req.body.contentUrl;
  if(!contentUrl){
    res.status(400).json({message:"Submission link or text is required"});
    return;
  }

  Submission.findOne({assignmentId:req.params.id,studentId:req.user._id})
    .then(function(existing){
      if(existing){
        existing.contentUrl=contentUrl;
        existing.status="submitted";
        return existing.save();
      }
      const sub=new Submission({
        assignmentId:req.params.id,
        studentId:req.user._id,
        contentUrl:contentUrl
      });
      return sub.save();
    })
    .then(function(saved){
      res.status(201).json(saved);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/assignments/:id/submissions",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  Submission.find({assignmentId:req.params.id}).populate("studentId","name email")
    .then(function(items){
      res.status(200).json(items);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/my-submissions",protect,authorizeRoles("Student"),function(req,res){
  Submission.find({studentId:req.user._id}).populate("assignmentId","title marks")
    .then(function(items){
      res.status(200).json(items);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.put("/submissions/:id/grade",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const score=req.body.score;
  const feedback=req.body.feedback||"";

  if(score===undefined||score===null){
    res.status(400).json({message:"Score is required"});
    return;
  }

  Submission.findById(req.params.id)
    .then(function(sub){
      if(!sub){
        res.status(404).json({message:"Submission not found"});
        return null;
      }
      sub.score=Number(score);
      sub.feedback=feedback;
      sub.status="graded";
      return sub.save();
    })
    .then(function(updated){
      if(updated){
        Notification.create({
          userId:updated.studentId,
          message:"Your assignment was graded. Score: "+updated.score
        });
        res.status(200).json(updated);
      }
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.post("/quizzes",protect,authorizeRoles("Instructor","Admin"),function(req,res){
  const courseId=req.body.courseId;
  const title=req.body.title;
  const questions=req.body.questions;

  if(!courseId||!title||!questions||!questions.length){
    res.status(400).json({message:"Course, title and questions are required"});
    return;
  }

  const quiz=new Quiz({courseId:courseId,title:title,questions:questions});
  quiz.save()
    .then(function(saved){
      res.status(201).json(saved);
    })
    .catch(function(err){
      res.status(400).json({message:err.message});
    });
});

router.post("/quizzes/:id/attempt",protect,authorizeRoles("Student"),function(req,res){
  const answers=req.body.answers||[];

  Quiz.findById(req.params.id)
    .then(function(quiz){
      if(!quiz){
        res.status(404).json({message:"Quiz not found"});
        return null;
      }
      let score=0;
      for(let i=0;i<quiz.questions.length;i++){
        if(Number(answers[i])===quiz.questions[i].correctIndex){
          score+=1;
        }
      }
      const attempt=new QuizAttempt({
        quizId:quiz._id,
        studentId:req.user._id,
        answers:answers,
        score:score,
        total:quiz.questions.length
      });
      return attempt.save();
    })
    .then(function(saved){
      if(saved)res.status(201).json(saved);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

router.get("/my-quiz-attempts",protect,authorizeRoles("Student"),function(req,res){
  QuizAttempt.find({studentId:req.user._id}).populate("quizId","title")
    .then(function(items){
      res.status(200).json(items);
    })
    .catch(function(err){
      res.status(500).json({message:err.message});
    });
});

module.exports=router;
