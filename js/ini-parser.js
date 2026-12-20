(function (ns) {
const { VPX_PERFORMANCE_SCHEMA } = ns;

/**
 * Parses a VPX 10.9 INI file completely client-side and extracts ONLY
 * whitelisted performance & visual settings from [Player] and [PlayerVR].
 * Personal paths, recent tables, and controller mappings are discarded.
 */
function parseVpxIni(text, filename = 'VPinballX.ini') {
  const sections = Object.create(null);
  let currentSection = '';
  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith(';') || line.startsWith('#')) {
      continue;
    }

    const sectionMatch = line.match(/^\[([^\]]+)\]$/);
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim();
      if (!sections[currentSection]) {
        sections[currentSection] = Object.create(null);
      }
      continue;
    }

    if (!currentSection) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;

    const key = line.slice(0, eqIdx).trim();
    const value = line.slice(eqIdx + 1).trim();
    sections[currentSection][key] = value;
  }

  const vpx = {
    Player: {},
    PlayerVR: {}
  };

  let presentCount = 0;
  for (const item of VPX_PERFORMANCE_SCHEMA) {
    const sec = sections[item.section];
    if (sec && Object.prototype.hasOwnProperty.call(sec, item.key) && sec[item.key] !== '') {
      vpx[item.section][item.key] = sec[item.key];
      presentCount += 1;
    }
  }

  const totalKeys = VPX_PERFORMANCE_SCHEMA.length;
  const isSparse = presentCount < Math.floor(totalKeys * 0.8);
  const vpxBuild = sections.Version && sections.Version.VPinball ? sections.Version.VPinball : null;
  const pinone = extractPinoneSummary(sections);

  return {
    filename,
    vpx,
    pinone,
    presentCount,
    totalKeys,
    isSparse,
    fileTypeLabel: isSparse ? 'Sparse Override .ini' : 'Full .play.ini / VPinballX.ini',
    vpxBuild
  };
}

function formatAxisMapping(raw) {
  if (!raw) return '';
  const parts = String(raw).split(';').map((p) => p.trim());
  // Format: <DeviceId>;<AxisId>;<Mode>;<Deadzone>;<Max>;<Gain>
  if (parts.length >= 6) {
    const [, axisId, mode, deadzone, maxVal, gain] = parts;
    return `Axis ${axisId} · Mode ${mode} · Deadzone ${trimNumStr(deadzone)} · Max ${trimNumStr(maxVal)} · Gain ${trimNumStr(gain)}`;
  }
  return String(raw).replace(/SDLJoy_[A-Za-z0-9_]+/g, '<DEVICE_ID>');
}

function trimNumStr(v) {
  const n = Number(v);
  if (Number.isNaN(n)) return v;
  return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(4)));
}

function extractPinoneSummary(sections) {
  const input = sections.Input || {};
  const player = sections.Player || {};

  const plungerRaw = input['Mapping.Plunger0.Position'];
  const nudgeType = input['Mapping.Nudge0.Type'];
  const nudgeStrength = input['Mapping.Nudge0.Strength'];
  const accXRaw = input['Mapping.Nudge0.AccX'];
  const accYRaw = input['Mapping.Nudge0.AccY'];
  const plungerSensorCount = input.PlungerSensorCount;
  const nudgeSensorCount = input.NudgeSensorCount;

  const hasAnyInput = Boolean(
    plungerRaw || nudgeType || nudgeStrength || accXRaw || accYRaw || plungerSensorCount || nudgeSensorCount
  );

  const hasLegacy =
    player.PlungerAxis !== undefined ||
    player.EnableNudgeFilter !== undefined ||
    player.EnableLegacyNudge !== undefined ||
    player.TiltSensValue !== undefined;

  if (!hasAnyInput && !hasLegacy) {
    return null;
  }

  const legacyPlungerParts = [];
  if (player.PlungerAxis !== undefined) legacyPlungerParts.push(`Axis ${player.PlungerAxis}`);
  if (player.ReversePlungerAxis !== undefined) {
    legacyPlungerParts.push(`Reverse: ${player.ReversePlungerAxis === '1' ? 'On' : 'Off'}`);
  }
  if (player.DeadZone !== undefined) legacyPlungerParts.push(`DeadZone: ${player.DeadZone}`);
  if (player.PlungerRetract !== undefined) {
    legacyPlungerParts.push(`Retract: ${player.PlungerRetract === '1' ? 'On' : 'Off'}`);
  }

  return {
    plunger: {
      sensorCount: plungerSensorCount || '',
      mapping: plungerRaw ? formatAxisMapping(plungerRaw) : '',
      legacyAxis: legacyPlungerParts.join(' · ')
    },
    nudge: {
      sensorCount: nudgeSensorCount || '',
      type: nudgeType ? (nudgeType === '1' ? '1 (Accelerometer)' : nudgeType) : '',
      strength: nudgeStrength || '',
      accX: accXRaw ? formatAxisMapping(accXRaw) : '',
      accY: accYRaw ? formatAxisMapping(accYRaw) : '',
      nudgeFilter:
        player.EnableNudgeFilter !== undefined
          ? player.EnableNudgeFilter === '1'
            ? 'On (EnableNudgeFilter = 1)'
            : 'Off (EnableNudgeFilter = 0)'
          : '',
      legacyNudge:
        player.EnableLegacyNudge !== undefined
          ? player.EnableLegacyNudge === '1'
            ? 'On (EnableLegacyNudge = 1)'
            : 'Off (EnableLegacyNudge = 0)'
          : '',
      tiltSensitivity:
        player.TiltSensValue !== undefined
          ? `${player.TiltSensValue}${player.NudgeStrength !== undefined ? ` (Visual NudgeStrength: ${player.NudgeStrength})` : ''}`
          : ''
    },
    rawSanitized: {
      plunger: plungerRaw ? plungerRaw.replace(/SDLJoy_[A-Za-z0-9_]+/g, '<YOUR_PINONE_SDLJOY_ID>') : '',
      accX: accXRaw ? accXRaw.replace(/SDLJoy_[A-Za-z0-9_]+/g, '<YOUR_PINONE_SDLJOY_ID>') : '',
      accY: accYRaw ? accYRaw.replace(/SDLJoy_[A-Za-z0-9_]+/g, '<YOUR_PINONE_SDLJOY_ID>') : ''
    }
  };
}

/**
 * Safely merges ONLY whitelisted [Player] and [PlayerVR] performance settings
 * from a reference profile into the user's original INI text, keeping all
 * personal paths, comments, [Input] bindings, and VR room offsets intact.
 */
function mergePerformanceIntoIni(originalIniText, referenceVpx) {
  const newline = originalIniText.includes('\r\n') ? '\r\n' : '\n';
  const lines = originalIniText.split(/\r?\n/);

  // Build desired keys per section
  const desired = {
    Player: {},
    PlayerVR: {}
  };
  for (const item of VPX_PERFORMANCE_SCHEMA) {
    const secData = referenceVpx && referenceVpx[item.section];
    if (secData && secData[item.key] !== undefined && secData[item.key] !== '') {
      desired[item.section][item.key] = String(secData[item.key]);
    }
  }

  const applied = {
    Player: new Set(),
    PlayerVR: new Set()
  };
  const sectionFound = {
    Player: false,
    PlayerVR: false
  };

  const out = [];
  let currentSection = '';

  const flushRemaining = (secName) => {
    if (secName !== 'Player' && secName !== 'PlayerVR') return;
    const keys = Object.keys(desired[secName]);
    for (const k of keys) {
      if (!applied[secName].has(k)) {
        out.push(`${k} = ${desired[secName][k]}`);
        applied[secName].add(k);
      }
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    const secMatch = trimmed.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      // Before leaving the previous section, append any missing desired keys
      flushRemaining(currentSection);
      currentSection = secMatch[1].trim();
      if (currentSection === 'Player' || currentSection === 'PlayerVR') {
        sectionFound[currentSection] = true;
      }
      out.push(line);
      continue;
    }

    if (
      (currentSection === 'Player' || currentSection === 'PlayerVR') &&
      trimmed &&
      !trimmed.startsWith(';') &&
      !trimmed.startsWith('#')
    ) {
      const eqIdx = line.indexOf('=');
      if (eqIdx !== -1) {
        const key = line.slice(0, eqIdx).trim();
        if (Object.prototype.hasOwnProperty.call(desired[currentSection], key)) {
          out.push(`${key} = ${desired[currentSection][key]}`);
          applied[currentSection].add(key);
          continue;
        }
      }
    }

    out.push(line);
  }

  // Flush final section
  flushRemaining(currentSection);

  // Append sections that didn't exist at all in the user's file
  for (const secName of ['Player', 'PlayerVR']) {
    if (!sectionFound[secName]) {
      const keys = Object.keys(desired[secName]);
      if (keys.length > 0) {
        if (out.length > 0 && out[out.length - 1].trim() !== '') {
          out.push('');
        }
        out.push(`[${secName}]`);
        for (const k of keys) {
          out.push(`${k} = ${desired[secName][k]}`);
        }
      }
    }
  }

  return out.join(newline);
}

ns.parseVpxIni = parseVpxIni;
ns.mergePerformanceIntoIni = mergePerformanceIntoIni;
})(window.VPXTune = window.VPXTune || {});
