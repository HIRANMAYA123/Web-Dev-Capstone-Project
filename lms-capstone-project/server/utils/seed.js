const mongoose=require("mongoose");
const bcrypt=require("bcryptjs");
require("dotenv").config();

const User=require("../models/User");
const Course=require("../models/Course");
const Assignment=require("../models/Assignment");
const Quiz=require("../models/Quiz");

mongoose.connect(process.env.MONGO_URI)
  .then(function(){
    return Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Assignment.deleteMany({}),
      Quiz.deleteMany({})
    ]);
  })
  .then(function(){
    return bcrypt.hash("Pass@123",10);
  })
  .then(function(hash){
    return User.insertMany([
      {name:"Platform Admin",email:"admin@lms.com",passwordHash:hash,role:"Admin",bio:"System Administrator"},
      {name:"Prof. Sharma",email:"instructor@lms.com",passwordHash:hash,role:"Instructor",bio:"Full-Stack Web Instructor"},
      {name:"Rohan Verma",email:"student@lms.com",passwordHash:hash,role:"Student",bio:"BCA Computer Science Student"}
    ]);
  })
  .then(function(users){
    const instructor=users[1];
    return Course.create({
      title:"Full-Stack Web Development Bootcamp",
      description:"Learn HTML, CSS, JavaScript, Node.js, Express and MongoDB from scratch.",
      category:"Web Development",
      level:"Beginner",
      instructorId:instructor._id,
      status:"published",
      sections:[
        {
          title:"Module 1: Frontend Basics",
          order:1,
          lessons:[
            {title:"HTML5 & Semantic Tags",type:"video",resourceUrl:"https://www.youtube.com/embed/UB1O30fR-EE",order:1},
            {title:"CSS Flexbox & Grid Notes",type:"notes",resourceUrl:"https://developer.mozilla.org/en-US/docs/Web/CSS",order:2}
          ]
        },
        {
          title:"Module 2: Node & MongoDB",
          order:2,
          lessons:[
            {title:"Express REST API Setup",type:"video",resourceUrl:"https://www.youtube.com/embed/L72fhGm1tfE",order:1}
          ]
        }
      ]
    });
  })
  .then(function(course){
    return Promise.all([
      Assignment.create({
        courseId:course._id,
        title:"Build a Personal Portfolio Page",
        instructions:"Submit your GitHub repository link with responsive HTML and CSS.",
        dueDate:new Date(Date.now()+7*24*60*60*1000),
        marks:50
      }),
      Quiz.create({
        courseId:course._id,
        title:"Web Fundamentals Quiz",
        questions:[
          {
            questionText:"Which HTTP method is used to create a new resource?",
            options:["GET","POST","DELETE","HEAD"],
            correctIndex:1
          },
          {
            questionText:"Which database stores data in JSON-like BSON documents?",
            options:["MySQL","MongoDB","PostgreSQL","SQLite"],
            correctIndex:1
          }
        ]
      })
    ]);
  })
  .then(function(){
    console.log("Demo data seeded successfully");
    process.exit(0);
  })
  .catch(function(err){
    console.error("Seed error:",err.message);
    process.exit(1);
  });
