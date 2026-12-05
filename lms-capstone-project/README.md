# LearnHub - Learning Management System (Capstone Project 1)

Full-stack Learning Management System built with HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB (Mongoose).

## Features
- **Authentication & Role-Based Access Control**: Register, Login, Reset Password, Profile Settings, JWT token verification, and backend role guards for `Admin`, `Instructor`, and `Student`.
- **Course Catalogue & Discovery**: Search by title and filter by category, view course syllabus, and enrol without duplicates.
- **Course Builder & Learning Player**: Instructors create courses, sections, and lessons; students watch/open resources and track completion percentage.
- **Assignments & Quizzes**: Instructors post assignments and MCQs; students submit work and attempt quizzes; instructors grade submissions with feedback.
- **Notifications & Admin Panel**: Automated notifications for enrolments, new content, and grades; admin user activation/deactivation and course moderation.

## Folder Structure
```text
lms-capstone-project/
  client/
    index.html
    style.css
    app.js
  server/
    middleware/
      auth.js
    models/
      User.js
      Course.js
      Enrollment.js
      Assignment.js
      Submission.js
      Quiz.js
      QuizAttempt.js
      Notification.js
    routes/
      authRoutes.js
      courseRoutes.js
      assessmentRoutes.js
      adminRoutes.js
    utils/
      seed.js
    server.js
    package.json
    .env.example
  README.md
```

## Setup Instructions
1. Open a terminal inside `lms-capstone-project/server`.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and update `MONGO_URI` and `JWT_SECRET`.
4. Seed demo data: `npm run seed`.
5. Start the server: `npm start`.
6. Open `http://localhost:5000` in your browser.

## Demo Credentials
- **Admin**: `admin@lms.com` / `Pass@123`
- **Instructor**: `instructor@lms.com` / `Pass@123`
- **Student**: `student@lms.com` / `Pass@123`

## Key API Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Authenticate user and return JWT
- `GET /api/courses` - List and filter published courses
- `POST /api/courses` - Create course (Instructor/Admin)
- `POST /api/courses/:id/enroll` - Enrol student in course
- `POST /api/courses/:id/lessons/:lessonId/complete` - Mark lesson complete and recalculate progress
- `POST /api/assessments/assignments/:id/submit` - Submit student assignment
- `PUT /api/assessments/submissions/:id/grade` - Grade student submission
- `POST /api/assessments/quizzes/:id/attempt` - Auto-evaluate objective quiz attempt
- `GET /api/admin/stats` - Platform overview metrics (Admin)
