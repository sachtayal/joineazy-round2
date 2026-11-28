const { pool } = require('./db');

// SQL fragment: has user $uid acknowledged assignment alias `a` (directly or through their group)?
exports.ackExists = (a, uid = '$1') =>
  `EXISTS (SELECT 1 FROM submissions s WHERE s.assignment_id=${a}.id AND (s.student_id=${uid} OR s.group_id IN
     (SELECT gm.group_id FROM group_members gm WHERE gm.student_id=${uid} AND gm.course_id=${a}.course_id)))`;

// SQL fragment: how many acknowledgments are expected for assignment alias `a`
exports.expected = (a) =>
  `(CASE WHEN ${a}.submission_type='INDIVIDUAL' THEN (SELECT count(*) FROM enrollments e WHERE e.course_id=${a}.course_id)
        ELSE (SELECT count(*) FROM groups g WHERE g.course_id=${a}.course_id) END)::int`;

exports.canAccessCourse = async (user, courseId) => {
  const q = user.role === 'PROFESSOR'
    ? 'SELECT 1 FROM courses WHERE id=$1 AND professor_id=$2'
    : 'SELECT 1 FROM enrollments WHERE course_id=$1 AND student_id=$2';
  return (await pool.query(q, [courseId, user.id])).rows.length > 0;
};

exports.statusOf = (due, ackAt) =>
  ackAt ? (new Date(ackAt) > new Date(due) ? 'LATE' : 'ACKNOWLEDGED') : (new Date(due) < new Date() ? 'OVERDUE' : 'PENDING');

exports.idParams = (router) => ['id', 'courseId', 'userId'].forEach((n) =>
  router.param(n, (req, res, next, v) => (/^\d+$/.test(v) ? next() : res.status(404).json({ error: 'Not found' }))));

exports.courseStats = async (ids) => {
  if (!ids.length) return {};
  const { rows } = await pool.query(
    `SELECT a.course_id, count(*)::int AS assignments,
       COALESCE(sum(${exports.expected('a')}),0)::int AS expected,
       COALESCE(sum((SELECT count(*) FROM submissions s WHERE s.assignment_id=a.id)),0)::int AS acknowledged
     FROM assignments a WHERE a.course_id = ANY($1) GROUP BY a.course_id`, [ids]);
  return Object.fromEntries(rows.map((r) => [r.course_id, r]));
};

exports.loadGroup = async (gid) => {
  const g = (await pool.query('SELECT id,course_id,name,leader_id FROM groups WHERE id=$1', [gid])).rows[0];
  if (!g) return null;
  g.members = (await pool.query(
    `SELECT u.id,u.name,u.email,(u.id=$2) AS is_leader FROM group_members gm JOIN users u ON u.id=gm.student_id
     WHERE gm.group_id=$1 ORDER BY (u.id=$2) DESC, gm.joined_at`, [gid, g.leader_id])).rows;
  return g;
};

exports.myGroup = async (uid, courseId) => {
  const r = await pool.query('SELECT group_id FROM group_members WHERE student_id=$1 AND course_id=$2', [uid, courseId]);
  return r.rows[0] ? exports.loadGroup(r.rows[0].group_id) : null;
};
