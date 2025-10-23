// script.js - NASA APOD gallery (robust fetch)
// WARNING: This file may contain an API key in plaintext. For production, use a secure approach.
const API_KEY = 'EdsTy1ReTTNxez9uu7zvW0Pr7WYHRuLraE19ll3B';

const factList = [
  "A day on Venus is longer than a year on Venus.",
  "Neutron stars can spin hundreds of times per second.",
  "There are more trees on Earth than stars in the Milky Way (estimated).",
  "The International Space Station travels at about 28,000 km/h.",
  "Black holes evaporate over incredibly long timescales via Hawking radiation.",
  "Saturn's rings are mostly ice and rock.",
  "Jupiter's Great Red Spot is a giant storm larger than Earth.",
  "Light from the Sun takes about 8 minutes to reach Earth.",
  "Mars hosts the tallest volcano in our solar system: Olympus Mons.",
  "The Moon is moving away from Earth ~3.8 cm per year."
];

function pickFact(){
  const el = document.getElementById('factBox');
  if(el) el.textContent = "Did you know? " + factList[Math.floor(Math.random()*factList.length)];
}

function isoToday(){
  return new Date().toISOString().slice(0,10);
}

function daysBefore(days){
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0,10);
}

// Robust fetchAPODRange with retries and per-day fallback
async function fetchAPODRange(start, end) {
  const maxAttempts = 3;
  const wait = ms => new Promise(res => setTimeout(res, ms));
  const urlForRange = (s,e) => `https://api.nasa.gov/planetary/apod?api_key=${API_KEY}&start_date=${s}&end_date=${e}`;

  // Try range request with retries
  for (let attempt=1; attempt<=maxAttempts; attempt++) {
    try {
      const resp = await fetch(urlForRange(start, end));
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(resp.status + ' ' + txt);
      }
      const data = await resp.json();
      return Array.isArray(data) ? data.reverse() : [data];
    } catch (err) {
      console.warn(`Range fetch attempt ${attempt} failed:`, err.message || err);
      if (attempt < maxAttempts) {
        await wait(800 * Math.pow(2, attempt)); // exponential backoff
        continue;
      }
      // after maxAttempts, fall through to per-day fallback
    }
  }

  // Fallback: fetch each date individually (slower but more reliable)
  console.warn('Falling back to per-day requests (slower).');
  const sDate = new Date(start);
  const eDate = new Date(end);
  const results = [];
  for (let d = new Date(sDate); d <= eDate; d.setDate(d.getDate() + 1)) {
    const iso = d.toISOString().slice(0,10);
    try {
      const resp = await fetch(`https://api.nasa.gov/planetary/apod?api_key=${API_KEY}&date=${iso}`);
      if (!resp.ok) {
        const txt = await resp.text();
        console.error('Per-day fetch failed for', iso, resp.status, txt);
        continue; // continue to next day
      }
      const item = await resp.json();
      results.push(item);
      await wait(200); // small pause to avoid bursts
    } catch (err) {
      console.error('Per-day request error for', iso, err);
    }
  }
  return results;
}

function createThumb(item){
  const div = document.createElement('div');
  div.className = 'gallery-item';
  const mediaWrap = document.createElement('div');

  if(item.media_type === 'image'){
    const img = document.createElement('img');
    img.src = item.hdurl || item.url;
    img.alt = item.title || 'APOD image';
    mediaWrap.appendChild(img);
  } else if(item.media_type === 'video'){
    if(item.url && (item.url.includes('youtube.com') || item.url.includes('youtu.be'))){
      const iframe = document.createElement('iframe');
      iframe.src = item.url.replace('watch?v=','embed/');
      iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      iframe.loading = 'lazy';
      mediaWrap.appendChild(iframe);
    } else {
      const a = document.createElement('a');
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Open video';
      a.className = 'video-link';
      mediaWrap.appendChild(a);
    }
  } else {
    const p = document.createElement('p');
    p.textContent = 'Unsupported media';
    mediaWrap.appendChild(p);
  }

  const title = document.createElement('p');
  title.className = 'thumb-title';
  title.textContent = item.title || '';

  const date = document.createElement('p');
  date.className = 'thumb-date';
  date.textContent = item.date || '';

  div.appendChild(mediaWrap);
  div.appendChild(title);
  div.appendChild(date);

  div.addEventListener('click', ()=> openModal(item));
  return div;
}

function openModal(item){
  const modal = document.getElementById('modal');
  if(modal) modal.setAttribute('aria-hidden','false');
  const mt = document.getElementById('modalTitle');
  if(mt) mt.textContent = item.title || '';
  const md = document.getElementById('modalDate');
  if(md) md.textContent = item.date || '';
  const me = document.getElementById('modalExplanation');
  if(me) me.textContent = item.explanation || '';

  const mediaEl = document.getElementById('modalMedia');
  if(!mediaEl) return;
  mediaEl.innerHTML = '';
  if(item.media_type === 'image'){
    const img = document.createElement('img');
    img.src = item.hdurl || item.url;
    img.alt = item.title || '';
    mediaEl.appendChild(img);
  } else if(item.media_type === 'video'){
    if(item.url.includes('youtube.com') || item.url.includes('youtu.be')){
      const iframe = document.createElement('iframe');
      iframe.src = item.url.replace('watch?v=','embed/');
      iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      iframe.setAttribute('allowfullscreen', '');
      mediaEl.appendChild(iframe);
    } else {
      const a = document.createElement('a');
      a.href = item.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Open video in new tab';
      mediaEl.appendChild(a);
    }
  } else {
    mediaEl.textContent = 'Unsupported media type';
  }
}

function closeModal(){
  const modal = document.getElementById('modal');
  if(modal) modal.setAttribute('aria-hidden','true');
  const mediaEl = document.getElementById('modalMedia');
  if(mediaEl) mediaEl.innerHTML = '';
}

document.addEventListener('DOMContentLoaded', ()=>{
  pickFact();

  // set default dates: last 7 days
  const startInput = document.getElementById('startDate');
  const endInput = document.getElementById('endDate');
  if(endInput) endInput.value = isoToday();
  if(startInput) startInput.value = daysBefore(6);

  const fetchBtn = document.getElementById('fetchBtn');
  if(fetchBtn){
    fetchBtn.addEventListener('click', async ()=>{
      const start = startInput ? startInput.value : isoToday();
      const end = endInput ? endInput.value : isoToday();
      const gallery = document.getElementById('gallery');
      if(gallery) gallery.innerHTML = '<p>Loading...</p>';
      try{
        const items = await fetchAPODRange(start,end);
        if(!items || items.length === 0){
          if(gallery) gallery.innerHTML = '<p style="color:crimson">No APOD entries found for this range.</p>';
          return;
        }
        if(gallery) gallery.innerHTML = '';
        items.forEach(it => {
          if(gallery) gallery.appendChild(createThumb(it));
        });
      }catch(err){
        if(gallery) gallery.innerHTML = '<p style="color:crimson">Error loading APODs: '+err.message+'</p>';
        console.error(err);
      }
    });
  }

  const modalClose = document.getElementById('modalClose');
  if(modalClose) modalClose.addEventListener('click', closeModal);
  const modal = document.getElementById('modal');
  if(modal) modal.addEventListener('click', (e)=>{
    if(e.target.id === 'modal') closeModal();
  });

  // initial fetch
  if(fetchBtn) fetchBtn.click();
});

