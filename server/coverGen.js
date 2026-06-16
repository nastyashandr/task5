const seedrandom = require('seedrandom');

function seededRng(seed, page, songId) {
  return seedrandom(`cover|${seed}|${page}|${songId}`);
}

function rngInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function rngFloat(rng, min, max) {
  return rng() * (max - min) + min;
}

function hsl(h, s, l) {
  return `hsl(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%)`;
}

function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current.trim());
  return lines;
}

function escapeXml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function generateCover({ seed, page, songId, title, artist }) {
  const rng = seededRng(seed, page, songId);
  const W = 300;
  const H = 300;

  const style = rngInt(rng, 0, 7);
  const hBase = rngFloat(rng, 0, 360);
  const hAccent = (hBase + rngFloat(rng, 120, 240)) % 360;
  const hMid = (hBase + rngFloat(rng, 40, 100)) % 360;

  const bgColor = hsl(hBase, rngFloat(rng, 55, 80), rngFloat(rng, 10, 25));
  const accentColor = hsl(hAccent, rngFloat(rng, 60, 90), rngFloat(rng, 45, 70));
  const midColor = hsl(hMid, rngFloat(rng, 50, 80), rngFloat(rng, 30, 55));
  const lightColor = hsl(hBase, rngFloat(rng, 30, 60), rngFloat(rng, 70, 90));

  const gradId = `g${songId}_${page}`;
  const grad2Id = `g2${songId}_${page}`;
  const filterId = `f${songId}_${page}`;

  let shapeSvg = '';

  if (style === 0) {
    const count = rngInt(rng, 5, 12);
    for (let i = 0; i < count; i++) {
      const cx = rngFloat(rng, 0, W);
      const cy = rngFloat(rng, 0, H);
      const r = rngFloat(rng, 20, 120);
      const color = i % 3 === 0 ? accentColor : i % 3 === 1 ? midColor : lightColor;
      const opacity = rngFloat(rng, 0.1, 0.4);
      if (rng() < 0.6) {
        shapeSvg += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(0)}" fill="${color}" opacity="${opacity.toFixed(2)}"/>`;
      } else {
        shapeSvg += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(0)}" fill="none" stroke="${color}" stroke-width="${rngFloat(rng, 2, 8).toFixed(1)}" opacity="${(opacity + 0.2).toFixed(2)}"/>`;
      }
    }
  } else if (style === 1) {
    const count = rngInt(rng, 20, 45);
    for (let i = 0; i < count; i++) {
      const x = rngFloat(rng, 0, W);
      const y = rngFloat(rng, 0, H);
      const w = rngFloat(rng, 5, 40);
      const h = rngFloat(rng, 5, 40);
      const rot = rngFloat(rng, 0, 360);
      const color = [accentColor, midColor, lightColor][rngInt(rng, 0, 2)];
      shapeSvg += `<rect x="${(x - w / 2).toFixed(0)}" y="${(y - h / 2).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${color}" opacity="${rngFloat(rng, 0.15, 0.5).toFixed(2)}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
  } else if (style === 2) {
    const count = rngInt(rng, 3, 8);
    for (let i = 0; i < count; i++) {
      const cx = rngFloat(rng, 50, W - 50);
      const cy = rngFloat(rng, 50, H - 50);
      const rx = rngFloat(rng, 30, 100);
      const ry = rngFloat(rng, 30, 100);
      const rot = rngFloat(rng, 0, 180);
      const color = [accentColor, midColor][rngInt(rng, 0, 1)];
      shapeSvg += `<ellipse cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${color}" opacity="${rngFloat(rng, 0.2, 0.5).toFixed(2)}" transform="rotate(${rot.toFixed(0)} ${cx.toFixed(0)} ${cy.toFixed(0)})"/>`;
    }
  } else if (style === 3) {
    const count = rngInt(rng, 6, 14);
    for (let i = 0; i < count; i++) {
      const x1 = rngFloat(rng, 0, W);
      const y1 = rngFloat(rng, 0, H);
      const x2 = rngFloat(rng, 0, W);
      const y2 = rngFloat(rng, 0, H);
      const width = rngFloat(rng, 2, 12);
      const color = [accentColor, midColor, lightColor][rngInt(rng, 0, 2)];
      shapeSvg += `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke="${color}" stroke-width="${width.toFixed(1)}" opacity="${rngFloat(rng, 0.2, 0.6).toFixed(2)}"/>`;
    }
  } else if (style === 4) {
    const sides = rngInt(rng, 3, 8);
    const cx = W / 2 + rngFloat(rng, -50, 50);
    const cy = H / 2 + rngFloat(rng, -50, 50);
    const radius = rngFloat(rng, 60, 120);
    const rot = rngFloat(rng, 0, 360);
    const points = [];
    for (let i = 0; i < sides; i++) {
      const angle = (rot + (i / sides) * Math.PI * 2);
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      points.push(`${x.toFixed(0)},${y.toFixed(0)}`);
    }
    shapeSvg += `<polygon points="${points.join(' ')}" fill="${accentColor}" opacity="${rngFloat(rng, 0.3, 0.6).toFixed(2)}"/>`;
  } else if (style === 5) {
    const count = rngInt(rng, 40, 80);
    for (let i = 0; i < count; i++) {
      const cx = rngFloat(rng, 0, W);
      const cy = rngFloat(rng, 0, H);
      const r = rngFloat(rng, 2, 8);
      const color = [accentColor, midColor, lightColor][rngInt(rng, 0, 2)];
      shapeSvg += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(0)}" fill="${color}" opacity="${rngFloat(rng, 0.3, 0.8).toFixed(2)}"/>`;
    }
  } else if (style === 6) {
    const count = rngInt(rng, 4, 10);
    for (let i = 0; i < count; i++) {
      const y = (i / count) * H;
      const amplitude = rngFloat(rng, 10, 50);
      const frequency = rngFloat(rng, 0.01, 0.04);
      const phase = rngFloat(rng, 0, Math.PI * 2);
      const points = [];
      for (let x = 0; x <= W; x += 8) {
        const yOff = Math.sin(x * frequency + phase) * amplitude;
        points.push(`${x},${(y + yOff).toFixed(0)}`);
      }
      const color = [accentColor, midColor][rngInt(rng, 0, 1)];
      shapeSvg += `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="${rngFloat(rng, 2, 6).toFixed(1)}" opacity="${rngFloat(rng, 0.3, 0.6).toFixed(2)}"/>`;
    }
  } else {
    const count = rngInt(rng, 5, 12);
    for (let i = 0; i < count; i++) {
      const x = rngFloat(rng, 20, W - 20);
      const y = rngFloat(rng, 20, H - 20);
      const size = rngFloat(rng, 15, 60);
      const points = [];
      for (let j = 0; j < 3; j++) {
        const angle = (j / 3) * Math.PI * 2 + rngFloat(rng, 0, Math.PI * 2);
        const px = x + Math.cos(angle) * size;
        const py = y + Math.sin(angle) * size;
        points.push(`${px.toFixed(0)},${py.toFixed(0)}`);
      }
      const color = [accentColor, midColor, lightColor][rngInt(rng, 0, 2)];
      shapeSvg += `<polygon points="${points.join(' ')}" fill="${color}" opacity="${rngFloat(rng, 0.2, 0.5).toFixed(2)}"/>`;
    }
  }

  const titleLines = wrapText(escapeXml(title || ''), 16);
  const artistEsc = escapeXml(artist || '');
  const titleFontSize = titleLines.length > 1 ? 18 : 22;
  const titleStartY = 45;

  const titleSvg = titleLines.map((line, i) =>
    `<text x="150" y="${titleStartY + i * (titleFontSize + 4)}" font-size="${titleFontSize}" font-family="'Arial Black', Arial, sans-serif" font-weight="900" fill="white" text-anchor="middle" dominant-baseline="middle" filter="url(#${filterId})">${line}</text>`
  ).join('');

  const artistY = H - 28;
  const subY = H - 50;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <defs>
            <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${bgColor}"/>
                <stop offset="50%" stop-color="${hsl((hBase + 20) % 360, 70, 18)}"/>
                <stop offset="100%" stop-color="${hsl((hBase + 50) % 360, 65, 12)}"/>
            </linearGradient>
            <radialGradient id="${grad2Id}" cx="30%" cy="30%" r="70%">
                <stop offset="0%" stop-color="rgba(255,255,255,0.15)"/>
                <stop offset="100%" stop-color="rgba(0,0,0,0.4)"/>
            </radialGradient>
            <filter id="${filterId}" x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="1" dy="2" stdDeviation="3" flood-color="rgba(0,0,0,0.8)"/>
            </filter>
            <pattern id="noise" x="0" y="0" width="4" height="4" patternUnits="userSpaceOnUse">
                <rect width="4" height="4" fill="transparent"/>
                <circle cx="${rngInt(rng, 0, 4)}" cy="${rngInt(rng, 0, 4)}" r="0.5" fill="white" opacity="${rngFloat(rng, 0.05, 0.15)}"/>
            </pattern>
        </defs>
        <rect width="${W}" height="${H}" fill="url(#${gradId})"/>
        <rect width="${W}" height="${H}" fill="url(#${grad2Id})"/>
        ${shapeSvg}
        <rect width="${W}" height="${H}" fill="url(#noise)"/>
        <rect width="${W}" height="85" fill="rgba(0,0,0,0.5)"/>
        <rect x="0" y="${H - 70}" width="${W}" height="70" fill="rgba(0,0,0,0.5)"/>
        ${titleSvg}
        <text x="150" y="${subY}" font-size="10" font-family="Arial, sans-serif" font-weight="bold" fill="${lightColor}" text-anchor="middle" opacity="0.7" letter-spacing="3">★ ALBUM ★</text>
        <text x="150" y="${artistY}" font-size="13" font-family="Arial, sans-serif" font-weight="bold" fill="${lightColor}" text-anchor="middle" dominant-baseline="middle" filter="url(#${filterId})" letter-spacing="1">${artistEsc}</text>
        <rect width="${W}" height="${H}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="3"/>
        <rect x="5" y="5" width="${W - 10}" height="${H - 10}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>
    </svg>`;
}

module.exports = { generateCover };