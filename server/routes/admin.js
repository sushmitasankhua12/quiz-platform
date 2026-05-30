const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const upload = multer({ dest: 'uploads/' });

router.use(auth, (req, res, next) => {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Admin only' });
  next();
});

router.post('/quiz', (req, res) => {
  const { title, duration_seconds, negative_marks } = req.body;
  const info = db.prepare(
    'INSERT INTO quizzes (title,duration_seconds,negative_marks) VALUES (?,?,?)'
  ).run(title, duration_seconds || 600, negative_marks || 0);
  res.json({ id: info.lastInsertRowid });
});

router.post('/question', (req, res) => {
  const { quiz_id, question, option_a, option_b, option_c, option_d, correct, marks } = req.body;
  db.prepare(
    'INSERT INTO questions (quiz_id,question,option_a,option_b,option_c,option_d,correct,marks) VALUES (?,?,?,?,?,?,?,?)'
  ).run(quiz_id, question, option_a, option_b, option_c, option_d, correct, marks || 1);
  res.json({ ok: true });
});

router.post('/upload', upload.single('file'), (req, res) => {
  const rows = [];
  fs.createReadStream(req.file.path)
    .pipe(csv())
    .on('data', row => rows.push(row))
    .on('end', () => {
      const stmt = db.prepare(
        'INSERT INTO questions (quiz_id,question,option_a,option_b,option_c,option_d,correct,marks) VALUES (?,?,?,?,?,?,?,?)'
      );
      for (const r of rows)
        stmt.run(r.quiz_id, r.question, r.option_a, r.option_b, r.option_c, r.option_d, r.correct, r.marks || 1);
      fs.unlinkSync(req.file.path);
      res.json({ imported: rows.length });
    });
});

router.get('/stats/:quizId', (req, res) => {
  const stats = db.prepare(`
    SELECT COUNT(*) as attempts, AVG(score) as avg_score, MAX(score) as top_score
    FROM attempts WHERE quiz_id=?
  `).get(req.params.quizId);
  res.json(stats);
});

module.exports = router;