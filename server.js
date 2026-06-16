const express = require('express');
const path = require('path');
const { generatePage } = require('./server/generator');
const { generateCover } = require('./server/coverGen');
const { generateAudio } = require('./server/audioGen');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/songs', (req, res) => {
  const { locale = 'en', seed = '12345', page = 1, likes = 0 } = req.query;
  const songs = generatePage({
    locale,
    seed,
    page: parseInt(page),
    likes: parseFloat(likes)
  });
  res.json(songs);
});

app.get('/api/cover/:page/:songId', (req, res) => {
  const { seed = '12345', title = '', artist = '' } = req.query;
  const { page, songId } = req.params;
  const svg = generateCover({
    seed,
    page: parseInt(page),
    songId: parseInt(songId),
    title,
    artist
  });
  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
});

app.get('/api/audio/:page/:songId', (req, res) => {
  const { seed = '12345' } = req.query;
  const { page, songId } = req.params;
  const wav = generateAudio({
    seed,
    page: parseInt(page),
    songId: parseInt(songId)
  });
  res.setHeader('Content-Type', 'audio/wav');
  res.send(wav);
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Music running on http://localhost:${PORT}`);
});