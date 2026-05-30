const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.use('/api/auth',        require('./routes/auth'));
app.use('/api/quiz',        require('./routes/quiz'));
app.use('/api/admin',       require('./routes/admin'));
app.use('/api/leaderboard', require('./routes/leaderboard'));

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});