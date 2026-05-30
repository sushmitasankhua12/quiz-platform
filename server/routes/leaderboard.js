const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

router.get('/:quizId', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT u.name, a.score, a.time_taken, a.created_at,
           RANK() OVER (ORDER BY a.score DESC, a.time_taken ASC) AS rank
    FROM attempts a JOIN users u ON a.user_id = u.id
    WHERE a.quiz_id = ?
    ORDER BY rank LIMIT 50
  `).all(req.params.quizId);
  res.json(rows);
});

module.exports = router;