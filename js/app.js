(function (ns) {
const {
  VPX_CATEGORIES,
  VPX_PERFORMANCE_SCHEMA,
  formatSettingValue,
  normalizeValue,
  mergePerformanceIntoIni,
  parseVpxIni,
  DEFAULT_GITHUB_REPO,
  buildGitHubIssueUrl,
  decodeProfileFromHash,
  encodeProfileToHash,
  detectWebGLGpu,
  parseVirtualDesktopSettings,
  parseNvidiaNipXml,
  parseCollectorJson,
  POWERSHELL_COLLECTOR_SCRIPT,
  DEFAULT_PROFILE
} = ns;

const VD_LABELS = [
  ['connection', 'Connection'],
  ['streamerVersion', 'Streamer Version'],
  ['openXrRuntime', 'OpenXR Runtime'],
  ['codec', 'Codec'],
  ['vrFrameRate', 'VR Frame Rate'],
  ['vrGraphicsQuality', 'VR Graphics Quality'],
  ['vrBitrate', 'VR Bitrate'],
  ['ssw', 'SSW (Spacewarp)'],
  ['videoBuffering', 'Video Buffering']
];

const GEFORCE_LABELS = [
  ['driverVersion', 'Driver Version'],
  ['profileApp', 'Profile App (EXE)'],
  ['powerManagement', 'Power Management Mode'],
  ['verticalSync', 'Vertical Sync'],
  ['lowLatencyMode', 'Low Latency / Pre-Rendered Frames'],
  ['anisotropicFiltering', 'Anisotropic Filtering'],
  ['negativeLodBias', 'Negative LOD Bias'],
  ['anisotropicFilterOpt', 'Anisotropic Filter Optimization'],
  ['anisotropicSampleOpt', 'Anisotropic Sample Optimization'],
  ['maxFrameRate', 'Max Frame Rate']
];

const PINONE_PLUNGER_LABELS = [
  ['sensorCount', 'Sensor Count'],
  ['axis', 'Axis / Element'],
  ['mapping', 'Mapping'],
  ['mode', 'Mode'],
  ['deadzone', 'Deadzone'],
  ['rangeMax', 'Range Max'],
  ['gain', 'Gain'],
  ['legacyAxis', 'Legacy Player Axis']
];

const PINONE_NUDGE_LABELS = [
  ['sensorCount', 'Sensor Count'],
  ['type', 'Nudge Type'],
  ['strength', 'Strength'],
  ['accX', 'AccX (Left/Right)'],
  ['accY', 'AccY (Forward/Back)'],
  ['nudgeFilter', 'Nudge Filter'],
  ['legacyNudge', 'Legacy Nudge'],
  ['tiltSensitivity', 'Tilt Sensitivity']
];

const state = {
  directory: [],
  defaultProfileId: null,
  activeProfile: null,
  sharedProfile: null,
  userIniParsed: null,
  userIniRaw: '',
  shareModalIniParsed: null,
  filter: 'all',
  search: ''
};

// Elements
const els = {
  profileSelect: document.getElementById('profileSelect'),
  sharedBanner: document.getElementById('sharedBanner'),
  sharedBannerName: document.getElementById('sharedBannerName'),
  resetToDefaultBtn: document.getElementById('resetToDefaultBtn'),
  copyActiveLinkBtn: document.getElementById('copyActiveLinkBtn'),
  profileMode: document.getElementById('profileMode'),
  profileFps: document.getElementById('profileFps'),
  profileVpxVersion: document.getElementById('profileVpxVersion'),
  profileName: document.getElementById('profileName'),
  profileNotes: document.getElementById('profileNotes'),
  profileAuthor: document.getElementById('profileAuthor'),
  profileUpdated: document.getElementById('profileUpdated'),
  specGpu: document.getElementById('specGpu'),
  specCpu: document.getElementById('specCpu'),
  specRam: document.getElementById('specRam'),
  specHeadset: document.getElementById('specHeadset'),
  dropzone: document.getElementById('dropzone'),
  iniFileInput: document.getElementById('iniFileInput'),
  compareSummary: document.getElementById('compareSummary'),
  userFileName: document.getElementById('userFileName'),
  userFileType: document.getElementById('userFileType'),
  clearUserIniBtn: document.getElementById('clearUserIniBtn'),
  statMatch: document.getElementById('statMatch'),
  statDiff: document.getElementById('statDiff'),
  statHighDiff: document.getElementById('statHighDiff'),
  downloadMergedBtn: document.getElementById('downloadMergedBtn'),
  searchInput: document.getElementById('searchInput'),
  refColHeader: document.getElementById('refColHeader'),
  compareTableBody: document.getElementById('compareTableBody'),
  tableEmpty: document.getElementById('tableEmpty'),
  vdList: document.getElementById('vdList'),
  geforceList: document.getElementById('geforceList'),
  // PinOne section
  pinoneSection: document.getElementById('pinone'),
  pinoneControllerBadge: document.getElementById('pinoneControllerBadge'),
  pinoneNotes: document.getElementById('pinoneNotes'),
  pinonePlungerList: document.getElementById('pinonePlungerList'),
  pinoneNudgeList: document.getElementById('pinoneNudgeList'),
  userPinoneCard: document.getElementById('userPinoneCard'),
  userPinoneFile: document.getElementById('userPinoneFile'),
  userPinoneList: document.getElementById('userPinoneList'),
  pinoneSnippetCard: document.getElementById('pinoneSnippetCard'),
  pinoneSnippetCode: document.getElementById('pinoneSnippetCode'),
  copyPinoneSnippetBtn: document.getElementById('copyPinoneSnippetBtn'),
  // Share modal
  shareModal: document.getElementById('shareModal'),
  closeShareModalBtn: document.getElementById('closeShareModalBtn'),
  modalDropzone: document.getElementById('modalDropzone'),
  shareIniInput: document.getElementById('shareIniInput'),
  shareIniBrowseBtn: document.getElementById('shareIniBrowseBtn'),
  shareIniStatus: document.getElementById('shareIniStatus'),
  copyPsScriptBtn: document.getElementById('copyPsScriptBtn'),
  pasteSpecsBtn: document.getElementById('pasteSpecsBtn'),
  pasteSpecsBox: document.getElementById('pasteSpecsBox'),
  pasteSpecsArea: document.getElementById('pasteSpecsArea'),
  applyPastedSpecsBtn: document.getElementById('applyPastedSpecsBtn'),
  downloadJsonBtn: document.getElementById('downloadJsonBtn'),
  submitIssueBtn: document.getElementById('submitIssueBtn'),
  copyShareUrlBtn: document.getElementById('copyShareUrlBtn'),
  toast: document.getElementById('toast')
};

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, 3000);
}

/* ==================== HERO DOT MATRIX CANVAS ==================== */
function renderHeroMatrix() {
  const canvas = document.getElementById('heroMatrix');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const draw = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const colSpacing = 14;
    const segHeight = 9;
    const segGap = 4;
    const cols = Math.floor(w / colSpacing);

    for (let c = 0; c < cols; c += 1) {
      const x = c * colSpacing + 4;
      const normX = c / Math.max(cols - 1, 1);
      // Stronger bars along left and right edges, very subtle in center behind text
      const edgeWeight = Math.pow(Math.abs(normX - 0.5) * 2, 1.85);
      if (edgeWeight < 0.08) continue;

      // Deterministic pseudo-random wave pattern
      const wave =
        0.5 +
        0.3 * Math.sin(c * 0.43) +
        0.2 * Math.cos(c * 0.19 + 1.1);
      const maxRows = Math.floor((h * (0.28 + wave * 0.68)) / (segHeight + segGap));

      for (let r = 0; r < maxRows; r += 1) {
        const y = h - 74 - r * (segHeight + segGap);
        if (y < 10) break;
        const heightFade = Math.max(0, 1 - r / Math.max(maxRows, 1));
        const alpha = edgeWeight * (0.14 + 0.56 * heightFade) * (0.55 + 0.45 * Math.sin(c * 1.7 + r * 0.6));
        if (alpha < 0.04) continue;
        ctx.fillStyle = `rgba(176, 210, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(x, y, 2.2, segHeight);
      }
    }
  };

  draw();
  window.addEventListener('resize', draw);
}

/* ==================== PROFILE LOADING ==================== */
async function loadDirectory() {
  try {
    const res = await fetch('profiles/index.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.directory = data.profiles || [];
    state.defaultProfileId = data.defaultProfileId || (state.directory[0] && state.directory[0].id);
  } catch (err) {
    // Fallback for local file:// preview where browser CORS blocks fetch()
    if (DEFAULT_PROFILE) {
      state.directory = [{
        id: DEFAULT_PROFILE.id,
        name: DEFAULT_PROFILE.name,
        author: DEFAULT_PROFILE.author,
        mode: DEFAULT_PROFILE.mode,
        targetFps: DEFAULT_PROFILE.targetFps,
        gpu: DEFAULT_PROFILE.hardware?.gpu,
        headset: DEFAULT_PROFILE.hardware?.headset,
        _inline: DEFAULT_PROFILE
      }];
      state.defaultProfileId = DEFAULT_PROFILE.id;
    } else {
      console.error('Could not load profiles/index.json:', err);
      showToast('Could not load profile directory.');
    }
  }
}

async function fetchProfileByEntry(entry) {
  if (entry._inline) return entry._inline;
  const res = await fetch(entry.file);
  if (!res.ok) throw new Error(`Failed to load ${entry.file}`);
  return res.json();
}

function populateProfileSelect() {
  els.profileSelect.innerHTML = '';

  if (state.sharedProfile) {
    const opt = document.createElement('option');
    opt.value = '__shared__';
    opt.textContent = `Shared: ${state.sharedProfile.name || state.sharedProfile.author || 'Custom Profile'}`;
    els.profileSelect.appendChild(opt);
  }

  for (const entry of state.directory) {
    const opt = document.createElement('option');
    opt.value = entry.id;
    opt.textContent = entry.name;
    els.profileSelect.appendChild(opt);
  }

  if (state.sharedProfile) {
    els.profileSelect.value = '__shared__';
  } else if (state.activeProfile) {
    els.profileSelect.value = state.activeProfile.id;
  }
}

function renderProfile(profile) {
  state.activeProfile = profile;
  if (!profile) return;

  els.profileMode.textContent = profile.mode || 'VR';
  els.profileFps.textContent = profile.targetFps ? `${profile.targetFps} FPS Target` : 'FPS Unspecified';
  els.profileVpxVersion.textContent = profile.vpxVersion || 'VPX 10.9';
  els.profileName.textContent = profile.name || `${profile.author || 'Community'} Config`;
  els.profileNotes.textContent = profile.notes || '';
  els.profileAuthor.textContent = profile.author || 'Community';
  els.profileUpdated.textContent = profile.updated ? `Updated ${profile.updated}` : '';

  const hw = profile.hardware || {};
  els.specGpu.textContent = hw.gpu || '—';
  els.specCpu.textContent = hw.cpu || '—';
  els.specRam.textContent = hw.ram || '—';
  els.specHeadset.textContent = hw.headset || '—';

  els.refColHeader.textContent = profile.author ? `${profile.author}'s Setting` : 'Reference';

  renderKvList(els.vdList, VD_LABELS, profile.virtualDesktop || {});
  renderKvList(els.geforceList, GEFORCE_LABELS, profile.geforce || {});
  renderPinoneSection();
  renderComparisonTable();
}

function renderPinoneSection() {
  const pinone = state.activeProfile?.pinone;
  if (!pinone) {
    els.pinoneSection.classList.add('hidden');
    return;
  }

  els.pinoneSection.classList.remove('hidden');
  els.pinoneControllerBadge.textContent = pinone.controller || 'PinOne';
  els.pinoneNotes.textContent = pinone.notes || '';
  els.pinoneNotes.classList.toggle('hidden', !pinone.notes);

  const plungerLabels = PINONE_PLUNGER_LABELS.filter(([k]) => pinone.plunger && pinone.plunger[k] !== undefined && pinone.plunger[k] !== '');
  const nudgeLabels = PINONE_NUDGE_LABELS.filter(([k]) => pinone.nudge && pinone.nudge[k] !== undefined && pinone.nudge[k] !== '');
  renderKvList(els.pinonePlungerList, plungerLabels, pinone.plunger || {});
  renderKvList(els.pinoneNudgeList, nudgeLabels, pinone.nudge || {});

  if (Array.isArray(pinone.iniSnippet) && pinone.iniSnippet.length > 0) {
    els.pinoneSnippetCard.classList.remove('hidden');
    els.pinoneSnippetCode.textContent = pinone.iniSnippet.join('\n');
  } else {
    els.pinoneSnippetCard.classList.add('hidden');
    els.pinoneSnippetCode.textContent = '';
  }

  renderUserPinoneComparison();
}

function renderUserPinoneComparison() {
  const userPinone = state.userIniParsed?.pinone;
  if (!userPinone) {
    els.userPinoneCard.classList.add('hidden');
    return;
  }

  const rows = [];
  if (userPinone.plunger?.mapping) rows.push(['plungerMapping', 'Plunger Mapping']);
  if (userPinone.plunger?.legacyAxis) rows.push(['legacyAxis', 'Legacy Plunger Axis']);
  if (userPinone.nudge?.type) rows.push(['nudgeType', 'Nudge Type']);
  if (userPinone.nudge?.strength) rows.push(['nudgeStrength', 'Nudge Strength']);
  if (userPinone.nudge?.accX) rows.push(['accX', 'AccX']);
  if (userPinone.nudge?.accY) rows.push(['accY', 'AccY']);
  if (userPinone.nudge?.nudgeFilter) rows.push(['nudgeFilter', 'Nudge Filter']);
  if (userPinone.nudge?.legacyNudge) rows.push(['legacyNudge', 'Legacy Nudge']);
  if (userPinone.nudge?.tiltSensitivity) rows.push(['tiltSensitivity', 'Tilt Sensitivity']);

  if (rows.length === 0) {
    els.userPinoneCard.classList.add('hidden');
    return;
  }

  const flatData = {
    plungerMapping: userPinone.plunger?.mapping,
    legacyAxis: userPinone.plunger?.legacyAxis,
    nudgeType: userPinone.nudge?.type,
    nudgeStrength: userPinone.nudge?.strength,
    accX: userPinone.nudge?.accX,
    accY: userPinone.nudge?.accY,
    nudgeFilter: userPinone.nudge?.nudgeFilter,
    legacyNudge: userPinone.nudge?.legacyNudge,
    tiltSensitivity: userPinone.nudge?.tiltSensitivity
  };

  els.userPinoneFile.textContent = state.userIniParsed.filename || 'Your INI';
  renderKvList(els.userPinoneList, rows, flatData);
  els.userPinoneCard.classList.remove('hidden');
}

function renderKvList(container, labelDefs, data) {
  container.innerHTML = '';
  for (const [key, label] of labelDefs) {
    const raw = data[key];
    const hasVal = raw !== undefined && raw !== null && String(raw).trim() !== '';
    const text = hasVal ? String(raw) : 'Not specified';
    const isTbd = !hasVal || /\(TBD\)/i.test(text);

    const row = document.createElement('div');
    row.className = 'kv-row';
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = text;
    if (isTbd) dd.classList.add('tbd');
    row.appendChild(dt);
    row.appendChild(dd);
    container.appendChild(row);
  }
}

/* ==================== COMPARISON TABLE ==================== */
function getProfileRawValue(vpxObj, section, key) {
  if (!vpxObj || !vpxObj[section]) return undefined;
  const v = vpxObj[section][key];
  return v !== undefined && v !== null && String(v).trim() !== '' ? String(v).trim() : undefined;
}

function renderComparisonTable() {
  const refVpx = state.activeProfile?.vpx || { Player: {}, PlayerVR: {} };
  const userParsed = state.userIniParsed;
  const query = state.search.trim().toLowerCase();

  let matchCount = 0;
  let diffCount = 0;
  let highDiffCount = 0;

  const grouped = new Map();
  for (const cat of VPX_CATEGORIES) {
    grouped.set(cat.id, []);
  }

  for (const def of VPX_PERFORMANCE_SCHEMA) {
    const refRaw = getProfileRawValue(refVpx, def.section, def.key);
    const refIsOmitted = refRaw === undefined;
    const refEffective = refIsOmitted ? def.defaultValue : refRaw;

    const userRaw = userParsed ? getProfileRawValue(userParsed.vpx, def.section, def.key) : undefined;
    const userIsOmitted = userParsed ? userRaw === undefined : false;
    const userEffective = userParsed ? (userIsOmitted ? def.defaultValue : userRaw) : undefined;

    const hasComparison = Boolean(userParsed);
    const isMatch = hasComparison ? normalizeValue(refEffective) === normalizeValue(userEffective) : false;
    const isDiff = hasComparison && !isMatch;

    if (hasComparison) {
      if (isMatch) matchCount += 1;
      if (isDiff) {
        diffCount += 1;
        if (def.impact === 'high') highDiffCount += 1;
      }
    }

    // Apply filters
    if (state.filter === 'diff' && (!hasComparison || !isDiff)) continue;
    if (state.filter === 'high' && def.impact !== 'high') continue;
    if (query) {
      const hay = `${def.label} ${def.key} ${def.section} ${def.description}`.toLowerCase();
      if (!hay.includes(query)) continue;
    }

    grouped.get(def.category).push({
      def,
      refDisplay: formatSettingValue(def, refRaw, { isOmitted: refIsOmitted }),
      userDisplay: hasComparison ? formatSettingValue(def, userRaw, { isOmitted: userIsOmitted }) : '—',
      hasComparison,
      isMatch,
      isDiff
    });
  }

  // Update summary pills
  if (userParsed) {
    els.compareSummary.classList.remove('hidden');
    els.downloadMergedBtn.classList.remove('hidden');
    els.userFileName.textContent = userParsed.filename;
    els.userFileType.textContent = userParsed.fileTypeLabel;
    els.statMatch.textContent = String(matchCount);
    els.statDiff.textContent = String(diffCount);
    els.statHighDiff.textContent = String(highDiffCount);
  } else {
    els.compareSummary.classList.add('hidden');
    els.downloadMergedBtn.classList.add('hidden');
  }

  // Render rows
  els.compareTableBody.innerHTML = '';
  let renderedRows = 0;

  for (const cat of VPX_CATEGORIES) {
    const items = grouped.get(cat.id);
    if (!items || items.length === 0) continue;

    const catTr = document.createElement('tr');
    catTr.className = 'category-row';
    const catTd = document.createElement('td');
    catTd.colSpan = 5;
    catTd.innerHTML = `<span class="category-title">${escapeHtml(cat.title)}</span><span class="category-sub">${escapeHtml(cat.subtitle)}</span>`;
    catTr.appendChild(catTd);
    els.compareTableBody.appendChild(catTr);

    for (const row of items) {
      renderedRows += 1;
      const tr = document.createElement('tr');
      if (row.isDiff) tr.classList.add('row-diff');

      let statusHtml = '<span class="status-pill status-none">Drop INI</span>';
      if (row.hasComparison) {
        if (row.isMatch) {
          statusHtml = '<span class="status-pill status-match">Match</span>';
        } else if (row.def.impact === 'high') {
          statusHtml = '<span class="status-pill status-diff-high">Diff · High</span>';
        } else {
          statusHtml = '<span class="status-pill status-diff">Diff</span>';
        }
      }

      tr.innerHTML = `
        <td class="col-setting">
          <div class="setting-name">${escapeHtml(row.def.label)}</div>
          <div class="setting-meta">
            <code>[${escapeHtml(row.def.section)}] ${escapeHtml(row.def.key)}</code>
            — ${escapeHtml(row.def.description)}
          </div>
        </td>
        <td class="col-impact">
          <span class="impact-badge impact-${row.def.impact}">${row.def.impact}</span>
        </td>
        <td class="col-ref val-cell">${escapeHtml(row.refDisplay)}</td>
        <td class="col-user val-cell ${row.hasComparison ? '' : 'val-muted'}">${escapeHtml(row.userDisplay)}</td>
        <td class="col-status">${statusHtml}</td>
      `;
      els.compareTableBody.appendChild(tr);
    }
  }

  els.tableEmpty.classList.toggle('hidden', renderedRows > 0);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ==================== FILE DROP HANDLING ==================== */
async function handleUserIniFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    state.userIniRaw = text;
    state.userIniParsed = parseVpxIni(text, file.name);
    renderUserPinoneComparison();
    renderComparisonTable();
    showToast(`Loaded ${file.name} (${state.userIniParsed.presentCount}/${state.userIniParsed.totalKeys} keys found)`);
  } catch (err) {
    console.error('Failed to read INI file:', err);
    showToast('Could not read that file.');
  }
}

function wireDropzone() {
  // Prevent the browser from opening dropped files in the tab
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  els.dropzone.addEventListener('click', () => els.iniFileInput.click());
  els.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      els.iniFileInput.click();
    }
  });

  els.iniFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleUserIniFile(file);
    els.iniFileInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      els.dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    els.dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      els.dropzone.classList.remove('drag-over');
    });
  });

  els.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer?.files?.[0];
    if (file) handleUserIniFile(file);
  });

  els.clearUserIniBtn.addEventListener('click', () => {
    state.userIniParsed = null;
    state.userIniRaw = '';
    if (state.filter === 'diff') {
      state.filter = 'all';
      document.querySelectorAll('.seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.filter === 'all');
      });
    }
    renderUserPinoneComparison();
    renderComparisonTable();
  });

  els.downloadMergedBtn.addEventListener('click', () => {
    if (!state.userIniRaw || !state.activeProfile) return;
    const merged = mergePerformanceIntoIni(state.userIniRaw, state.activeProfile.vpx);
    const baseName = (state.userIniParsed?.filename || 'VPinballX.ini').replace(/\.ini$/i, '');
    downloadTextFile(`${baseName}-tuned.ini`, merged, 'text/plain;charset=utf-8');
    showToast('Downloaded merged INI with your personal settings preserved.');
  });
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ==================== SHARE MODAL ==================== */
function prefillPinoneForm(parsedPinone) {
  if (!parsedPinone) return;
  if (parsedPinone.plunger?.mapping && !document.getElementById('fPinonePlunger').value) {
    document.getElementById('fPinonePlunger').value = parsedPinone.plunger.mapping;
  }
  if (parsedPinone.nudge?.type && !document.getElementById('fPinoneNudgeType').value) {
    document.getElementById('fPinoneNudgeType').value = parsedPinone.nudge.type;
  }
  if (parsedPinone.nudge?.strength && !document.getElementById('fPinoneNudgeStrength').value) {
    document.getElementById('fPinoneNudgeStrength').value = parsedPinone.nudge.strength;
  }
  if (parsedPinone.nudge?.accX && !document.getElementById('fPinoneAccX').value) {
    document.getElementById('fPinoneAccX').value = parsedPinone.nudge.accX;
  }
  if (parsedPinone.nudge?.accY && !document.getElementById('fPinoneAccY').value) {
    document.getElementById('fPinoneAccY').value = parsedPinone.nudge.accY;
  }
}

function applyImportedSpecs(specs) {
  if (!specs || typeof specs !== 'object') return 0;
  let count = 0;
  const setVal = (id, val) => {
    if (val === undefined || val === null || String(val).trim() === '') return;
    const el = document.getElementById(id);
    if (el) {
      el.value = String(val).trim();
      count += 1;
    }
  };

  if (specs.hardware) {
    setVal('fCpu', specs.hardware.cpu);
    setVal('fGpu', specs.hardware.gpu);
    setVal('fRam', specs.hardware.ram);
    setVal('fHeadset', specs.hardware.headset);
  }
  if (specs.virtualDesktop) {
    setVal('fVdConnection', specs.virtualDesktop.connection);
    setVal('fVdStreamer', specs.virtualDesktop.streamerVersion);
    setVal('fVdRuntime', specs.virtualDesktop.openXrRuntime);
    setVal('fVdCodec', specs.virtualDesktop.codec);
    setVal('fVdFrameRate', specs.virtualDesktop.vrFrameRate);
    setVal('fVdQuality', specs.virtualDesktop.vrGraphicsQuality);
    setVal('fVdBitrate', specs.virtualDesktop.vrBitrate);
    setVal('fVdSsw', specs.virtualDesktop.ssw);
    setVal('fVdBuffering', specs.virtualDesktop.videoBuffering);
  }
  if (specs.geforce) {
    setVal('fNvDriver', specs.geforce.driverVersion);
    setVal('fNvApp', specs.geforce.profileApp);
    setVal('fNvPower', specs.geforce.powerManagement);
    setVal('fNvVsync', specs.geforce.verticalSync);
    setVal('fNvLatency', specs.geforce.lowLatencyMode);
    setVal('fNvAniso', specs.geforce.anisotropicFiltering);
    setVal('fNvLod', specs.geforce.negativeLodBias);
    setVal('fNvMaxFps', specs.geforce.maxFrameRate);
  }
  return count;
}

async function handleShareModalFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) return;

  const summary = [];
  for (const file of files) {
    const ext = file.name.toLowerCase().split('.').pop();
    const text = await file.text();

    if (ext === 'ini' || ext === 'txt') {
      state.shareModalIniParsed = parseVpxIni(text, file.name);
      summary.push(`${file.name} (${state.shareModalIniParsed.presentCount}/${state.shareModalIniParsed.totalKeys} keys)`);
      if (state.shareModalIniParsed.vpxBuild) {
        document.getElementById('fVpxVersion').value = `10.9 (rev ${state.shareModalIniParsed.vpxBuild})`;
      }
      prefillPinoneForm(state.shareModalIniParsed.pinone);
    } else if (ext === 'json') {
      const vd = parseVirtualDesktopSettings(text);
      if (vd) {
        const n = applyImportedSpecs(vd);
        summary.push(`${file.name} (VD: ${n} fields)`);
      } else {
        const col = parseCollectorJson(text);
        if (col) {
          const n = applyImportedSpecs(col);
          summary.push(`${file.name} (${n} fields)`);
        } else {
          showToast(`Could not recognize fields in ${file.name}.`);
        }
      }
    } else if (ext === 'nip' || ext === 'xml') {
      const nip = parseNvidiaNipXml(text);
      if (nip) {
        const n = applyImportedSpecs(nip);
        summary.push(`${file.name} (GeForce: ${n} fields)`);
      } else {
        showToast(`Could not find GeForce overrides in ${file.name}.`);
      }
    }
  }

  if (summary.length > 0) {
    els.shareIniStatus.textContent = `Loaded ${summary.join(' · ')}`;
    showToast(`Imported ${summary.length} file(s).`);
  }
}

function openShareModal() {
  // Pre-fill GPU via WebGL if empty
  const gpuInput = document.getElementById('fGpu');
  if (gpuInput && !gpuInput.value.trim() && typeof detectWebGLGpu === 'function') {
    const detected = detectWebGLGpu();
    if (detected) {
      gpuInput.value = detected;
    }
  }

  // Pre-fill from already-dropped INI if user has one
  if (state.userIniParsed && !state.shareModalIniParsed) {
    state.shareModalIniParsed = state.userIniParsed;
    els.shareIniStatus.textContent = `Using ${state.userIniParsed.filename} (${state.userIniParsed.presentCount}/${state.userIniParsed.totalKeys} keys)`;
    if (state.userIniParsed.vpxBuild) {
      document.getElementById('fVpxVersion').value = `10.9 (rev ${state.userIniParsed.vpxBuild})`;
    }
    prefillPinoneForm(state.userIniParsed.pinone);
  }
  els.shareModal.classList.remove('hidden');
}

function closeShareModal() {
  els.shareModal.classList.add('hidden');
}

function buildProfileFromForm() {
  const author = document.getElementById('fAuthor').value.trim() || 'Community';
  const mode = document.getElementById('fMode').value;
  const gpu = document.getElementById('fGpu').value.trim() || 'Unspecified GPU';
  const targetFps = Number(document.getElementById('fTargetFps').value) || 90;
  const slug = `${author}-${gpu.replace(/[^a-z0-9]+/gi, '-')}-${targetFps}fps-${mode}`
    .toLowerCase()
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);

  const vpxData = state.shareModalIniParsed?.vpx || state.activeProfile?.vpx || { Player: {}, PlayerVR: {} };

  const pinoneController = document.getElementById('fPinoneController').value.trim();
  const pinonePlunger = document.getElementById('fPinonePlunger').value.trim();
  const pinoneNudgeType = document.getElementById('fPinoneNudgeType').value.trim();
  const pinoneNudgeStrength = document.getElementById('fPinoneNudgeStrength').value.trim();
  const pinoneAccX = document.getElementById('fPinoneAccX').value.trim();
  const pinoneAccY = document.getElementById('fPinoneAccY').value.trim();
  const pinoneNotes = document.getElementById('fPinoneNotes').value.trim();

  const hasPinone = Boolean(
    pinoneController || pinonePlunger || pinoneNudgeType || pinoneNudgeStrength || pinoneAccX || pinoneAccY || pinoneNotes
  );

  const profile = {
    id: slug,
    name: `${author} — ${gpu} · ${targetFps} FPS ${mode}`,
    author,
    updated: new Date().toISOString().slice(0, 10),
    mode,
    vpxVersion: document.getElementById('fVpxVersion').value.trim() || '10.9',
    targetFps,
    notes: document.getElementById('fNotes').value.trim(),
    hardware: {
      cpu: document.getElementById('fCpu').value.trim(),
      gpu,
      ram: document.getElementById('fRam').value.trim(),
      headset: document.getElementById('fHeadset').value.trim()
    },
    virtualDesktop: {
      connection: document.getElementById('fVdConnection').value.trim(),
      streamerVersion: document.getElementById('fVdStreamer').value.trim(),
      openXrRuntime: document.getElementById('fVdRuntime').value.trim(),
      codec: document.getElementById('fVdCodec').value.trim(),
      vrFrameRate: document.getElementById('fVdFrameRate').value.trim(),
      vrGraphicsQuality: document.getElementById('fVdQuality').value.trim(),
      vrBitrate: document.getElementById('fVdBitrate').value.trim(),
      ssw: document.getElementById('fVdSsw').value.trim(),
      videoBuffering: document.getElementById('fVdBuffering').value.trim()
    },
    geforce: {
      driverVersion: document.getElementById('fNvDriver').value.trim(),
      profileApp: document.getElementById('fNvApp').value.trim(),
      powerManagement: document.getElementById('fNvPower').value.trim(),
      verticalSync: document.getElementById('fNvVsync').value.trim(),
      lowLatencyMode: document.getElementById('fNvLatency').value.trim(),
      anisotropicFiltering: document.getElementById('fNvAniso').value.trim(),
      negativeLodBias: document.getElementById('fNvLod').value.trim(),
      maxFrameRate: document.getElementById('fNvMaxFps').value.trim()
    },
    vpx: vpxData
  };

  if (hasPinone) {
    profile.pinone = {
      controller: pinoneController || 'PinOne',
      notes: pinoneNotes,
      plunger: pinonePlunger ? { mapping: pinonePlunger } : {},
      nudge: {
        type: pinoneNudgeType,
        strength: pinoneNudgeStrength,
        accX: pinoneAccX,
        accY: pinoneAccY
      }
    };
  }

  return profile;
}

function wireShareModal() {
  ['navShareBtn', 'heroShareBtn', 'barShareBtn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', openShareModal);
  });

  els.closeShareModalBtn.addEventListener('click', closeShareModal);
  els.shareModal.addEventListener('click', (e) => {
    if (e.target === els.shareModal) closeShareModal();
  });

  els.shareIniBrowseBtn.addEventListener('click', () => els.shareIniInput.click());
  els.shareIniInput.addEventListener('change', async (e) => {
    await handleShareModalFiles(e.target.files);
    els.shareIniInput.value = '';
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    els.modalDropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      els.modalDropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    els.modalDropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      els.modalDropzone.classList.remove('drag-over');
    });
  });

  els.modalDropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await handleShareModalFiles(e.dataTransfer?.files);
  });

  els.copyPsScriptBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(POWERSHELL_COLLECTOR_SCRIPT);
      showToast('PowerShell script copied! Run it in PowerShell, then click Paste Detected JSON.');
    } catch {
      window.prompt('Copy this PowerShell script:', POWERSHELL_COLLECTOR_SCRIPT);
    }
  });

  els.pasteSpecsBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = parseCollectorJson(text) || parseVirtualDesktopSettings(text);
      if (parsed) {
        const count = applyImportedSpecs(parsed);
        showToast(`Applied ${count} detected field(s) from clipboard!`);
        els.pasteSpecsBox.classList.add('hidden');
        return;
      }
    } catch {
      // Clipboard read blocked — fall back to manual paste box
    }
    els.pasteSpecsBox.classList.remove('hidden');
    els.pasteSpecsArea.focus();
  });

  els.applyPastedSpecsBtn.addEventListener('click', () => {
    const text = els.pasteSpecsArea.value.trim();
    const parsed = parseCollectorJson(text) || parseVirtualDesktopSettings(text);
    if (!parsed) {
      showToast('Could not parse JSON — make sure you copied the full PowerShell output.');
      return;
    }
    const count = applyImportedSpecs(parsed);
    showToast(`Applied ${count} detected field(s)!`);
    els.pasteSpecsArea.value = '';
    els.pasteSpecsBox.classList.add('hidden');
  });

  els.copyShareUrlBtn.addEventListener('click', async () => {
    const profile = buildProfileFromForm();
    const hash = await encodeProfileToHash(profile);
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable link copied to clipboard!');
    } catch {
      window.prompt('Copy your shareable link:', shareUrl);
    }
  });

  els.downloadJsonBtn.addEventListener('click', () => {
    const profile = buildProfileFromForm();
    downloadTextFile(`${profile.id}.json`, JSON.stringify(profile, null, 2), 'application/json');
    showToast(`Downloaded ${profile.id}.json`);
  });

  els.submitIssueBtn.addEventListener('click', () => {
    const profile = buildProfileFromForm();
    const url = buildGitHubIssueUrl(profile, DEFAULT_GITHUB_REPO);
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}

/* ==================== INIT ==================== */
async function init() {
  renderHeroMatrix();
  wireDropzone();
  wireShareModal();

  // Filter buttons
  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderComparisonTable();
    });
  });

  els.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderComparisonTable();
  });

  els.copyActiveLinkBtn.addEventListener('click', async () => {
    if (!state.activeProfile) return;
    const hash = await encodeProfileToHash(state.activeProfile);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Profile link copied to clipboard!');
    } catch {
      window.prompt('Copy profile link:', url);
    }
  });

  els.copyPinoneSnippetBtn.addEventListener('click', async () => {
    const text = els.pinoneSnippetCode.textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast('PinOne [Input] snippet copied to clipboard!');
    } catch {
      window.prompt('Copy PinOne [Input] snippet:', text);
    }
  });

  els.profileSelect.addEventListener('change', async (e) => {
    const val = e.target.value;
    if (val === '__shared__' && state.sharedProfile) {
      els.sharedBanner.classList.remove('hidden');
      renderProfile(state.sharedProfile);
      return;
    }
    const entry = state.directory.find((p) => p.id === val);
    if (!entry) return;
    try {
      const profile = await fetchProfileByEntry(entry);
      els.sharedBanner.classList.add('hidden');
      renderProfile(profile);
    } catch (err) {
      console.error(err);
      showToast('Could not load selected profile.');
    }
  });

  els.resetToDefaultBtn.addEventListener('click', async () => {
    history.replaceState(null, '', window.location.pathname);
    state.sharedProfile = null;
    els.sharedBanner.classList.add('hidden');
    const defEntry = state.directory.find((p) => p.id === state.defaultProfileId) || state.directory[0];
    if (defEntry) {
      const profile = await fetchProfileByEntry(defEntry);
      populateProfileSelect();
      renderProfile(profile);
    }
  });

  // Load directory + check for #p=... shared link
  await loadDirectory();
  const shared = await decodeProfileFromHash(window.location.hash);

  if (shared) {
    state.sharedProfile = shared;
    populateProfileSelect();
    els.sharedBannerName.textContent = shared.name || shared.author || 'Shared Config';
    els.sharedBanner.classList.remove('hidden');
    renderProfile(shared);
  } else {
    const defEntry = state.directory.find((p) => p.id === state.defaultProfileId) || state.directory[0];
    if (defEntry) {
      const profile = await fetchProfileByEntry(defEntry);
      state.activeProfile = profile;
      populateProfileSelect();
      renderProfile(profile);
    }
  }
}

init();
})(window.VPXTune = window.VPXTune || {});
