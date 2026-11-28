const router = require('express').Router();
const { pool } = require('../db');
const { auth, role, ah } = require('../middleware/auth');
const { canAccessCourse, loadGroup, myGroup, idParams } = require('../lib');
router.use(auth, role('STUDENT'));
idParams(router);

router.get('/course/:courseId/mine', ah(async (req, res) => {
  if (!(await canAccessCourse(req.user, req.params.courseId))) return res.status(404).json({ error: 'Course not found' });
  res.json({ group: await myGroup(req.user.id, +req.params.courseId) });
}));

router.post('/course/:courseId', ah(async (req, res) => {
  const cid = +req.params.courseId;
  if (!(await canAccessCourse(req.user, cid))) return res.status(404).json({ error: 'Course not found' });
  const name = (req.body.name || '').trim();
  if (name.length < 2) return res.status(400).json({ error: 'Give your group a name (2+ characters)' });
  if (await myGroup(req.user.id, cid)) return res.status(409).json({ error: 'You are already in a group for this course' });
  const c = await pool.connect();
  let gid;
  try {
    await c.query('BEGIN');
    gid = (await c.query('INSERT INTO groups (course_id,name,leader_id) VALUES ($1,$2,$3) RETURNING id', [cid, name, req.user.id])).rows[0].id;
    await c.query('INSERT INTO group_members (group_id,student_id,course_id) VALUES ($1,$2,$3)', [gid, req.user.id, cid]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  res.status(201).json({ group: await loadGroup(gid) });
}));

async function asMember(req, res) {
  const g = await loadGroup(req.params.id);
  if (!g || !g.members.some((m) => m.id === req.user.id)) { res.status(403).json({ error: 'You are not a member of this group' }); return null; }
  return g;
}

router.post('/:id/members', ah(async (req, res) => {
  const g = await asMember(req, res); if (!g) return;
  if (g.leader_id !== req.user.id) return res.status(403).json({ error: 'Only the group leader can add members' });
  const idf = String(req.body.identifier || '').trim();
  if (!idf) return res.status(400).json({ error: 'Enter a student email or ID' });
  const u = (await pool.query(/^\d+$/.test(idf) ? 'SELECT * FROM users WHERE id=$1' : 'SELECT * FROM users WHERE email=lower($1)', [idf])).rows[0];
  if (!u || u.role !== 'STUDENT') return res.status(404).json({ error: 'No student found with that email or ID' });
  const enrolled = await pool.query('SELECT 1 FROM enrollments WHERE course_id=$1 AND student_id=$2', [g.course_id, u.id]);
  if (!enrolled.rows.length) return res.status(400).json({ error: `${u.name} is not enrolled in this course` });
  try { await pool.query('INSERT INTO group_members (group_id,student_id,course_id) VALUES ($1,$2,$3)', [g.id, u.id, g.course_id]); }
  catch (e) { if (e.code === '23505') return res.status(409).json({ error: `${u.name} is already in a group` }); throw e; }
  res.status(201).json({ group: await loadGroup(g.id) });
}));

router.delete('/:id/members/:userId', ah(async (req, res) => {
  const g = await asMember(req, res); if (!g) return;
  const target = +req.params.userId;
  if (target !== req.user.id && g.leader_id !== req.user.id) return res.status(403).json({ error: 'Only the group leader can remove members' });
  if (!g.members.some((m) => m.id === target)) return res.status(404).json({ error: 'That student is not in this group' });
  await pool.query('DELETE FROM group_members WHERE group_id=$1 AND student_id=$2', [g.id, target]);
  const rest = g.members.filter((m) => m.id !== target);
  if (!rest.length) await pool.query('DELETE FROM groups WHERE id=$1', [g.id]);
  else if (target === g.leader_id) await pool.query('UPDATE groups SET leader_id=$1 WHERE id=$2', [rest[0].id, g.id]); // earliest remaining member
  res.json({ group: target === req.user.id ? null : await loadGroup(g.id) });
}));

router.post('/:id/leader', ah(async (req, res) => {
  const g = await asMember(req, res); if (!g) return;
  if (g.leader_id !== req.user.id) return res.status(403).json({ error: 'Only the current leader can transfer leadership' });
  const target = +req.body.userId;
  if (!g.members.some((m) => m.id === target)) return res.status(400).json({ error: 'Pick a member of this group' });
  await pool.query('UPDATE groups SET leader_id=$1 WHERE id=$2', [target, g.id]);
  res.json({ group: await loadGroup(g.id) });
}));

module.exports = router;
