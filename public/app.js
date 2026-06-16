let locale = 'en';
let seed = '1';
let likes = 0;
let viewMode = 'table';
let tablePage = 1;
let galleryPage = 1;
let galleryLoading = false;
let galleryDone = false;
let currentAudio = null;
let currentPlayBtn = null;

const localeSelect = document.getElementById('locale-select');
const seedInput = document.getElementById('seed-input');
const randSeedBtn = document.getElementById('rand-seed-btn');
const likesRange = document.getElementById('likes-range');
const likesVal = document.getElementById('likes-val');
const tableViewEl = document.getElementById('table-view');
const galleryViewEl = document.getElementById('gallery-view');
const tableBody = document.getElementById('table-body');
const paginationEl = document.getElementById('pagination');
const galleryGrid = document.getElementById('gallery-grid');
const galleryLoader = document.getElementById('gallery-loader');
const btnTable = document.getElementById('btn-table');
const btnGallery = document.getElementById('btn-gallery');

const apiSongs = (page) => `/api/songs?locale=${locale}&seed=${encodeURIComponent(seed)}&page=${page}&likes=${likes}`;
const apiCover = (page, songId, title, artist) => `/api/cover/${page}/${songId}?seed=${encodeURIComponent(seed)}&title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`;
const apiAudio = (page, songId) => `/api/audio/${page}/${songId}?seed=${encodeURIComponent(seed)}`;

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function stopAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (currentPlayBtn) {
    currentPlayBtn.innerHTML = '<i class="bi bi-play-fill"></i> Play';
    currentPlayBtn.classList.remove('playing', 'btn-success');
    currentPlayBtn.classList.add('btn-primary');
    currentPlayBtn = null;
  }
}

window.togglePlay = function (page, songId, btn) {
  if (currentAudio && currentPlayBtn === btn) {
    stopAudio();
    return;
  }
  stopAudio();
  const audio = new Audio(apiAudio(page, songId));
  audio.play();
  btn.innerHTML = '<i class="bi bi-pause-fill"></i> Pause';
  btn.classList.add('playing', 'btn-success');
  btn.classList.remove('btn-primary');
  currentAudio = audio;
  currentPlayBtn = btn;
  audio.addEventListener('ended', stopAudio);
};

async function loadTable(page) {
  tablePage = page;
  const response = await fetch(apiSongs(page));
  const songs = await response.json();
  renderTableRows(songs);
  renderPagination(page);
}

function renderTableRows(songs) {
  tableBody.innerHTML = '';
  songs.forEach((song, idx) => {
    const rowId = `detail-${song.page}-${idx}`;
    const tr = document.createElement('tr');
    tr.innerHTML = `
            <td class="text-secondary">${song.index}</td>
            <td><strong>${escapeHtml(song.title)}</strong></td>
            <td>${escapeHtml(song.artist)}</td>
            <td>${escapeHtml(song.album)}</td>
            <td><span class="badge bg-secondary">${escapeHtml(song.genre)}</span></td>
            <td><span class="badge bg-danger"><i class="bi bi-heart-fill"></i> ${song.likes}</span></td>
            <td class="text-center">
                <button class="btn btn-sm btn-outline-secondary py-0 px-1 expand-btn"
                        data-bs-toggle="collapse" data-bs-target="#${rowId}">
                    <i class="bi bi-chevron-down rotate-icon"></i>
                </button>
            </td>
        `;
    tableBody.appendChild(tr);

    const detailTr = document.createElement('tr');
    detailTr.className = 'bg-body-tertiary';
    detailTr.innerHTML = `
            <td colspan="7" class="p-0 border-0">
                <div class="collapse" id="${rowId}">
                    <div class="d-flex gap-3 p-3 align-items-start flex-wrap">
                        <img src="${apiCover(song.page, idx, song.title, song.artist)}"
                          class="cover-thumb rounded" alt="cover" loading="lazy">
                        <div class="flex-grow-1">
                            <h5 class="mb-1">${escapeHtml(song.title)}</h5>
                            <div class="mb-2">${escapeHtml(song.artist)} · <em>${escapeHtml(song.album)}</em></div>
                            <p class="fst-italic text-secondary">"${escapeHtml(song.review)}"</p>
                            <button class="btn btn-primary btn-sm play-btn"
                                    onclick="togglePlay(${song.page},${idx},this)">
                                <i class="bi bi-play-fill"></i> Play (15 sec)
                            </button>
                        </div>
                    </div>
                </div>
            </td>
        `;
    tableBody.appendChild(detailTr);

    const btn = tr.querySelector('.expand-btn');
    const icon = btn.querySelector('.rotate-icon');
    const collapseEl = document.getElementById(rowId);
    collapseEl.addEventListener('show.bs.collapse', () => icon.classList.add('open'));
    collapseEl.addEventListener('hide.bs.collapse', () => icon.classList.remove('open'));
  });
}

function renderPagination(curPage) {
  paginationEl.innerHTML = '';
  if (curPage > 1) {
    const li = document.createElement('li');
    li.className = 'page-item';
    li.innerHTML = `<a class="page-link" href="#" data-page="${curPage - 1}">« Prev</a>`;
    paginationEl.appendChild(li);
  }
  for (let p = Math.max(1, curPage - 2); p <= curPage + 2; p++) {
    const li = document.createElement('li');
    li.className = `page-item ${p === curPage ? 'active' : ''}`;
    li.innerHTML = `<a class="page-link" href="#" data-page="${p}">${p}</a>`;
    paginationEl.appendChild(li);
  }
  const nextLi = document.createElement('li');
  nextLi.className = 'page-item';
  nextLi.innerHTML = `<a class="page-link" href="#" data-page="${curPage + 1}">Next »</a>`;
  paginationEl.appendChild(nextLi);
  paginationEl.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      loadTable(parseInt(link.dataset.page));
    });
  });
}

function resetGallery() {
  galleryGrid.innerHTML = '';
  galleryPage = 1;
  galleryLoading = false;
  galleryDone = false;
  stopAudio();
  loadGalleryBatch();
}

async function loadGalleryBatch() {
  if (galleryLoading || galleryDone) return;
  galleryLoading = true;
  galleryLoader.classList.remove('d-none');
  const response = await fetch(apiSongs(galleryPage));
  const songs = await response.json();
  galleryLoader.classList.add('d-none');
  if (!songs || songs.length === 0) {
    galleryDone = true;
    galleryLoading = false;
    return;
  }
  songs.forEach((song, idx) => {
    const col = document.createElement('div');
    col.className = 'col';
    col.innerHTML = `
            <div class="card h-100 gallery-card bg-dark border-secondary">
                <img src="${apiCover(song.page, idx, song.title, song.artist)}"
                    class="card-img-top" alt="cover" loading="lazy">
                <div class="card-body p-2">
                    <div class="fw-bold small text-truncate">${escapeHtml(song.title)}</div>
                    <div class="text-secondary small text-truncate">${escapeHtml(song.artist)}</div>
                    <div class="d-flex justify-content-between mt-2">
                        <span class="badge bg-secondary">${escapeHtml(song.genre)}</span>
                        <span class="badge bg-danger"><i class="bi bi-heart-fill"></i> ${song.likes}</span>
                    </div>
                    <button class="btn btn-primary btn-sm w-100 mt-2 gallery-play-btn"
                            data-page="${song.page}" data-idx="${idx}">
                        <i class="bi bi-play-fill"></i> Preview
                    </button>
                </div>
            </div>
        `;
    galleryGrid.appendChild(col);
    const playBtn = col.querySelector('.gallery-play-btn');
    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showGalleryPreview(playBtn, song.page, idx, song.title, song.artist, song.album, song.review);
    });
  });
  galleryPage++;
  galleryLoading = false;
}

function showGalleryPreview(btn, page, idx, title, artist, album, review) {
  const card = btn.closest('.gallery-card');
  const existingPreview = card.querySelector('.gallery-preview');
  if (existingPreview) {
    existingPreview.remove();
    return;
  }
  const previewDiv = document.createElement('div');
  previewDiv.className = 'gallery-preview p-3 bg-dark border-top border-secondary';
  previewDiv.innerHTML = `
        <div class="small">
            <div class="mb-2"><strong>${escapeHtml(album)}</strong></div>
            <div class="fst-italic text-secondary small mb-2">"${escapeHtml(review)}"</div>
            <audio controls src="${apiAudio(page, idx)}" class="w-100" style="height: 36px;"></audio>
        </div>
    `;
  card.appendChild(previewDiv);
  previewDiv.querySelector('audio').play();
}

window.addEventListener('scroll', () => {
  if (viewMode !== 'gallery') return;
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 500) {
    loadGalleryBatch();
  }
});

function setView(mode) {
  viewMode = mode;
  if (mode === 'table') {
    tableViewEl.classList.remove('d-none');
    galleryViewEl.classList.add('d-none');
    btnTable.classList.add('active');
    btnGallery.classList.remove('active');
    loadTable(tablePage);
  } else {
    tableViewEl.classList.add('d-none');
    galleryViewEl.classList.remove('d-none');
    btnTable.classList.remove('active');
    btnGallery.classList.add('active');
    resetGallery();
  }
}

function refresh() {
  if (viewMode === 'table') loadTable(1);
  else resetGallery();
}

localeSelect.addEventListener('change', () => {
  locale = localeSelect.value;
  refresh();
});

let seedTimer;
seedInput.addEventListener('input', () => {
  clearTimeout(seedTimer);
  seedTimer = setTimeout(() => {
    seed = seedInput.value.trim() || '0';
    refresh();
  }, 400);
});

randSeedBtn.addEventListener('click', () => {
  seed = String(Math.floor(Math.random() * 1e15));
  seedInput.value = seed;
  refresh();
});

likesRange.addEventListener('input', () => {
  likes = parseFloat(likesRange.value);
  likesVal.textContent = likes.toFixed(1);
  refresh();
});

btnTable.addEventListener('click', () => setView('table'));
btnGallery.addEventListener('click', () => setView('gallery'));

setView('table');