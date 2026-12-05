const API="/api";
let currentUser=JSON.parse(localStorage.getItem("lms_user")||"null");
let token=localStorage.getItem("lms_token")||"";
let activeCourse=null;
let activeLesson=null;

function showToast(msg){
  const toast=document.getElementById("toast");
  toast.textContent=msg;
  toast.classList.remove("hidden");
  setTimeout(function(){
    toast.classList.add("hidden");
  },3000);
}

function apiFetch(path,options){
  const opts=options||{};
  opts.headers=opts.headers||{};
  opts.headers["Content-Type"]="application/json";
  if(token){
    opts.headers["Authorization"]="Bearer "+token;
  }
  return fetch(API+path,opts).then(function(res){
    return res.json().then(function(data){
      if(!res.ok){
        throw new Error(data.message||"Request failed");
      }
      return data;
    });
  });
}

function renderNav(){
  const nav=document.getElementById("navLinks");
  let html="<button onclick=\"showView('landing')\">Home</button>";
  html+="<button onclick=\"showView('catalogue')\">Courses</button>";

  if(!currentUser){
    html+="<button onclick=\"showView('auth')\">Login / Register</button>";
  }else{
    if(currentUser.role==="Student"){
      html+="<button onclick=\"showView('student')\">Student Dashboard</button>";
    }
    if(currentUser.role==="Instructor"){
      html+="<button onclick=\"showView('instructor')\">Instructor Dashboard</button>";
    }
    if(currentUser.role==="Admin"){
      html+="<button onclick=\"showView('admin')\">Admin Panel</button>";
    }
    html+="<button onclick=\"showView('profile')\">Profile & Alerts</button>";
    html+="<button onclick=\"logoutUser()\">Logout ("+currentUser.name+")</button>";
  }
  nav.innerHTML=html;
}

function showView(viewName){
  const views=document.querySelectorAll(".view");
  for(let i=0;i<views.length;i++){
    views[i].classList.add("hidden");
  }
  const target=document.getElementById("view-"+viewName);
  if(!target){
    document.getElementById("view-notfound").classList.remove("hidden");
    return;
  }
  target.classList.remove("hidden");

  if(viewName==="catalogue")loadCatalogue();
  if(viewName==="student")loadStudentDashboard();
  if(viewName==="instructor")loadInstructorDashboard();
  if(viewName==="admin")loadAdminDashboard();
  if(viewName==="profile")loadProfileView();
}

function logoutUser(){
  localStorage.removeItem("lms_token");
  localStorage.removeItem("lms_user");
  token="";
  currentUser=null;
  renderNav();
  showView("landing");
  showToast("Logged out");
}

document.getElementById("loginForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    email:document.getElementById("loginEmail").value.trim(),
    password:document.getElementById("loginPassword").value
  };
  apiFetch("/auth/login",{method:"POST",body:JSON.stringify(payload)})
    .then(function(data){
      token=data.token;
      currentUser=data.user;
      localStorage.setItem("lms_token",token);
      localStorage.setItem("lms_user",JSON.stringify(currentUser));
      renderNav();
      showToast("Welcome "+currentUser.name);
      if(currentUser.role==="Instructor")showView("instructor");
      else if(currentUser.role==="Admin")showView("admin");
      else showView("student");
    })
    .catch(function(err){
      showToast(err.message);
    });
});

document.getElementById("registerForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    name:document.getElementById("regName").value.trim(),
    email:document.getElementById("regEmail").value.trim(),
    password:document.getElementById("regPassword").value,
    role:document.getElementById("regRole").value
  };
  apiFetch("/auth/register",{method:"POST",body:JSON.stringify(payload)})
    .then(function(data){
      token=data.token;
      currentUser=data.user;
      localStorage.setItem("lms_token",token);
      localStorage.setItem("lms_user",JSON.stringify(currentUser));
      renderNav();
      showToast("Account created");
      showView(currentUser.role==="Instructor"?"instructor":"student");
    })
    .catch(function(err){
      showToast(err.message);
    });
});

document.getElementById("resetForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    email:document.getElementById("resetEmail").value.trim(),
    newPassword:document.getElementById("resetNewPass").value
  };
  apiFetch("/auth/reset-password",{method:"POST",body:JSON.stringify(payload)})
    .then(function(data){
      showToast(data.message);
      document.getElementById("resetForm").reset();
    })
    .catch(function(err){
      showToast(err.message);
    });
});

function loadCatalogue(){
  const search=document.getElementById("searchInput").value.trim();
  const category=document.getElementById("categoryInput").value.trim();
  let query="?";
  if(search)query+="search="+encodeURIComponent(search)+"&";
  if(category)query+="category="+encodeURIComponent(category);

  apiFetch("/courses"+query)
    .then(function(courses){
      const grid=document.getElementById("catalogueGrid");
      if(!courses.length){
        grid.innerHTML="<p>No courses found.</p>";
        return;
      }
      let html="";
      for(let i=0;i<courses.length;i++){
        const c=courses[i];
        const instName=c.instructorId?c.instructorId.name:"Instructor";
        html+="<div class='card'>";
        html+="<span class='badge'>"+c.category+" | "+c.level+"</span>";
        html+="<h3>"+c.title+"</h3>";
        html+="<p>"+c.description+"</p>";
        html+="<p class='small-note'>By "+instName+"</p>";
        html+="<button class='btn primary' onclick=\"viewCourseDetail('"+c._id+"')\">View Details</button>";
        html+="</div>";
      }
      grid.innerHTML=html;
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function viewCourseDetail(courseId){
  apiFetch("/courses/"+courseId)
    .then(function(c){
      showView("course-detail");
      const instName=c.instructorId?c.instructorId.name:"Instructor";
      let syllabusHtml="";
      for(let i=0;i<c.sections.length;i++){
        syllabusHtml+="<h4>"+c.sections[i].title+"</h4><ul>";
        for(let j=0;j<c.sections[i].lessons.length;j++){
          syllabusHtml+="<li>"+c.sections[i].lessons[j].title+" ("+c.sections[i].lessons[j].type+")</li>";
        }
        syllabusHtml+="</ul>";
      }
      if(!syllabusHtml)syllabusHtml="<p>No lessons added yet.</p>";

      let actionBtn="";
      if(currentUser&&currentUser.role==="Student"){
        actionBtn="<button class='btn primary' onclick=\"enrollInCourse('"+c._id+"')\">Enrol Now</button>";
      }else if(!currentUser){
        actionBtn="<button class='btn primary' onclick=\"showView('auth')\">Login as Student to Enrol</button>";
      }

      document.getElementById("courseDetailContent").innerHTML=
        "<span class='badge'>"+c.category+" | "+c.level+"</span>"+
        "<h2>"+c.title+"</h2>"+
        "<p>"+c.description+"</p>"+
        "<p class='small-note'>Instructor: "+instName+"</p>"+
        actionBtn+
        "<hr><h3>Course Syllabus</h3>"+syllabusHtml;
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function enrollInCourse(courseId){
  apiFetch("/courses/"+courseId+"/enroll",{method:"POST"})
    .then(function(){
      showToast("Enrolled successfully");
      showView("student");
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function loadStudentDashboard(){
  if(!currentUser||currentUser.role!=="Student")return;

  apiFetch("/courses/student/enrollments")
    .then(function(list){
      const box=document.getElementById("studentEnrollments");
      if(!list.length){
        box.innerHTML="<p>You have not enrolled in any courses yet.</p>";
        return;
      }
      let html="";
      for(let i=0;i<list.length;i++){
        const en=list[i];
        if(!en.courseId)continue;
        html+="<div class='list-item'>";
        html+="<h4>"+en.courseId.title+"</h4>";
        html+="<p>Progress: "+en.progress+"% ("+en.status+")</p>";
        html+="<div class='progress-bar'><div class='progress-fill' style='width:"+en.progress+"%'></div></div>";
        html+="<button class='btn primary' onclick=\"openCoursePlayer('"+en.courseId._id+"')\">Open Course Player</button>";
        html+="</div>";
      }
      box.innerHTML=html;
    });

  apiFetch("/assessments/my-submissions")
    .then(function(subs){
      const box=document.getElementById("studentSubmissions");
      if(!subs.length){
        box.innerHTML="<p class='small-note'>No assignment submissions yet.</p>";
        return;
      }
      let html="";
      for(let i=0;i<subs.length;i++){
        const s=subs[i];
        const title=s.assignmentId?s.assignmentId.title:"Assignment";
        html+="<div class='list-item'><b>"+title+"</b> - Status: "+s.status;
        if(s.status==="graded"){
          html+=" | Score: "+s.score+" ("+s.feedback+")";
        }
        html+="</div>";
      }
      box.innerHTML=html;
    });

  apiFetch("/assessments/my-quiz-attempts")
    .then(function(attempts){
      const box=document.getElementById("studentQuizAttempts");
      if(!attempts.length){
        box.innerHTML="<p class='small-note'>No quiz attempts yet.</p>";
        return;
      }
      let html="";
      for(let i=0;i<attempts.length;i++){
        const a=attempts[i];
        const qTitle=a.quizId?a.quizId.title:"Quiz";
        html+="<div class='list-item'><b>"+qTitle+"</b> - Score: "+a.score+" / "+a.total+"</div>";
      }
      box.innerHTML=html;
    });
}

function openCoursePlayer(courseId){
  Promise.all([
    apiFetch("/courses/"+courseId),
    apiFetch("/courses/student/enrollments"),
    apiFetch("/assessments/course/"+courseId)
  ])
    .then(function(results){
      activeCourse=results[0];
      const enrollments=results[1];
      const assessments=results[2];

      let currentEn=null;
      for(let i=0;i<enrollments.length;i++){
        if(enrollments[i].courseId&&enrollments[i].courseId._id===courseId){
          currentEn=enrollments[i];
          break;
        }
      }

      showView("player");
      document.getElementById("playerCourseTitle").textContent=activeCourse.title;
      document.getElementById("playerProgressText").textContent="Completion: "+(currentEn?currentEn.progress:0)+"%";

      let lessonHtml="";
      let firstLesson=null;
      for(let s=0;s<activeCourse.sections.length;s++){
        const sec=activeCourse.sections[s];
        lessonHtml+="<h4>"+sec.title+"</h4>";
        for(let l=0;l<sec.lessons.length;l++){
          const les=sec.lessons[l];
          if(!firstLesson)firstLesson=les;
          const done=currentEn&&currentEn.completedLessonIds.indexOf(les._id)!==-1;
          lessonHtml+="<div class='list-item'>";
          lessonHtml+="<button class='btn' onclick=\"selectLesson('"+les._id+"')\">"+(done?"[Done] ":"")+les.title+"</button>";
          lessonHtml+="</div>";
        }
      }
      document.getElementById("playerLessonList").innerHTML=lessonHtml||"<p>No lessons available.</p>";

      if(firstLesson)selectLesson(firstLesson._id);

      let assignHtml="";
      for(let a=0;a<assessments.assignments.length;a++){
        const item=assessments.assignments[a];
        assignHtml+="<div class='list-item'>";
        assignHtml+="<h4>"+item.title+" (Max: "+item.marks+")</h4>";
        assignHtml+="<p>"+item.instructions+"</p>";
        assignHtml+="<input type='text' id='subInput-"+item._id+"' placeholder='Paste GitHub/Drive link or answer text'>";
        assignHtml+="<button class='btn primary' onclick=\"submitAssignment('"+item._id+"')\">Submit Work</button>";
        assignHtml+="</div>";
      }
      document.getElementById("playerAssignments").innerHTML=assignHtml||"<p>No assignments.</p>";

      let quizHtml="";
      for(let q=0;q<assessments.quizzes.length;q++){
        const quiz=assessments.quizzes[q];
        quizHtml+="<div class='list-item'><h4>"+quiz.title+"</h4>";
        for(let qi=0;qi<quiz.questions.length;qi++){
          const ques=quiz.questions[qi];
          quizHtml+="<p><b>Q"+(qi+1)+": "+ques.questionText+"</b></p>";
          for(let oi=0;oi<ques.options.length;oi++){
            quizHtml+="<label style='display:block;margin-bottom:4px'><input type='radio' style='width:auto' name='quiz-"+quiz._id+"-q"+qi+"' value='"+oi+"'> "+ques.options[oi]+"</label>";
          }
        }
        quizHtml+="<button class='btn primary' onclick=\"submitQuiz('"+quiz._id+"',"+quiz.questions.length+")\">Submit Quiz</button></div>";
      }
      document.getElementById("playerQuizzes").innerHTML=quizHtml||"<p>No quizzes.</p>";
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function selectLesson(lessonId){
  if(!activeCourse)return;
  for(let s=0;s<activeCourse.sections.length;s++){
    const lessons=activeCourse.sections[s].lessons;
    for(let l=0;l<lessons.length;l++){
      if(lessons[l]._id===lessonId){
        activeLesson=lessons[l];
        break;
      }
    }
  }
  if(!activeLesson)return;

  document.getElementById("activeLessonTitle").textContent=activeLesson.title;
  document.getElementById("markCompleteBtn").classList.remove("hidden");

  if(activeLesson.type==="video"&&activeLesson.resourceUrl.indexOf("embed")!==-1){
    document.getElementById("activeLessonBody").innerHTML="<iframe src='"+activeLesson.resourceUrl+"' allowfullscreen></iframe>";
  }else{
    document.getElementById("activeLessonBody").innerHTML="<p>Resource Link: <a href='"+activeLesson.resourceUrl+"' target='_blank'>"+activeLesson.resourceUrl+"</a></p>";
  }
}

function markCurrentLessonComplete(){
  if(!activeCourse||!activeLesson)return;
  apiFetch("/courses/"+activeCourse._id+"/lessons/"+activeLesson._id+"/complete",{method:"POST"})
    .then(function(en){
      showToast("Lesson marked complete ("+en.progress+"%)");
      openCoursePlayer(activeCourse._id);
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function submitAssignment(assignmentId){
  const val=document.getElementById("subInput-"+assignmentId).value.trim();
  if(!val){
    showToast("Enter submission link or text");
    return;
  }
  apiFetch("/assessments/assignments/"+assignmentId+"/submit",{
    method:"POST",
    body:JSON.stringify({contentUrl:val})
  })
    .then(function(){
      showToast("Assignment submitted");
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function submitQuiz(quizId,qCount){
  const answers=[];
  for(let i=0;i<qCount;i++){
    const checked=document.querySelector("input[name='quiz-"+quizId+"-q"+i+"']:checked");
    answers.push(checked?Number(checked.value):-1);
  }
  apiFetch("/assessments/quizzes/"+quizId+"/attempt",{
    method:"POST",
    body:JSON.stringify({answers:answers})
  })
    .then(function(res){
      showToast("Quiz submitted! Score: "+res.score+" / "+res.total);
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function loadInstructorDashboard(){
  if(!currentUser)return;
  apiFetch("/courses/instructor/mine")
    .then(function(courses){
      const selects=["lessonCourseSelect","assignCourseSelect","quizCourseSelect"];
      let optHtml="";
      for(let i=0;i<courses.length;i++){
        optHtml+="<option value='"+courses[i]._id+"'>"+courses[i].title+"</option>";
      }
      for(let s=0;s<selects.length;s++){
        document.getElementById(selects[s]).innerHTML=optHtml||"<option value=''>Create a course first</option>";
      }

      const listBox=document.getElementById("instructorCoursesList");
      if(!courses.length){
        listBox.innerHTML="<p>No courses created yet.</p>";
        return;
      }
      let html="";
      for(let i=0;i<courses.length;i++){
        const c=courses[i];
        html+="<div class='list-item'>";
        html+="<h4>"+c.title+" ("+c.status+")</h4>";
        html+="<button class='btn' onclick=\"viewEnrolledStudents('"+c._id+"')\">Enrolled Students</button> ";
        html+="<button class='btn' onclick=\"viewCourseAssignmentsForGrading('"+c._id+"')\">Grade Submissions</button> ";
        html+="<button class='btn danger' onclick=\"deleteCourse('"+c._id+"')\">Delete</button>";
        html+="</div>";
      }
      listBox.innerHTML=html;
    })
    .catch(function(err){
      showToast(err.message);
    });
}

document.getElementById("createCourseForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    title:document.getElementById("cTitle").value.trim(),
    category:document.getElementById("cCategory").value.trim(),
    level:document.getElementById("cLevel").value,
    description:document.getElementById("cDesc").value.trim()
  };
  apiFetch("/courses",{method:"POST",body:JSON.stringify(payload)})
    .then(function(){
      showToast("Course published");
      document.getElementById("createCourseForm").reset();
      loadInstructorDashboard();
    })
    .catch(function(err){
      showToast(err.message);
    });
});

document.getElementById("addLessonForm").addEventListener("submit",function(e){
  e.preventDefault();
  const courseId=document.getElementById("lessonCourseSelect").value;
  const payload={
    sectionTitle:document.getElementById("secTitle").value.trim(),
    lessonTitle:document.getElementById("lesTitle").value.trim(),
    lessonType:document.getElementById("lesType").value,
    resourceUrl:document.getElementById("lesUrl").value.trim()
  };
  apiFetch("/courses/"+courseId+"/sections",{method:"POST",body:JSON.stringify(payload)})
    .then(function(){
      showToast("Lesson added");
      document.getElementById("addLessonForm").reset();
      loadInstructorDashboard();
    })
    .catch(function(err){
      showToast(err.message);
    });
});

document.getElementById("createAssignmentForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    courseId:document.getElementById("assignCourseSelect").value,
    title:document.getElementById("assignTitle").value.trim(),
    instructions:document.getElementById("assignInst").value.trim(),
    dueDate:document.getElementById("assignDue").value,
    marks:Number(document.getElementById("assignMarks").value)
  };
  apiFetch("/assessments/assignments",{method:"POST",body:JSON.stringify(payload)})
    .then(function(){
      showToast("Assignment created");
      document.getElementById("createAssignmentForm").reset();
    })
    .catch(function(err){
      showToast(err.message);
    });
});

document.getElementById("createQuizForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    courseId:document.getElementById("quizCourseSelect").value,
    title:document.getElementById("quizTitle").value.trim(),
    questions:[{
      questionText:document.getElementById("qText").value.trim(),
      options:[
        document.getElementById("qOpt0").value.trim(),
        document.getElementById("qOpt1").value.trim(),
        document.getElementById("qOpt2").value.trim(),
        document.getElementById("qOpt3").value.trim()
      ],
      correctIndex:Number(document.getElementById("qCorrect").value)
    }]
  };
  apiFetch("/assessments/quizzes",{method:"POST",body:JSON.stringify(payload)})
    .then(function(){
      showToast("Quiz created");
      document.getElementById("createQuizForm").reset();
    })
    .catch(function(err){
      showToast(err.message);
    });
});

function viewEnrolledStudents(courseId){
  apiFetch("/courses/"+courseId+"/students")
    .then(function(list){
      const area=document.getElementById("instructorReviewArea");
      if(!list.length){
        area.innerHTML="<p>No students enrolled yet.</p>";
        return;
      }
      let html="<h4>Enrolled Students</h4>";
      for(let i=0;i<list.length;i++){
        const st=list[i].studentId;
        html+="<div class='list-item'>"+st.name+" ("+st.email+") - Progress: "+list[i].progress+"%</div>";
      }
      area.innerHTML=html;
    });
}

function viewCourseAssignmentsForGrading(courseId){
  apiFetch("/assessments/course/"+courseId)
    .then(function(data){
      const area=document.getElementById("instructorReviewArea");
      if(!data.assignments.length){
        area.innerHTML="<p>No assignments in this course.</p>";
        return;
      }
      const firstAssign=data.assignments[0];
      return apiFetch("/assessments/assignments/"+firstAssign._id+"/submissions")
        .then(function(subs){
          if(!subs.length){
            area.innerHTML="<p>No student submissions for "+firstAssign.title+" yet.</p>";
            return;
          }
          let html="<h4>Submissions for: "+firstAssign.title+"</h4>";
          for(let i=0;i<subs.length;i++){
            const s=subs[i];
            html+="<div class='list-item'>";
            html+="<p><b>"+s.studentId.name+"</b>: "+s.contentUrl+"</p>";
            html+="<input type='number' id='gradeScore-"+s._id+"' placeholder='Marks' value='"+(s.score||"")+"'>";
            html+="<input type='text' id='gradeFb-"+s._id+"' placeholder='Feedback' value='"+(s.feedback||"")+"'>";
            html+="<button class='btn primary' onclick=\"gradeSubmission('"+s._id+"')\">Save Grade</button>";
            html+="</div>";
          }
          area.innerHTML=html;
        });
    });
}

function gradeSubmission(subId){
  const score=document.getElementById("gradeScore-"+subId).value;
  const feedback=document.getElementById("gradeFb-"+subId).value;
  apiFetch("/assessments/submissions/"+subId+"/grade",{
    method:"PUT",
    body:JSON.stringify({score:score,feedback:feedback})
  })
    .then(function(){
      showToast("Grade saved");
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function deleteCourse(courseId){
  if(!confirm("Delete this course permanently?"))return;
  apiFetch("/courses/"+courseId,{method:"DELETE"})
    .then(function(){
      showToast("Course deleted");
      loadInstructorDashboard();
    })
    .catch(function(err){
      showToast(err.message);
    });
}

function loadAdminDashboard(){
  if(!currentUser||currentUser.role!=="Admin")return;

  apiFetch("/admin/stats").then(function(st){
    document.getElementById("adminStats").innerHTML=
      "<div class='card'><h3>Total Users</h3><p>"+st.totalUsers+"</p></div>"+
      "<div class='card'><h3>Total Courses</h3><p>"+st.totalCourses+"</p></div>"+
      "<div class='card'><h3>Total Enrolments</h3><p>"+st.totalEnrollments+"</p></div>";
  });

  apiFetch("/admin/users").then(function(users){
    let html="";
    for(let i=0;i<users.length;i++){
      const u=users[i];
      html+="<div class='list-item'>";
      html+=u.name+" ("+u.role+") - "+(u.isActive?"Active":"Deactivated")+" ";
      if(u.role!=="Admin"){
        html+="<button class='btn' onclick=\"toggleUser('"+u._id+"')\">Toggle Status</button>";
      }
      html+="</div>";
    }
    document.getElementById("adminUsersList").innerHTML=html;
  });

  apiFetch("/admin/courses").then(function(courses){
    let html="";
    for(let i=0;i<courses.length;i++){
      const c=courses[i];
      html+="<div class='list-item'>"+c.title+" ("+c.status+") ";
      html+="<button class='btn danger' onclick=\"adminDeleteCourse('"+c._id+"')\">Delete</button></div>";
    }
    document.getElementById("adminCoursesList").innerHTML=html;
  });
}

function toggleUser(userId){
  apiFetch("/admin/users/"+userId+"/toggle",{method:"PUT"})
    .then(function(){
      showToast("User status updated");
      loadAdminDashboard();
    });
}

function adminDeleteCourse(courseId){
  if(!confirm("Remove this course?"))return;
  apiFetch("/courses/"+courseId,{method:"DELETE"})
    .then(function(){
      showToast("Course removed");
      loadAdminDashboard();
    });
}

function loadProfileView(){
  if(!currentUser)return;
  apiFetch("/auth/profile").then(function(u){
    document.getElementById("profName").value=u.name;
    document.getElementById("profEmail").value=u.email;
    document.getElementById("profRole").value=u.role;
    document.getElementById("profBio").value=u.bio||"";
  });

  apiFetch("/admin/notifications").then(function(list){
    const box=document.getElementById("notificationList");
    if(!list.length){
      box.innerHTML="<p>No notifications.</p>";
      return;
    }
    let html="";
    for(let i=0;i<list.length;i++){
      html+="<div class='list-item'>"+list[i].message+"</div>";
    }
    box.innerHTML=html;
  });
}

document.getElementById("profileForm").addEventListener("submit",function(e){
  e.preventDefault();
  const payload={
    name:document.getElementById("profName").value.trim(),
    bio:document.getElementById("profBio").value.trim()
  };
  apiFetch("/auth/profile",{method:"PUT",body:JSON.stringify(payload)})
    .then(function(u){
      currentUser.name=u.name;
      currentUser.bio=u.bio;
      localStorage.setItem("lms_user",JSON.stringify(currentUser));
      renderNav();
      showToast("Profile updated");
    });
});

renderNav();
showView("landing");
