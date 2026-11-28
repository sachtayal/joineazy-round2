const router = require('express').Router();
const { pool } = require('../db');
const { auth, role, ah } = require('../middleware/auth');
const { ackExists, expected, canAccessCourse, statusOf, myGroup, idParams } = require('../lib');
router.use(auth);
idParams(router);

function validate(b) {
  if (!b.title?.trim()) return 'Title is required';
  if (!b.due_date || isNaN(new Date(b.due_date))) return 'A valid due date is required';
  if (!/^https?:\/\//i.test(b.onedrive_link || '')) return 'OneDrive link must start with http(s)://';
  if (!['INDIVIDUAL', 'GROUP'].includes(b.submission_type)) return 'Choose Individual or Group';
  if (b.status && !['OPEN', 'CLOSED'].includes(b.status)) return 'Invalid status';
  return null;
}
const ownsCourse = async (uid, cid) =>
  (await pool.query('SELECT 1 FROM courses WHERE id=$1 AND professor_id=$2', [cid, uid])).rows.length > 0;

const loadAssignment = async (id) => (await pool.query(
  `SELECT a.*, c.title AS course_title, c.code AS course_code, c.color AS course_color
   FROM assignments a JOIN courses c ON c.id=a.course_id WHERE a.id=$1`, [id])).rows[0];

const statsFor = async (id) => (await pool.query(
  `SELECT ${expected('a')} AS expected,
     (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id)::int AS acknowledged,
     (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id AND s.acknowledged_at>a.due_date)::int AS late
   FROM assignments a WHERE a.id=$1`, [id])).rows[0];

router.get('/course/:courseId', ah(async (req, res) => {
  const cid = +req.params.courseId;
  if (!(await canAccessCourse(req.user, cid))) return res.status(404).json({ error: 'Course not found' });
  if (req.user.role === 'PROFESSOR') {
    const { rows } = await pool.query(
      `SELECT a.*, ${expected('a')} AS expected,
         (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id)::int AS acknowledged,
         (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id AND s.acknowledged_at>a.due_date)::int AS late
       FROM assignments a WHERE a.course_id=$1 ORDER BY a.due_date`, [cid]);
    return res.json({ assignments: rows });
  }
  const { rows } = await pool.query(
    `SELECT a.*, s.acknowledged_at, ab.name AS acknowledged_by
     FROM assignments a
     LEFT JOIN submissions s ON s.assignment_id=a.id AND (s.student_id=$1 OR s.group_id IN
        (SELECT gm.group_id FROM group_members gm WHERE gm.student_id=$1 AND gm.course_id=a.course_id))
     LEFT JOIN users ab ON ab.id=s.acknowledged_by
     WHERE a.course_id=$2 ORDER BY a.due_date`, [req.user.id, cid]);
  res.json({ assignments: rows.map((r) => ({ ...r, my_status: statusOf(r.due_date, r.acknowledged_at) })) });
}));

router.post('/course/:courseId', role('PROFESSOR'), ah(async (req, res) => {
  const cid = +req.params.courseId;
  if (!(await ownsCourse(req.user.id, cid))) return res.status(404).json({ error: 'Course not found' });
  const err = validate(req.body); if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const { rows } = await pool.query(
    `INSERT INTO assignments (course_id,title,description,due_date,onedrive_link,submission_type,status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [cid, b.title.trim(), b.description || '', b.due_date, b.onedrive_link, b.submission_type, b.status || 'OPEN']);
  res.status(201).json({ assignment: rows[0] });
}));

router.get('/:id', ah(async (req, res) => {
  const a = await loadAssignment(req.params.id);
  if (!a || !(await canAccessCourse(req.user, a.course_id))) return res.status(404).json({ error: 'Assignment not found' });
  if (req.user.role === 'PROFESSOR') return res.json({ assignment: a, stats: await statsFor(a.id) });

  const uid = req.user.id;
  const sub = (await pool.query(
    `SELECT s.acknowledged_at, u.name AS acknowledged_by, s.acknowledged_by AS acknowledged_by_id
     FROM submissions s JOIN users u ON u.id=s.acknowledged_by
     WHERE s.assignment_id=$1 AND (s.student_id=$2 OR s.group_id IN
       (SELECT gm.group_id FROM group_members gm WHERE gm.student_id=$2 AND gm.course_id=$3))`, [a.id, uid, a.course_id])).rows[0] || null;
  const group = a.submission_type === 'GROUP' ? await myGroup(uid, a.course_id) : null;
  let can = false, reason = null;
  if (sub) reason = 'Already acknowledged.';
  else if (a.status === 'CLOSED') reason = 'This assignment is closed by your professor.';
  else if (a.submission_type === 'INDIVIDUAL') can = true;
  else if (!group) reason = 'Create or join a group in this course first.';
  else if (group.leader_id !== uid) reason = 'Only the group leader can acknowledge this submission.';
  else can = true;
  res.json({ assignment: a, submission: sub, status: statusOf(a.due_date, sub?.acknowledged_at), group, can_acknowledge: can, reason });
}));

router.put('/:id', role('PROFESSOR'), ah(async (req, res) => {
  const a = await loadAssignment(req.params.id);
  if (!a || !(await ownsCourse(req.user.id, a.course_id))) return res.status(404).json({ error: 'Assignment not found' });
  const err = validate(req.body); if (err) return res.status(400).json({ error: err });
  const b = req.body;
  if (b.submission_type !== a.submission_type) {
    const n = (await pool.query('SELECT count(*)::int AS n FROM submissions WHERE assignment_id=$1', [a.id])).rows[0].n;
    if (n) return res.status(409).json({ error: 'Cannot change the submission type after students have acknowledged' });
  }
  const { rows } = await pool.query(
    `UPDATE assignments SET title=$1,description=$2,due_date=$3,onedrive_link=$4,submission_type=$5,status=$6 WHERE id=$7 RETURNING *`,
    [b.title.trim(), b.description || '', b.due_date, b.onedrive_link, b.submission_type, b.status || a.status, a.id]);
  res.json({ assignment: rows[0] });
}));

router.post('/:id/acknowledge', role('STUDENT'), ah(async (req, res) => {
  if (req.body.confirm !== true) return res.status(400).json({ error: 'Confirmation step missing' });
  const a = await loadAssignment(req.params.id);
  if (!a || !(await canAccessCourse(req.user, a.course_id))) return res.status(404).json({ error: 'Assignment not found' });
  if (a.status === 'CLOSED') return res.status(400).json({ error: 'This assignment is closed' });
  try {
    if (a.submission_type === 'INDIVIDUAL') {
      await pool.query('INSERT INTO submissions (assignment_id,student_id,acknowledged_by) VALUES ($1,$2,$3)', [a.id, req.user.id, req.user.id]);
    } else {
      const g = await myGroup(req.user.id, a.course_id);
      if (!g) return res.status(403).json({ error: 'Create or join a group first' });
      if (g.leader_id !== req.user.id) return res.status(403).json({ error: 'Only the group leader can acknowledge a group submission' });
      await pool.query('INSERT INTO submissions (assignment_id,group_id,acknowledged_by) VALUES ($1,$2,$3)', [a.id, g.id, req.user.id]);
    }
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'This submission is already acknowledged' });
    throw e;
  }
  res.status(201).json({ ok: true });
}));

router.get('/:id/submissions', role('PROFESSOR'), ah(async (req, res) => {
  const a = await loadAssignment(req.params.id);
  if (!a || !(await ownsCourse(req.user.id, a.course_id))) return res.status(404).json({ error: 'Assignment not found' });
  const { rows } = await pool.query(
    `SELECT u.id,u.name,u.email,g.id AS group_id,g.name AS group_name,(g.leader_id=u.id) AS is_leader,
       s.acknowledged_at, ab.name AS acknowledged_by
     FROM enrollments e JOIN users u ON u.id=e.student_id
     LEFT JOIN group_members gm ON gm.student_id=u.id AND gm.course_id=e.course_id
     LEFT JOIN groups g ON g.id=gm.group_id
     LEFT JOIN submissions s ON s.assignment_id=$1 AND
       ((($2)='INDIVIDUAL' AND s.student_id=u.id) OR (($2)='GROUP' AND s.group_id=g.id))
     LEFT JOIN users ab ON ab.id=s.acknowledged_by
     WHERE e.course_id=$3 ORDER BY u.name`, [a.id, a.submission_type, a.course_id]);
  const all = rows.map((r) => ({
    ...r, status: a.submission_type === 'GROUP' && !r.group_id ? 'NO_GROUP' : statusOf(a.due_date, r.acknowledged_at),
  }));
  const counts = { ALL: all.length };
  for (const r of all) counts[r.status] = (counts[r.status] || 0) + 1;
  const f = String(req.query.status || 'ALL').toUpperCase();
  res.json({ assignment: a, counts, rows: f === 'ALL' ? all : all.filter((r) => r.status === f) });
}));

module.exports = router;
