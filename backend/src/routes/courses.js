const router = require('express').Router();
const crypto = require('crypto');
const { pool } = require('../db');
const { auth, role, ah } = require('../middleware/auth');
const { ackExists, canAccessCourse, courseStats, idParams } = require('../lib');
router.use(auth);
idParams(router);

router.get('/', ah(async (req, res) => {
  const u = req.user;
  const { rows } = u.role === 'PROFESSOR'
    ? await pool.query(
      `SELECT c.*, (SELECT count(*) FROM enrollments e WHERE e.course_id=c.id)::int AS students
       FROM courses c WHERE c.professor_id=$1 ORDER BY c.code`, [u.id])
    : await pool.query(
      `SELECT c.id,c.code,c.title,c.description,c.color,p.name AS professor_name,
         (SELECT count(*) FROM enrollments e2 WHERE e2.course_id=c.id)::int AS students,
         (SELECT count(*) FROM assignments a WHERE a.course_id=c.id AND ${ackExists('a')})::int AS done,
         (SELECT min(a.due_date) FROM assignments a WHERE a.course_id=c.id AND a.status='OPEN'
            AND a.due_date>now() AND NOT ${ackExists('a')}) AS next_due
       FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users p ON p.id=c.professor_id
       WHERE e.student_id=$1 ORDER BY c.code`, [u.id]);
  const stats = await courseStats(rows.map((r) => r.id));
  res.json({ courses: rows.map((r) => ({ ...r, ...(stats[r.id] || { assignments: 0, expected: 0, acknowledged: 0 }) })) });
}));

router.post('/', role('PROFESSOR'), ah(async (req, res) => {
  const { code, title, description = '', color = '#0B6E8A' } = req.body;
  if (!code?.trim() || !title?.trim()) return res.status(400).json({ error: 'Course code and title are required' });
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return res.status(400).json({ error: 'Invalid colour' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO courses (code,title,description,color,join_code,professor_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [code.trim().toUpperCase(), title.trim(), description, color, crypto.randomBytes(3).toString('hex').toUpperCase(), req.user.id]);
    res.status(201).json({ course: rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'You already have a course with that code' });
    throw e;
  }
}));

router.post('/join', role('STUDENT'), ah(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const c = (await pool.query('SELECT id,code,title FROM courses WHERE join_code=$1', [code])).rows[0];
  if (!c) return res.status(404).json({ error: 'No course matches that join code' });
  try { await pool.query('INSERT INTO enrollments (course_id,student_id) VALUES ($1,$2)', [c.id, req.user.id]); }
  catch (e) { if (e.code === '23505') return res.status(409).json({ error: 'You are already enrolled in this course' }); throw e; }
  res.status(201).json({ course: c });
}));

router.get('/:id', ah(async (req, res) => {
  if (!(await canAccessCourse(req.user, req.params.id))) return res.status(404).json({ error: 'Course not found' });
  const c = (await pool.query(
    `SELECT c.*, p.name AS professor_name, (SELECT count(*) FROM enrollments e WHERE e.course_id=c.id)::int AS students
     FROM courses c JOIN users p ON p.id=c.professor_id WHERE c.id=$1`, [req.params.id])).rows[0];
  if (req.user.role !== 'PROFESSOR') delete c.join_code;
  const stats = (await courseStats([c.id]))[c.id] || { assignments: 0, expected: 0, acknowledged: 0 };
  res.json({ course: { ...c, ...stats } });
}));

router.get('/:id/people', ah(async (req, res) => {
  if (!(await canAccessCourse(req.user, req.params.id))) return res.status(404).json({ error: 'Course not found' });
  const { rows } = await pool.query(
    `SELECT u.id,u.name,u.email,g.id AS group_id,g.name AS group_name,(g.leader_id=u.id) AS is_leader
     FROM enrollments e JOIN users u ON u.id=e.student_id
     LEFT JOIN group_members gm ON gm.student_id=u.id AND gm.course_id=e.course_id
     LEFT JOIN groups g ON g.id=gm.group_id WHERE e.course_id=$1 ORDER BY u.name`, [req.params.id]);
  res.json({ people: rows });
}));

module.exports = router;
