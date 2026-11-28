// Demo data so the app looks alive on first start. Runs only when the DB has no courses.
module.exports = async function seed(pool, bcrypt) {
  const profEmail = process.env.ADMIN_EMAIL || 'prof@joineazy.test';
  const profHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123', 10);
  const user = async (name, email, hash, role) =>
    (await pool.query(
      `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4)
       ON CONFLICT (email) DO UPDATE SET email=EXCLUDED.email RETURNING id`, [name, email, hash, role])).rows[0].id;

  const prof = await user('Prof. Anita Rao', profEmail, profHash, 'PROFESSOR');
  if (process.env.SEED_DEMO === 'false') return;
  if ((await pool.query('SELECT 1 FROM courses LIMIT 1')).rows.length) return;

  const sh = await bcrypt.hash('Student@123', 10);
  const S = {};
  for (const n of ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sara', 'Ishaan', 'Tara'])
    S[n] = await user(`${n} ${{ Aarav: 'Sharma', Diya: 'Kapoor', Kabir: 'Singh', Meera: 'Nair', Rohan: 'Gupta', Sara: 'Khan', Ishaan: 'Verma', Tara: 'Iyer' }[n]}`,
      `${n.toLowerCase()}@student.test`, sh, 'STUDENT');

  const course = async (code, title, desc, join, color) =>
    (await pool.query('INSERT INTO courses (code,title,description,join_code,color,professor_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [code, title, desc, join, color, prof])).rows[0].id;
  const dbms = await course('CS301', 'Database Systems', 'Relational design, SQL, indexing and transactions.', 'DBMS26', '#0B6E8A');
  const web = await course('CS305', 'Web Technologies', 'Modern full-stack development with React, Node and PostgreSQL.', 'WEB26', '#FF6B4A');
  const ml = await course('CS310', 'Machine Learning', 'Supervised learning from linear regression to neural networks.', 'ML26', '#7C5CFF');

  const enrol = (c, names) => Promise.all(names.map((n) => pool.query('INSERT INTO enrollments VALUES ($1,$2)', [c, S[n]])));
  await enrol(dbms, Object.keys(S));
  await enrol(web, ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sara']);
  await enrol(ml, ['Aarav', 'Diya', 'Meera', 'Sara', 'Tara', 'Ishaan']);

  const group = async (c, name, leader, members) => {
    const g = (await pool.query('INSERT INTO groups (course_id,name,leader_id) VALUES ($1,$2,$3) RETURNING id', [c, name, S[leader]])).rows[0].id;
    for (const m of [leader, ...members]) await pool.query('INSERT INTO group_members VALUES ($1,$2,$3)', [g, S[m], c]);
    return g;
  };
  const quasar = await group(dbms, 'Team Quasar', 'Aarav', ['Diya', 'Kabir']);
  const nova = await group(dbms, 'Team Nova', 'Meera', ['Rohan', 'Sara']);
  const pixel = await group(web, 'Team Pixel', 'Aarav', ['Diya', 'Kabir']);

  const link = 'https://onedrive.live.com/?id=demo-submissions';
  const asg = async (c, title, desc, days, type) =>
    (await pool.query(`INSERT INTO assignments (course_id,title,description,due_date,onedrive_link,submission_type)
      VALUES ($1,$2,$3,now()+make_interval(days=>$4),$5,$6) RETURNING id`, [c, title, desc, days, link, type])).rows[0].id;
  const er = await asg(dbms, 'ER Diagram & Normalisation', 'Draw the ER diagram for a university database and normalise it to 3NF. Upload a PDF.', 3, 'INDIVIDUAL');
  const lib = await asg(dbms, 'Mini Project: Library System', 'Design the schema, write 10 queries and submit a short report as a group.', 9, 'GROUP');
  const opt = await asg(dbms, 'Query Optimisation Lab', 'Analyse EXPLAIN plans for the provided queries and add the right indexes.', -3, 'INDIVIDUAL');
  const port = await asg(web, 'Personal Portfolio', 'Build a responsive portfolio site with at least three sections.', 5, 'INDIVIDUAL');
  const cap = await asg(web, 'Full-stack Capstone', 'Team project: React frontend, Express API, PostgreSQL database.', 14, 'GROUP');
  const reg = await asg(ml, 'Regression Notebook', 'Fit and evaluate linear and ridge regression on the housing dataset.', 4, 'INDIVIDUAL');

  const ack = (a, who, by, daysAgo) => pool.query(
    'INSERT INTO submissions (assignment_id,student_id,acknowledged_by,acknowledged_at) VALUES ($1,$2,$3,now()-make_interval(days=>$4))', [a, S[who], S[by], daysAgo]);
  const gack = (a, g, by, daysAgo) => pool.query(
    'INSERT INTO submissions (assignment_id,group_id,acknowledged_by,acknowledged_at) VALUES ($1,$2,$3,now()-make_interval(days=>$4))', [a, g, S[by], daysAgo]);
  for (const [who, d] of [['Aarav', 1], ['Meera', 1], ['Rohan', 0], ['Diya', 2]]) await ack(er, who, who, d);
  for (const [who, d] of [['Aarav', 5], ['Diya', 4], ['Kabir', 1], ['Meera', 6], ['Sara', 5]]) await ack(opt, who, who, d);
  await gack(lib, quasar, 'Aarav', 1);
  await ack(port, 'Aarav', 'Aarav', 2); await ack(port, 'Sara', 'Sara', 1);
  await ack(reg, 'Diya', 'Diya', 2); await ack(reg, 'Tara', 'Tara', 1);
  void nova; void pixel; void cap;
};
