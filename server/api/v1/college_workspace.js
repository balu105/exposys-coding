import express from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import crypto from 'crypto';

const router = express.Router();

// Middleware: Restrict to college admin and resolve tenant boundary
router.use(authorize(['admin']));

// ── 1. COMPANY DRIVE INVITATIONS ─────────────────────────────

// GET /invitations - List all drives targeting this college
router.get('/invitations', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    if (!tenantId) throw new AppError('Tenant boundary not resolved', 400);

    // Get drives targeting this college tenant via drive_colleges map
    const { rows: invitations } = await query(
      `SELECT cd.*, c.name AS company_name, c.logo_url AS company_logo,
              COALESCE(cdi.status, 'pending') AS invitation_status, cdi.remarks AS invitation_remarks
       FROM campus_drives cd
       JOIN companies c ON cd.company_id = c.id
       JOIN drive_colleges dc ON cd.id = dc.drive_id
       LEFT JOIN college_drive_invitations cdi ON cd.id = cdi.drive_id AND cdi.college_tenant_id = ?
       WHERE dc.college_tenant_id = ? AND cd.archived = 0 AND cd.status = 'active'`,
      [tenantId, tenantId]
    );

    res.json({ success: true, invitations });
  } catch (err) { next(err); }
});

// PUT /invitations/:id - Accept or reject a hiring drive invitation
router.put('/invitations/:id', async (req, res, next) => {
  try {
    const driveId = req.params.id;
    const tenantId = req.user.tenant_id;
    const { status, remarks } = req.body; // status: 'accepted' or 'rejected'

    if (!status) throw new AppError('Invitation status required', 400);

    await query(
      `INSERT INTO college_drive_invitations (id, drive_id, college_tenant_id, status, remarks)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE status = VALUES(status), remarks = VALUES(remarks)`,
      [crypto.randomUUID(), driveId, tenantId, status, remarks || null]
    );

    // If accepted, execute the Automatic Eligibility Verification Engine!
    if (status === 'accepted') {
      const { rows: driveRes } = await query(`SELECT * FROM campus_drives WHERE id = ?`, [driveId]);
      const drive = driveRes[0];

      if (drive) {
        // Fetch all students in this college
        const { rows: students } = await query(`SELECT * FROM students WHERE college_id = ?`, [tenantId]);

        for (let student of students) {
          // Verify eligibility parameters
          const meetsCgpa = student.cgpa >= drive.min_cgpa;
          const meetsBacklogs = student.backlogs <= drive.allowed_backlogs;
          const isEligible = meetsCgpa && meetsBacklogs;

          const eligibility = isEligible ? 'eligible' : 'disqualified';
          const reason = !meetsCgpa 
            ? `CGPA too low (Required: ${drive.min_cgpa}, Candidate: ${student.cgpa})`
            : (!meetsBacklogs ? `Backlogs count exceeded (Allowed: ${drive.allowed_backlogs}, Candidate: ${student.backlogs})` : 'Criteria met');

          await query(
            `INSERT INTO student_drive_approvals (id, drive_id, student_id, eligibility_status, remarks)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE eligibility_status = VALUES(eligibility_status), remarks = VALUES(remarks)`,
            [crypto.randomUUID(), driveId, student.id, eligibility, reason]
          );

          // If eligible, automatically enroll them in the drive candidate pipeline!
          if (isEligible) {
            await query(
              `INSERT INTO drive_candidate_pipeline (id, drive_id, student_id, current_round_index, status, remarks)
               VALUES (?, ?, ?, 0, 'registered', 'Auto-eligible registration')
               ON DUPLICATE KEY UPDATE status = VALUES(status)`,
              [crypto.randomUUID(), driveId, student.id]
            );
          }
        }
      }
    }

    res.json({ success: true, message: `Hiring drive invitation successfully marked as ${status}` });
  } catch (err) { next(err); }
});

// ── 2. STUDENT ELIGIBILITY & APPROVALS ───────────────────────

// GET /eligibility - List students drive approvals
router.get('/eligibility', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { driveId } = req.query;

    if (!driveId) throw new AppError('Drive ID parameters required', 400);

    const { rows: approvals } = await query(
      `SELECT sda.*, u.full_name, u.email, s.cgpa, s.backlogs, b.name AS batch_name
       FROM student_drive_approvals sda
       JOIN students s ON sda.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN batches b ON s.batch_id = b.id
       WHERE sda.drive_id = ? AND s.college_id = ?`,
      [driveId, tenantId]
    );

    res.json({ success: true, approvals });
  } catch (err) { next(err); }
});

// PUT /eligibility/override - Manual override candidate approval
router.put('/eligibility/override', async (req, res, next) => {
  try {
    const { driveId, studentId, status, remarks } = req.body; // status: 'manual_approved' or 'disqualified'

    if (!driveId || !studentId || !status) {
      throw new AppError('Missing required parameters for eligibility override', 400);
    }

    await query(
      `UPDATE student_drive_approvals 
       SET eligibility_status = ?, remarks = ?
       WHERE drive_id = ? AND student_id = ?`,
      [status, remarks || 'Manual verification override', driveId, studentId]
    );

    // If overridden to manual_approved, register candidate in pipeline
    if (status === 'manual_approved') {
      await query(
        `INSERT INTO drive_candidate_pipeline (id, drive_id, student_id, current_round_index, status, remarks)
         VALUES (?, ?, ?, 0, 'registered', ?)
         ON DUPLICATE KEY UPDATE status = VALUES(status), remarks = VALUES(remarks)`,
        [crypto.randomUUID(), driveId, studentId, remarks || 'Manual placement registration']
      );
    } else {
      // Disqualified -> Remove from pipeline if present
      await query(`DELETE FROM drive_candidate_pipeline WHERE drive_id = ? AND student_id = ?`, [driveId, studentId]);
    }

    res.json({ success: true, message: 'Candidate eligibility overrides processed successfully' });
  } catch (err) { next(err); }
});

// ── 3. INTERNAL PRACTICE ASSESSMENTS ────────────────────────

// GET /practice - List practice assessments
router.get('/practice', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { rows: tests } = await query(
      `SELECT pa.*, t.title AS test_title, t.duration_minutes
       FROM practice_assessments pa
       JOIN tests t ON pa.test_id = t.id
       WHERE pa.college_tenant_id = ? ORDER BY pa.created_at DESC`,
      [tenantId]
    );

    res.json({ success: true, tests });
  } catch (err) { next(err); }
});

// POST /practice - Create mock preparation exam
router.post('/practice', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;
    const { testId, title, type, is_mandatory } = req.body;

    if (!testId || !title) throw new AppError('Missing test credentials', 400);

    const practiceId = crypto.randomUUID();
    await query(
      `INSERT INTO practice_assessments (id, college_tenant_id, test_id, title, type, is_mandatory)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [practiceId, tenantId, testId, title, type || 'coding', is_mandatory || 0]
    );

    res.json({ success: true, message: 'Mock practice assessment published successfully', practiceId });
  } catch (err) { next(err); }
});

// ── 4. ANALYTICS & REPORTS ───────────────────────────────────

// GET /analytics - Get academic placement summary stats
router.get('/analytics', async (req, res, next) => {
  try {
    const tenantId = req.user.tenant_id;

    // Student counts
    const { rows: studCount } = await query(`SELECT COUNT(*) AS count FROM students WHERE college_id = ?`, [tenantId]);
    // Offers received
    const { rows: offersCount } = await query(
      `SELECT COUNT(*) AS count 
       FROM drive_offers o
       JOIN students s ON o.student_id = s.id
       WHERE s.college_id = ?`,
      [tenantId]
    );
    // Placed percentage
    const total = studCount[0]?.count || 0;
    const placed = offersCount[0]?.count || 0;
    const pct = total > 0 ? Math.round((placed / total) * 100) : 0;

    // Highest and average salary package
    const { rows: salaryRes } = await query(
      `SELECT o.ctc 
       FROM drive_offers o
       JOIN students s ON o.student_id = s.id
       WHERE s.college_id = ?`,
      [tenantId]
    );
    
    // Simple package metrics parser
    let highest = 0;
    let totalPackage = 0;
    let parsedCount = 0;
    
    for (let row of salaryRes) {
      const parsed = parseFloat(row.ctc.replace(/[^\d.]/g, ''));
      if (!isNaN(parsed)) {
        if (parsed > highest) highest = parsed;
        totalPackage += parsed;
        parsedCount++;
      }
    }
    const average = parsedCount > 0 ? Math.round(totalPackage / parsedCount) : 0;

    res.json({
      success: true,
      metrics: {
        total_students: total,
        placed_students: placed,
        placement_percentage: pct,
        highest_package: highest ? `${highest} LPA` : '0 LPA',
        average_package: average ? `${average} LPA` : '0 LPA'
      }
    });
  } catch (err) { next(err); }
});

export default router;
