let roomId = null;
let userId = localStorage.getItem('userId') || '';
const mySelections = new Set();
const layerGroups = { sido: L.layerGroup(), sigungu: L.layerGroup(), emd: L.layerGroup() };
let map;
let heatCount = {};
let loadingEl;

const SOURCE = window.__DATA_URLS__ || {};

function init() {
  const userInput = document.getElementById('userIdInput');
  if (userInput) userInput.value = userId;
  map = L.map('map', { center: [36.5,127.8], zoom: 7, minZoom: 6, maxZoom: 13 });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(map);
  layerGroups.sido.addTo(map);
  bindUI();
  // Lazy-load only SIDO initially
  loadGeoJSON(SOURCE.SIDO, 'sido', normalizeHighchartsKR);
}

function bindUI() {
  const el = id => document.getElementById(id);
  el('newRoomBtn').addEventListener('click', createRoom);
  el('joinRoomBtn').addEventListener('click', joinRoom);
  el('saveBtn').addEventListener('click', saveSelections);
  el('aggregateBtn').addEventListener('click', fetchAggregate);
  el('layerSido').addEventListener('change', e=>toggleLayer('sido', e.target.checked, SOURCE.SIDO, normalizeHighchartsKR));
  el('layerSigungu').addEventListener('change', e=>toggleLayer('sigungu', e.target.checked, SOURCE.SIGUNGU, normalizeSouthkoreaMaps));
  el('layerEmd').addEventListener('change', e=>toggleLayer('emd', e.target.checked, SOURCE.EMD, normalizeAdmdongkor));
}

function toggleLayer(level, on, url, normalizer) {
  if (on) {
    layerGroups[level].addTo(map);
    // If not loaded yet, load
    if (!layerGroups[level]._loaded && url) loadGeoJSON(url, level, normalizer);
  } else {
    map.removeLayer(layerGroups[level]);
  }
}

async function createRoom() {
  const res = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
  const data = await res.json();
  roomId = data.id;
  document.getElementById('roomIdInput').value = roomId;
  alert(`방 생성됨: ${roomId}`);
}

function joinRoom() {
  roomId = document.getElementById('roomIdInput').value.trim();
  userId = document.getElementById('userIdInput').value.trim() || `user_${Math.random().toString(36).slice(2,6)}`;
  localStorage.setItem('userId', userId);
  if (!roomId) return alert('Room ID를 입력하세요.');
  alert(`Room ${roomId} 입장. 사용자: ${userId}`);
}

async function saveSelections() {
  if (!roomId) return alert('먼저 방을 만들거나 입장하세요.');
  const res = await fetch(`/api/rooms/${roomId}/selections`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, regions: Array.from(mySelections) }),
  });
  const data = await res.json();
  if (data.ok) alert('저장되었습니다.');
}

async function fetchAggregate() {
  if (!roomId) return alert('먼저 방을 만들거나 입장하세요.');
  const res = await fetch(`/api/aggregate?roomId=${encodeURIComponent(roomId)}`);
  const data = await res.json();
  heatCount = {};
  (data.ranked || []).forEach(({ code, count }) => heatCount[code] = count);
  recolorFeaturesByHeat();
  renderRankedList(data.ranked);
}

function recolorFeaturesByHeat() {
  ['sido','sigungu','emd'].forEach(lv => {
    layerGroups[lv].eachLayer(layer => {
      const c = layer.feature?.properties?.code;
      const sel = mySelections.has(c);
      const count = heatCount[c] || 0;
      layer.setStyle(baseStyle(sel, count));
    });
  });
}

function baseStyle(selected, count) {
  const style = { color: '#666', weight: 1, fillOpacity: 0.15 };
  if (selected) return { color: '#008a00', weight: 2, fillColor: '#00aa00', fillOpacity: 0.55 };
  if (count > 0) return { ...style, fillOpacity: 0.35 };
  return style;
}

function onEachFeatureFactory(level) {
  return function onEachFeature(feature, layer) {
    const name = feature.properties?.name || feature.properties?.adm_nm || '이름 없음';
    const code = feature.properties?.code || feature.properties?.adm_cd || '';
    layer.bindTooltip(`${name} (${level})`, { sticky: true });
    layer.on('click', () => {
      if (!code) return;
      if (mySelections.has(code)) mySelections.delete(code);
      else mySelections.add(code);
      updateSelectionList(); layer.setStyle(baseStyle(mySelections.has(code), heatCount[code] || 0));
    });
  };
}

function updateSelectionList() {
  const ul = document.getElementById('selectionList');
  ul.innerHTML = '';
  Array.from(mySelections).forEach(code => {
    const li = document.createElement('li');
    const span = document.createElement('span'); span.textContent = code;
    const btn = document.createElement('button'); btn.textContent = '해제';
    btn.addEventListener('click', ()=>{ mySelections.delete(code); updateSelectionList(); recolorFeaturesByHeat(); });
    li.appendChild(span); li.appendChild(btn); ul.appendChild(li);
  });
}

function renderRankedList(ranked) {
  const ol = document.getElementById('rankedList');
  ol.innerHTML='';
  (ranked||[]).slice(0,20).forEach(({code,count})=>{
    const li=document.createElement('li'); li.textContent=`${code} - ${count}명 가능`; ol.appendChild(li);
  });
}

async function loadGeoJSON(url, level, normalizer) {
  try {
    showLoading(`로딩 중: ${level} ...`);
    const resp = await fetch(url);
    if (!resp.ok) throw new Error('fetch_error');
    const geoRaw = await resp.json();
    const geo = normalizer ? normalizer(geoRaw) : geoRaw;
    const layer = L.geoJSON(geo, { style: ()=>({ color: '#666', weight:1, fillOpacity: 0.15 }), onEachFeature: onEachFeatureFactory(level) });
    layerGroups[level].addLayer(layer);
    layerGroups[level]._loaded = true;
  } catch(e){ alert(`GeoJSON 로드 실패 (${level})`); console.warn('GeoJSON 로드 실패:', url, e); }
  finally { hideLoading(); }
}

// Normalizers to map different schemas to {properties: {code, name, level}}
function normalizeHighchartsKR(raw) {
  // Highcharts format uses "hc-key" and "name"; add code=name for uniqueness at admin1
  const features = (raw.features || []).map(f => ({
    ...f,
    properties: { ...(f.properties||{}), code: f.properties?.['hc-key'] || f.properties?.name, name: f.properties?.name, level: 'sido' }
  }));
  return { type:'FeatureCollection', features };
}
function normalizeSouthkoreaMaps(raw) {
  // southkorea-maps KOSTAT 2013 municipalities: expect 'id' or 'name_2'
  const features = (raw.features || []).map(f => {
    const props = f.properties || {};
    const code = props.code || props.SIG_CD || props.id || props.SIG_KOR_NM || props.name_2 || props.name;
    const name = props.SIG_KOR_NM || props.name_2 || props.name || props.SIG_ENG_NM || '시군구';
    return { ...f, properties: { ...props, code, name, level: 'sigungu' } };
  });
  return { type:'FeatureCollection', features };
}
function normalizeAdmdongkor(raw) {
  // admdongkor: use adm_cd (8자리), adm_nm
  const features = (raw.features || []).map(f => {
    const props = f.properties || {};
    return { ...f, properties: { ...props, code: props.adm_cd || props.adm_cd8, name: props.adm_nm, level: 'emd' } };
  });
  return { type:'FeatureCollection', features };
}

function showLoading(msg) {
  if (!loadingEl) {
    loadingEl = document.createElement('div');
    loadingEl.className = 'loading';
    loadingEl.style.position = 'absolute';
    loadingEl.style.top = '64px';
    loadingEl.style.left = '16px';
    loadingEl.style.background = 'rgba(255,255,255,0.9)';
    loadingEl.style.padding = '6px 10px';
    loadingEl.style.borderRadius = '8px';
    loadingEl.style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)';
    document.body.appendChild(loadingEl);
  }
  loadingEl.textContent = msg;
  loadingEl.style.display = 'block';
}
function hideLoading() { if (loadingEl) loadingEl.style.display = 'none'; }

window.addEventListener('DOMContentLoaded', init);