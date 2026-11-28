const router = require('express').Router();
const { pool } = require('../db');
const { auth, role, ah } = require('../middleware/auth');
const { ackExists, expected } = require('../lib');
router.use(auth);

router.get('/student', role('STUDENT'), ah(async (req, res) => {
  const { rows } = await pool.query(
    `SELECT a.id,a.title,a.due_date,a.submission_type,a.status,c.id AS course_id,c.code,c.title AS course_title,c.color,
       ${ackExists('a')} AS acknowledged
     FROM assignments a JOIN courses c ON c.id=a.course_id
     JOIN enrollments e ON e.course_id=c.id AND e.student_id=$1 ORDER BY a.due_date`, [req.user.id]);
  const now = Date.now();
  const open = rows.filter((r) => !r.acknowledged && r.status === 'OPEN');
  res.json({
    total: rows.length,
    done: rows.filter((r) => r.acknowledged).length,
    overdue: open.filter((r) => new Date(r.due_date) < now).length,
    upcoming: open.filter((r) => new Date(r.due_date) >= now).slice(0, 5),
  });
}));

router.get('/overview', role('PROFESSOR'), ah(async (req, res) => {
  const uid = req.user.id;
  const per = (await pool.query(
    `SELECT a.id,a.title,a.due_date,c.code AS course_code, ${expected('a')} AS expected,
       (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id)::int AS acknowledged,
       (SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id AND s.acknowledged_at>a.due_date)::int AS late
     FROM assignments a JOIN courses c ON c.id=a.course_id WHERE c.professor_id=$1 ORDER BY a.due_date`, [uid])).rows;
  const timeline = (await pool.query(
    `SELECT to_char(d::date,'DD Mon') AS day, count(x.id)::int AS count
     FROM generate_series(current_date-13, current_date, interval '1 day') d
     LEFT JOIN (SELECT s.id, s.acknowledged_at FROM submissions s JOIN assignments a ON a.id=s.assignment_id
                JOIN courses c ON c.id=a.course_id WHERE c.professor_id=$1) x ON x.acknowledged_at::date=d::date
     GROUP BY d ORDER BY d`, [uid])).rows;
  const t = (await pool.query(
    `SELECT (SELECT count(*) FROM courses WHERE professor_id=$1)::int AS courses,
            (SELECT count(DISTINCT e.student_id) FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE c.professor_id=$1)::int AS students,
            (SELECT count(*) FROM assignments a JOIN courses c ON c.id=a.course_id WHERE c.professor_id=$1)::int AS assignments`, [uid])).rows[0];
  const now = Date.now();
  let acknowledged = 0, pending = 0, overdue = 0, late = 0, exp = 0;
  for (const r of per) {
    const rest = Math.max(r.expected - r.acknowledged, 0);
    acknowledged += r.acknowledged; late += r.late; exp += r.expected;
    if (new Date(r.due_date) < now) overdue += rest; else pending += rest;
  }
  res.json({ totals: { ...t, expected: exp, acknowledged, late }, split: { acknowledged, pending, overdue }, perAssignment: per, timeline });
}));

module.exports = router;
