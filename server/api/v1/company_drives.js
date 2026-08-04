import express from 'express';
import { query } from '../../config/db.js';
import { authorize } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import crypto from 'crypto';

const router = express.Router();

// Middleware: Verify role and resolve companyId
router.use(authorize(['admin', 'recruiter']));

const getCompanyId = async (req) => {
  const tenantId = req.user.tenant_id;
  if (!tenantId) throw new AppError('Tenant boundary not resolved', 400);

  const { rows } = await query('SELECT id FROM companies WHERE tenant_id = ?', [tenantId]);
  if (!rows[0]) throw new AppError('Company profile not found for this tenant', 404);
  return rows[0].id;
};

// ── 1. CAMPUS HIRING DRIVES ──────────────────────────────────

// GET /drives - List all drives
router.get('/drives', async (req, res, next) => {
  try {
    const companyId = await getCompanyId(req);
    const { rows: drives } = await query(
      `SELECT * FROM campus_drives WHERE company_id = ? AND archived = 0 ORDER BY created_at DESC`,
      [companyId]
    );

    // Fetch target colleges for each drive
    for (let drive of drives) {
      const { rows: colleges } = await query(
        `SELECT dc.*, t.name AS college_name 
         FROM drive_colleges dc
         JOIN tenants t ON dc.college_tenant_id = t.id
         WHERE dc.drive_id = ?`,
        [drive.id]
      );
      drive.colleges = colleges;
    }

    res.json({ success: true, drives });
  } catch (err) { next(err); }
});

// POST /drives - Create a new drive
router.post('/drives', async (req, res, next) => {
  try {
    const companyId = await getCompanyId(req);
    const {
      name, hiring_type, internship_fulltime, passing_year, min_cgpa,
      allowed_backlogs, salary_package, registration_start, registration_end,
      assessment_schedule, interview_schedule, offer_release_date, colleges
    } = req.body;

    if (!name || !passing_year || !min_cgpa || !salary_package || !registration_start || !registration_end) {
      throw new AppError('Missing required drive parameters', 400);
    }

    const driveId = crypto.randomUUID();
    await query(
      `INSERT INTO campus_drives 
       (id, company_id, name, hiring_type, internship_fulltime, passing_year, min_cgpa, allowed_backlogs, 
        salary_package, registration_start, registration_end, assessment_schedule, interview_schedule, offer_release_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        driveId, companyId, name, hiring_type || 'on_campus', internship_fulltime || 'full_time',
        passing_year, min_cgpa, allowed_backlogs || 0, salary_package,
        registration_start, registration_end, assessment_schedule || null, interview_schedule || null, offer_release_date || null
      ]
    );

    // Insert target colleges
    if (Array.isArray(colleges) && colleges.length > 0) {
      for (let colId of colleges) {
        await query(
          `INSERT INTO drive_colleges (id, drive_id, college_tenant_id) VALUES (?, ?, ?)`,
          [crypto.randomUUID(), driveId, colId]
        );
      }
    }

    // Initialize Default Workflow (Resume Screening -> Coding Assessment -> Technical Interview -> HR Interview)
    const workflowId = crypto.randomUUID();
    await query(`INSERT INTO drive_workflows (id, drive_id) VALUES (?, ?)`, [workflowId, driveId]);

    const defaultRounds = [
      { type: 'resume_screening', config: { mode: 'hybrid', rules: { min_cgpa } } },
      { type: 'coding_assessment', config: { duration_minutes: 60, questions_count: 2 } },
      { type: 'technical_interview', config: { duration_minutes: 30 } },
      { type: 'hr_interview', config: { duration_minutes: 15 } }
    ];

    for (let i = 0; i < defaultRounds.length; i++) {
      await query(
        `INSERT INTO drive_workflow_rounds (id, workflow_id, round_type, sequence_order, config) VALUES (?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), workflowId, defaultRounds[i].type, i + 1, JSON.stringify(defaultRounds[i].config)]
      );
    }

    // Initialize default resume screening rules
    await query(
      `INSERT INTO drive_resume_rules (id, drive_id, min_cgpa, skills, keywords) VALUES (?, ?, ?, '[]', '[]')`,
      [crypto.randomUUID(), driveId, min_cgpa]
    );

    res.json({ success: true, message: 'Campus hiring drive created successfully', driveId });
  } catch (err) { next(err); }
});

// PUT /drives/:id - Update drive configurations
router.put('/drives/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name, hiring_type, internship_fulltime, passing_year, min_cgpa,
      allowed_backlogs, salary_package, registration_start, registration_end,
      assessment_schedule, interview_schedule, offer_release_date, status, colleges
    } = req.body;

    await query(
      `UPDATE campus_drives 
       SET name = ?, hiring_type = ?, internship_fulltime = ?, passing_year = ?, min_cgpa = ?, 
           allowed_backlogs = ?, salary_package = ?, registration_start = ?, registration_end = ?, 
           assessment_schedule = ?, interview_schedule = ?, offer_release_date = ?, status = ?
       WHERE id = ?`,
      [
        name, hiring_type, internship_fulltime, passing_year, min_cgpa,
        allowed_backlogs, salary_package, registration_start, registration_end,
        assessment_schedule || null, interview_schedule || null, offer_release_date || null, status, id
      ]
    );

    // Re-map targeted colleges
    if (Array.isArray(colleges)) {
      await query(`DELETE FROM drive_colleges WHERE drive_id = ?`, [id]);
      for (let colId of colleges) {
        await query(
          `INSERT INTO drive_colleges (id, drive_id, college_tenant_id) VALUES (?, ?, ?)`,
          [crypto.randomUUID(), id, colId]
        );
      }
    }

    res.json({ success: true, message: 'Campus drive updated successfully' });
  } catch (err) { next(err); }
});

// POST /drives/:id/clone - Clone hiring drive
router.post('/drives/:id/clone', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows: driveRes } = await query(`SELECT * FROM campus_drives WHERE id = ?`, [id]);
    if (!driveRes[0]) throw new AppError('Drive not found', 404);

    const oldDrive = driveRes[0];
    const newDriveId = crypto.randomUUID();

    // 1. Clone Drive header
    await query(
      `INSERT INTO campus_drives 
       (id, company_id, name, hiring_type, internship_fulltime, passing_year, min_cgpa, allowed_backlogs, 
        salary_package, registration_start, registration_end, assessment_schedule, interview_schedule, offer_release_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        newDriveId, oldDrive.company_id, `Clone of ${oldDrive.name}`, oldDrive.hiring_type, oldDrive.internship_fulltime,
        oldDrive.passing_year, oldDrive.min_cgpa, oldDrive.allowed_backlogs, oldDrive.salary_package,
        oldDrive.registration_start, oldDrive.registration_end, oldDrive.assessment_schedule, oldDrive.interview_schedule, oldDrive.offer_release_date
      ]
    );

    // 2. Clone Target Colleges
    const { rows: colleges } = await query(`SELECT college_tenant_id FROM drive_colleges WHERE drive_id = ?`, [id]);
    for (let c of colleges) {
      await query(
        `INSERT INTO drive_colleges (id, drive_id, college_tenant_id) VALUES (?, ?, ?)`,
        [crypto.randomUUID(), newDriveId, c.college_tenant_id]
      );
    }

    // 3. Clone Workflows
    const { rows: wfRes } = await query(`SELECT id FROM drive_workflows WHERE drive_id = ?`, [id]);
    if (wfRes[0]) {
      const newWfId = crypto.randomUUID();
      await query(`INSERT INTO drive_workflows (id, drive_id) VALUES (?, ?)`, [newWfId, newDriveId]);

      const { rows: rounds } = await query(`SELECT * FROM drive_workflow_rounds WHERE workflow_id = ? ORDER BY sequence_order`, [wfRes[0].id]);
      for (let r of rounds) {
        await query(
          `INSERT INTO drive_workflow_rounds (id, workflow_id, round_type, sequence_order, config, is_enabled) VALUES (?, ?, ?, ?, ?, ?)`,
          [crypto.randomUUID(), newWfId, r.round_type, r.sequence_order, JSON.stringify(r.config), r.is_enabled]
        );
      }
    }

    // 4. Clone Resume Rules
    const { rows: rules } = await query(`SELECT * FROM drive_resume_rules WHERE drive_id = ?`, [id]);
    if (rules[0]) {
      await query(
        `INSERT INTO drive_resume_rules (id, drive_id, screening_mode, min_cgpa, skills, projects_count, experience_months, keywords, min_ats_score, min_ai_score)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(), newDriveId, rules[0].screening_mode, rules[0].min_cgpa,
          JSON.stringify(rules[0].skills), rules[0].projects_count, rules[0].experience_months,
          JSON.stringify(rules[0].keywords), rules[0].min_ats_score, rules[0].min_ai_score
        ]
      );
    }

    res.json({ success: true, message: 'Campus drive cloned successfully', newDriveId });
  } catch (err) { next(err); }
});

// DELETE /drives/:id - Delete (or archive) campus drive
router.delete('/drives/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await query(`UPDATE campus_drives SET archived = 1 WHERE id = ?`, [id]);
    res.json({ success: true, message: 'Campus drive archived successfully' });
  } catch (err) { next(err); }
});

// ── 2. RECRUITMENT WORKFLOW BUILDER ──────────────────────────

// GET /drives/:id/workflow
router.get('/drives/:id/workflow', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows: wf } = await query(`SELECT id FROM drive_workflows WHERE drive_id = ?`, [id]);
    if (!wf[0]) throw new AppError('Workflow not registered for this drive', 404);

    const { rows: rounds } = await query(
      `SELECT * FROM drive_workflow_rounds WHERE workflow_id = ? ORDER BY sequence_order ASC`,
      [wf[0].id]
    );

    res.json({ success: true, rounds });
  } catch (err) { next(err); }
});

// PUT /drives/:id/workflow
router.put('/drives/:id/workflow', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rounds } = req.body; // Array of round objects: [{ round_type, config, is_enabled }]

    if (!Array.isArray(rounds)) throw new AppError('Invalid rounds array', 400);

    const { rows: wf } = await query(`SELECT id FROM drive_workflows WHERE drive_id = ?`, [id]);
    if (!wf[0]) throw new AppError('Workflow registry not found', 404);

    const wfId = wf[0].id;

    // Delete existing rounds and rebuild sequence
    await query(`DELETE FROM drive_workflow_rounds WHERE workflow_id = ?`, [wfId]);

    for (let i = 0; i < rounds.length; i++) {
      await query(
        `INSERT INTO drive_workflow_rounds (id, workflow_id, round_type, sequence_order, config, is_enabled) VALUES (?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), wfId, rounds[i].round_type, i + 1, JSON.stringify(rounds[i].config || {}), rounds[i].is_enabled ?? 1]
      );
    }

    res.json({ success: true, message: 'Recruitment workflow reconfigured successfully' });
  } catch (err) { next(err); }
});

// ── 3. RESUME SCREENING ──────────────────────────────────────

// GET /drives/:id/resume-rules
router.get('/drives/:id/resume-rules', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(`SELECT * FROM drive_resume_rules WHERE drive_id = ?`, [id]);
    res.json({ success: true, rules: rows[0] || null });
  } catch (err) { next(err); }
});

// PUT /drives/:id/resume-rules
router.put('/drives/:id/resume-rules', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { screening_mode, min_cgpa, skills, projects_count, experience_months, keywords, min_ats_score, min_ai_score } = req.body;

    await query(
      `INSERT INTO drive_resume_rules 
       (id, drive_id, screening_mode, min_cgpa, skills, projects_count, experience_months, keywords, min_ats_score, min_ai_score)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         screening_mode = VALUES(screening_mode), min_cgpa = VALUES(min_cgpa), skills = VALUES(skills),
         projects_count = VALUES(projects_count), experience_months = VALUES(experience_months),
         keywords = VALUES(keywords), min_ats_score = VALUES(min_ats_score), min_ai_score = VALUES(min_ai_score)`,
      [
        crypto.randomUUID(), id, screening_mode || 'manual', min_cgpa,
        JSON.stringify(skills || []), projects_count || 0, experience_months || 0,
        JSON.stringify(keywords || []), min_ats_score || 0, min_ai_score || 0
      ]
    );

    res.json({ success: true, message: 'Resume screening rules updated' });
  } catch (err) { next(err); }
});

// ── 4. CANDIDATE PIPELINE ────────────────────────────────────

// GET /drives/:id/pipeline - List candidates in the hiring pipeline
router.get('/drives/:id/pipeline', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows: pipeline } = await query(
      `SELECT dcp.*, u.full_name, u.email, s.cgpa, s.backlogs, t.name AS college_name
       FROM drive_candidate_pipeline dcp
       JOIN students s ON dcp.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN tenants t ON s.college_id = t.id
       WHERE dcp.drive_id = ?`,
      [id]
    );

    // Fetch round results for each candidate
    for (let candidate of pipeline) {
      const { rows: results } = await query(
        `SELECT rr.*, wr.round_type, wr.sequence_order
         FROM drive_round_results rr
         JOIN drive_workflow_rounds wr ON rr.round_id = wr.id
         WHERE rr.pipeline_id = ? ORDER BY wr.sequence_order ASC`,
        [candidate.id]
      );
      candidate.rounds = results;
    }

    res.json({ success: true, pipeline });
  } catch (err) { next(err); }
});

// POST /drives/:id/pipeline/promote - Promote candidate to next round
router.post('/drives/:id/pipeline/promote', async (req, res, next) => {
  try {
    const { id: driveId } = req.params;
    const { pipelineId, remarks } = req.body;

    const { rows: candidate } = await query(`SELECT * FROM drive_candidate_pipeline WHERE id = ?`, [pipelineId]);
    if (!candidate[0]) throw new AppError('Candidate not found in pipeline', 404);

    const { rows: wf } = await query(`SELECT id FROM drive_workflows WHERE drive_id = ?`, [driveId]);
    if (!wf[0]) throw new AppError('Workflow not registered', 404);

    const { rows: rounds } = await query(
      `SELECT id FROM drive_workflow_rounds WHERE workflow_id = ? ORDER BY sequence_order ASC`,
      [wf[0].id]
    );

    const currentIndex = candidate[0].current_round_index;
    let nextIndex = currentIndex + 1;

    if (nextIndex >= rounds.length) {
      // Completed all rounds -> Eligible for offer
      await query(
        `UPDATE drive_candidate_pipeline SET status = 'offered', remarks = ? WHERE id = ?`,
        [remarks || 'Qualified all rounds', pipelineId]
      );
      res.json({ success: true, status: 'offered', message: 'Candidate completed all rounds and promoted to Offer status!' });
    } else {
      await query(
        `UPDATE drive_candidate_pipeline SET current_round_index = ?, status = 'in_progress', remarks = ? WHERE id = ?`,
        [nextIndex, remarks || 'Promoted to next round', pipelineId]
      );
      res.json({ success: true, status: 'in_progress', nextRoundIndex: nextIndex });
    }
  } catch (err) { next(err); }
});

// POST /drives/:id/pipeline/action - Direct Candidate Status Changes (Reject, Hold, Skip)
router.post('/drives/:id/pipeline/action', async (req, res, next) => {
  try {
    const { pipelineId, action, remarks } = req.body; // action: 'reject', 'hold', 'skip'
    if (!pipelineId || !action) throw new AppError('Missing candidate action parameters', 400);

    const statusMap = {
      reject: 'rejected',
      hold: 'hold',
      skip: 'in_progress'
    };

    const statusValue = statusMap[action];
    if (!statusValue) throw new AppError('Invalid action type', 400);

    if (action === 'skip') {
      // Increment round index
      const { rows: candidate } = await query(`SELECT current_round_index FROM drive_candidate_pipeline WHERE id = ?`, [pipelineId]);
      const nextIdx = (candidate[0]?.current_round_index || 0) + 1;
      await query(
        `UPDATE drive_candidate_pipeline SET current_round_index = ?, status = ?, remarks = ? WHERE id = ?`,
        [nextIdx, statusValue, remarks || 'Skipped round', pipelineId]
      );
    } else {
      await query(
        `UPDATE drive_candidate_pipeline SET status = ?, remarks = ? WHERE id = ?`,
        [statusValue, remarks || `Candidate placed on ${action}`, pipelineId]
      );
    }

    res.json({ success: true, message: `Candidate successfully moved to ${statusValue}` });
  } catch (err) { next(err); }
});

// ── 5. OFFER MANAGEMENT ──────────────────────────────────────

// GET /drives/:id/offers
router.get('/drives/:id/offers', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows: offers } = await query(
      `SELECT o.*, u.full_name, u.email, s.cgpa, t.name AS college_name
       FROM drive_offers o
       JOIN students s ON o.student_id = s.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN tenants t ON s.college_id = t.id
       WHERE o.drive_id = ?`,
      [id]
    );
    res.json({ success: true, offers });
  } catch (err) { next(err); }
});

// POST /drives/:id/offers - Generate/Issue Offer
router.post('/drives/:id/offers', async (req, res, next) => {
  try {
    const { id: driveId } = req.params;
    const { studentId, ctc, location, joining_date, document_url } = req.body;

    if (!studentId || !ctc || !location || !joining_date) {
      throw new AppError('Missing offer release details', 400);
    }

    const offerId = crypto.randomUUID();
    await query(
      `INSERT INTO drive_offers (id, drive_id, student_id, ctc, location, joining_date, status, document_url)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
       ON DUPLICATE KEY UPDATE ctc = VALUES(ctc), location = VALUES(location), joining_date = VALUES(joining_date), document_url = VALUES(document_url)`,
      [offerId, driveId, studentId, ctc, location, joining_date, document_url || null]
    );

    // Update candidate pipeline status to offered
    await query(
      `UPDATE drive_candidate_pipeline SET status = 'offered' WHERE drive_id = ? AND student_id = ?`,
      [driveId, studentId]
    );

    res.json({ success: true, message: 'Hiring offer generated and released to candidate' });
  } catch (err) { next(err); }
});

// ── 6. RESULTS & ANALYTICS ───────────────────────────────────

// GET /drives/:id/analytics
router.get('/drives/:id/analytics', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Registrations count
    const { rows: regCount } = await query(`SELECT COUNT(*) AS count FROM drive_candidate_pipeline WHERE drive_id = ?`, [id]);
    // Offers released
    const { rows: offersCount } = await query(`SELECT COUNT(*) AS count FROM drive_offers WHERE drive_id = ?`, [id]);
    // Offers accepted
    const { rows: acceptedCount } = await query(`SELECT COUNT(*) AS count FROM drive_offers WHERE drive_id = ? AND status = 'accepted'`, [id]);

    // Round metrics distribution
    const { rows: funnelMetrics } = await query(
      `SELECT status, COUNT(*) AS count 
       FROM drive_candidate_pipeline 
       WHERE drive_id = ? GROUP BY status`,
      [id]
    );

    res.json({
      success: true,
      metrics: {
        total_registered: regCount[0]?.count || 0,
        offers_released: offersCount[0]?.count || 0,
        offers_accepted: acceptedCount[0]?.count || 0,
        funnel: funnelMetrics
      }
    });
  } catch (err) { next(err); }
});

export default router;
