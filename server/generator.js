const { fakerEN_US, fakerDE } = require('@faker-js/faker');
const seedrandom = require('seedrandom');
const fs = require('fs');
const path = require('path');

const PAGE_SIZE = 10;

const localesData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/locales.json'), 'utf8')
);

function seededRng(seed, page, index) {
  return seedrandom(`${seed}|${page}|${index}`);
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function generateLikes(avgLikes, rng) {
  if (avgLikes <= 0) return 0;
  if (avgLikes >= 10) return 10;
  const floor = Math.floor(avgLikes);
  const frac = avgLikes - floor;
  const likes = floor + (rng() < frac ? 1 : 0);
  return likes;
}

function applyTemplate(template, context, rng) {
  return template.replace(/{(\w+)}/g, (_, key) => {
    if (context[key]) return context[key];
    return pick(context[key + 's'] || [], rng);
  });
}

function generateTitle(locale, data, rng) {
  const template = pick(data.songTemplates, rng);
  const context = {
    adj: pick(data.adjectives, rng),
    noun: pick(data.nouns, rng),
    prefix: pick(data.prefixes, rng),
    suffix: pick(data.suffixes, rng)
  };
  let title = applyTemplate(template, context, rng);
  title = title.charAt(0).toUpperCase() + title.slice(1);
  return title;
}

function generateArtist(locale, data, rng) {
  const template = pick(data.artistTemplates, rng);

  if (locale === 'de') {
    const useFaker = rng() < 0.3;
    if (useFaker) {
      fakerDE.seed(Math.floor(rng() * 1e9));
      return fakerDE.person.fullName();
    }
    const context = {
      firstName: pick(data.firstNames, rng),
      lastName: pick(data.lastNames, rng),
      bandWord: pick(data.bandWords, rng),
      bandSuffix: pick(data.bandSuffixes, rng)
    };
    return applyTemplate(template, context, rng);
  } else {
    const useFaker = rng() < 0.3;
    if (useFaker) {
      fakerEN_US.seed(Math.floor(rng() * 1e9));
      return fakerEN_US.person.fullName();
    }
    const context = {
      firstName: pick(data.firstNames, rng),
      lastName: pick(data.lastNames, rng),
      bandWord: pick(data.bandWords, rng),
      bandSuffix: pick(data.bandSuffixes, rng)
    };
    return applyTemplate(template, context, rng);
  }
}

function generateAlbum(locale, data, rng) {
  const isSingle = rng() < 0.3;
  if (isSingle) return 'Single';

  const template = pick(data.albumTemplates, rng);
  const context = {
    adj: pick(data.albumAdjectives, rng),
    noun: pick(data.albumNouns, rng),
    prefix: pick(data.albumPrefixes, rng),
    preposition: pick(data.prepositions, rng)
  };
  return applyTemplate(template, context, rng);
}

function generateGenre(data, rng) {
  return pick(data.genres, rng);
}

function generateReview(data, rng) {
  return pick(data.reviews, rng);
}

function generatePage({ locale, seed, page, likes }) {
  const data = localesData[locale];
  const songs = [];

  for (let i = 0; i < PAGE_SIZE; i++) {
    const globalIndex = (page - 1) * PAGE_SIZE + i + 1;
    const contentRng = seededRng(seed, page, i);
    const likeRng = seededRng(`likes|${seed}`, 0, globalIndex);

    const title = generateTitle(locale, data, contentRng);
    const artist = generateArtist(locale, data, contentRng);
    const album = generateAlbum(locale, data, contentRng);
    const genre = generateGenre(data, contentRng);
    const review = generateReview(data, contentRng);
    const likesCount = generateLikes(likes, likeRng);

    songs.push({
      index: globalIndex,
      title,
      artist,
      album,
      genre,
      review,
      likes: likesCount,
      page: parseInt(page),
      songId: i
    });
  }
  return songs;
}

module.exports = { generatePage, PAGE_SIZE };