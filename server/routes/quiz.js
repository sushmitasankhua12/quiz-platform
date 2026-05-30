const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM quizzes').all());
});

router.get('/:id/questions', auth, (req, res) => {
  const qs = db.prepare(
    'SELECT id, question, option_a, option_b, option_c, option_d, marks FROM questions WHERE quiz_id=?'
  ).all(req.params.id);
  res.json(qs);
});

router.post('/:id/submit', auth, (req, res) => {
  const { answers, timeTaken } = req.body;
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id=?').get(req.params.id);
  const questions = db.prepare('SELECT * FROM questions WHERE quiz_id=?').all(req.params.id);

  let score = 0;
  const results = [];

  for (const q of questions) {
    const chosen = answers[q.id];
    const isCorrect = chosen === q.correct;
    if (isCorrect) score += q.marks;
    else if (chosen) score -= quiz.negative_marks;
    results.push({ questionId: q.id, chosen, correct: q.correct, isCorrect });
  }

  const attempt = db.prepare(
    'INSERT INTO attempts (user_id, quiz_id, score, time_taken) VALUES (?,?,?,?)'
  ).run(req.user.id, req.params.id, score, timeTaken);

  const insertAnswer = db.prepare(
    'INSERT INTO answers (attempt_id, question_id, chosen, is_correct) VALUES (?,?,?,?)'
  );
  for (const r of results) {
    insertAnswer.run(attempt.lastInsertRowid, r.questionId, r.chosen || null, r.isCorrect ? 1 : 0);
  }

  res.json({ score, results, attemptId: attempt.lastInsertRowid });
});

module.exports = router;