import { Router } from 'express';
import { query } from '../../config/db.js';
import { authenticate } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Enforce authenticated candidate/student context
router.use(authenticate);

/**
 * Configure / Get Profile details
 * GET /api/v1/student/profile
 */
router.get('/profile', async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Fetch user profile link
    const studentRes = await query('SELECT * FROM students WHERE user_id = ?', [userId]);
    let student = studentRes.rows[0];

    if (!student) {
      // Create student entry on the fly if missing (default backfill)
      const studentId = uuidv4();
      await query(
        'INSERT INTO students (id, user_id, cgpa, backlogs) VALUES (?, ?, 7.50, 0)',
        [studentId, userId]
      );
      const newStudentRes = await query('SELECT * FROM students WHERE id = ?', [studentId]);
      student = newStudentRes.rows[0];
    }

    const [profileRes, skillsRes] = await Promise.all([
      query('SELECT * FROM student_profiles WHERE student_id = ?', [student.id]),
      query('SELECT * FROM student_skills WHERE student_id = ?', [student.id])
    ]);

    res.json({
      success: true,
      profile: {
        ...student,
        headline: profileRes.rows[0]?.headline || '',
        bio: profileRes.rows[0]?.bio || '',
        resumeUrl: profileRes.rows[0]?.resume_url || '',
        skills: skillsRes.rows
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Add / Update Student Skill
 * POST /api/v1/student/skills
 */
router.post('/skills', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { skillName, proficiency } = req.body;

    if (!skillName) throw new AppError('Skill name is required', 400);

    const studentRes = await query('SELECT id FROM students WHERE user_id = ?', [userId]);
    const studentId = studentRes.rows[0]?.id;
    if (!studentId) throw new AppError('Student profile record not found', 404);

    const id = uuidv4();
    await query(
      `INSERT INTO student_skills (id, student_id, skill_name, proficiency)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE proficiency = VALUES(proficiency)`,
      [id, studentId, skillName, proficiency || 'beginner']
    );

    res.status(201).json({ success: true, message: 'Skill registered successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
