/**
 * Curated VPX 10.9 performance & visual settings schema.
 * Strictly excludes personal/machine settings (paths, [Input], [RecentDir],
 * [Editor], [Backglass], [ScoreView], [Controller], room offsets, audio devices).
 */

(function (ns) {
const VPX_CATEGORIES = [
  {
    id: 'rendering',
    title: 'Rendering & Frame Pacing',
    subtitle: 'Graphics backend, synchronization, and VR eye buffer format'
  },
  {
    id: 'antialiasing',
    title: 'Anti-Aliasing & Texture Clarity',
    subtitle: 'Sharpness, supersampling, filtering, and VRAM texture limits'
  },
  {
    id: 'lighting',
    title: 'Lighting, Reflections & Effects',
    subtitle: 'Playfield reflections, ambient occlusion, bloom, and motion blur'
  },
  {
    id: 'vrpreview',
    title: 'VR Preview & External Captures',
    subtitle: 'Desktop mirror window and external DMD/PUP capture overhead'
  }
];

const VPX_PERFORMANCE_SCHEMA = [
  // Rendering & Frame Pacing
  {
    category: 'rendering',
    section: 'Player',
    key: 'GfxBackend',
    label: 'Graphics Backend',
    defaultValue: 'Direct3D12',
    impact: 'high',
    description: 'Rendering API used by VPX 10.9 (BGFX build supports Direct3D12, Vulkan, OpenGL, Direct3D11).',
    valueMap: {
      Direct3D12: 'Direct3D 12',
      Direct3D11: 'Direct3D 11',
      Vulkan: 'Vulkan',
      OpenGL: 'OpenGL'
    }
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'SyncMode',
    label: 'Video Sync Mode',
    defaultValue: '3',
    impact: 'high',
    description: 'Frame synchronization method. Frame Pacing (3) targets real-time simulation with low latency.',
    valueMap: {
      '0': 'None',
      '1': 'Vertical Sync',
      '2': 'Adaptive Sync',
      '3': 'Frame Pacing'
    }
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'MaxFramerate',
    label: 'Max Framerate',
    defaultValue: '0',
    impact: 'high',
    description: 'Software frame cap inside VPX. 0 lets the VR runtime drive frame pacing.',
    format: (v) => (isZero(v) ? 'Uncapped (0)' : `${trimNum(v)} FPS`)
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'MaxPrerenderedFrames',
    label: 'Max Pre-Rendered Frames',
    defaultValue: '1',
    impact: 'medium',
    description: 'CPU frames queued ahead of the GPU. 1 minimizes flipper latency in VR.'
  },
  {
    category: 'rendering',
    section: 'PlayerVR',
    key: 'DisplayRefreshRate',
    label: 'VR Display Refresh Rate',
    defaultValue: '0',
    impact: 'medium',
    description: 'Requested HMD refresh rate override. 0 uses the headset / Virtual Desktop default.',
    format: (v) => (isZero(v) ? 'Headset Default (0)' : `${trimNum(v)} Hz`)
  },
  {
    category: 'rendering',
    section: 'PlayerVR',
    key: 'EyeFBFormat',
    label: 'VR Eye Buffer Format',
    defaultValue: '1',
    impact: 'high',
    description: 'Color precision for each VR eye buffer. RGBA16F has higher fidelity and memory bandwidth than RGB8.',
    valueMap: {
      '0': 'RGB8 (8-bit)',
      '1': 'RGBA16F (16-bit HDR)'
    }
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'HDRDisableToneMapper',
    label: 'Disable HDR Tone Mapper',
    defaultValue: '0',
    impact: 'low',
    description: 'Bypasses VPX HDR tone mapping pass.',
    valueMap: {
      '0': 'Off (Tone Mapper On)',
      '1': 'On (Disabled)'
    }
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'DisableDWM',
    label: 'Disable DWM',
    defaultValue: '0',
    impact: 'low',
    description: 'Legacy Windows Desktop Window Manager override.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'rendering',
    section: 'Player',
    key: 'UseNVidiaAPI',
    label: 'Use NVIDIA API',
    defaultValue: '0',
    impact: 'low',
    description: 'Enables legacy NVAPI hooks inside VPX.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },

  // Anti-Aliasing & Texture Clarity
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'MSAASamples',
    label: 'MSAA Samples',
    defaultValue: '0',
    impact: 'high',
    description: 'Multisample anti-aliasing. Very expensive in VR; often set to Off when chasing 120 FPS.',
    valueMap: {
      '0': 'Off',
      '2': '2x',
      '4': '4x',
      '8': '8x'
    }
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'AAFactor',
    label: 'Supersampling Factor',
    defaultValue: '1.0',
    impact: 'high',
    description: 'Internal render resolution multiplier. Even small increases heavily raise GPU load in VR.',
    format: (v) => `${trimNum(v)}×`
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'FXAA',
    label: 'Post-Process AA (FXAA / SMAA)',
    defaultValue: '0',
    impact: 'medium',
    description: 'Screen-space edge smoothing pass applied after rendering.',
    valueMap: {
      '0': 'Off',
      '1': 'Fast FXAA',
      '2': 'Standard FXAA',
      '3': 'Quality FXAA',
      '4': 'Fast NFAA',
      '5': 'Standard DLAA',
      '6': 'Quality SMAA'
    }
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'Sharpen',
    label: 'Sharpening Filter',
    defaultValue: '0',
    impact: 'low',
    description: 'Contrast Adaptive Sharpening (CAS) post-process filter.',
    valueMap: {
      '0': 'Off',
      '1': 'CAS',
      '2': 'Bilateral CAS'
    }
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'ForceAnisotropicFiltering',
    label: 'Force Anisotropic Filtering',
    defaultValue: '1',
    impact: 'low',
    description: 'Keeps tilted playfield textures sharp at low GPU cost.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'MaxTexDimension',
    label: 'Max Texture Dimension',
    defaultValue: '0',
    impact: 'high',
    description: 'Caps texture resolution to save VRAM on 8 GB GPUs (0 = unlimited).',
    format: (v) => (isZero(v) ? 'Unlimited (0)' : `${trimNum(v)} px`)
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'CompressTextures',
    label: 'Compress Textures',
    defaultValue: '0',
    impact: 'medium',
    description: 'Compresses textures in VRAM to reduce memory usage and stutter.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'antialiasing',
    section: 'Player',
    key: 'ScaleFXDMD',
    label: 'ScaleFX DMD Upscaling',
    defaultValue: '0',
    impact: 'low',
    description: 'Applies ScaleFX smoothing to dot-matrix displays.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },

  // Lighting, Reflections & Effects
  {
    category: 'lighting',
    section: 'Player',
    key: 'PFReflection',
    label: 'Playfield Reflections',
    defaultValue: '3',
    impact: 'high',
    description: 'Controls reflections rendered on the playfield. Static Only (2) saves significant VR frame time.',
    valueMap: {
      '0': 'None',
      '1': 'Balls Only',
      '2': 'Static Only',
      '3': 'Static & Balls',
      '4': 'Static & Unsynced Dynamic',
      '5': 'Dynamic'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'SSRefl',
    label: 'Screen-Space Reflections',
    defaultValue: '0',
    impact: 'high',
    description: 'Extra ray-marched reflections across surfaces. Heavy GPU cost in VR.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'DisableAO',
    label: 'Ambient Occlusion (Disable)',
    defaultValue: '0',
    impact: 'high',
    description: 'Setting to 1 completely disables AO shading for a large VR frame-time win.',
    valueMap: {
      '0': 'AO Enabled',
      '1': 'AO Disabled'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'DynamicAO',
    label: 'Dynamic Ambient Occlusion',
    defaultValue: '0',
    impact: 'high',
    description: 'Updates AO every frame for moving parts. Usually kept Off for 120 FPS VR.',
    valueMap: {
      '0': 'Static AO',
      '1': 'Dynamic AO'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'ForceBloomOff',
    label: 'Force Bloom Off',
    defaultValue: '0',
    impact: 'medium',
    description: 'Disables bloom glow post-processing to reduce GPU cost and haze.',
    valueMap: {
      '0': 'Allow Bloom',
      '1': 'Force Off'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'ForceMotionBlurOff',
    label: 'Force Motion Blur Off',
    defaultValue: '0',
    impact: 'medium',
    description: 'Disables motion blur for crisper ball tracking in VR.',
    valueMap: {
      '0': 'Allow',
      '1': 'Force Off'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'DisableLightingForBalls',
    label: 'Disable Lighting for Balls',
    defaultValue: '0',
    impact: 'low',
    description: 'Turns off extra dynamic lighting passes on pinballs.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'LegacyTableBallShadows',
    label: 'Legacy Ball Shadows',
    defaultValue: '0',
    impact: 'low',
    description: 'Uses older table-defined ball shadow logic.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'BallTrail',
    label: 'Ball Trail',
    defaultValue: '0',
    impact: 'low',
    description: 'Renders a motion trail behind fast-moving balls.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'lighting',
    section: 'Player',
    key: 'AlphaRampAccuracy',
    label: 'Alpha Ramp Accuracy',
    defaultValue: '10',
    impact: 'medium',
    description: 'Geometry detail for curved ramps & balls (0–10). Lower values reduce draw complexity.',
    format: (v) => `${trimNum(v)} / 10`
  },

  // VR Preview & External Captures
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'VRPreview',
    label: 'VR Desktop Preview',
    defaultValue: '1',
    impact: 'high',
    description: 'Mirrors one or both eyes to your desktop monitor. Disabling saves GPU/compositor overhead.',
    valueMap: {
      '0': 'Disabled',
      '1': 'Left Eye',
      '2': 'Right Eye',
      '3': 'Both Eyes'
    }
  },
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'ShrinkPreview',
    label: 'Shrink VR Preview Window',
    defaultValue: '0',
    impact: 'medium',
    description: 'Scales down the desktop mirror window resolution.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'PreviewWidth',
    label: 'Preview Width',
    defaultValue: '960',
    impact: 'low',
    description: 'Desktop preview window width in pixels.',
    format: (v) => `${trimNum(v)} px`
  },
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'PreviewHeight',
    label: 'Preview Height',
    defaultValue: '540',
    impact: 'low',
    description: 'Desktop preview window height in pixels.',
    format: (v) => `${trimNum(v)} px`
  },
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'ScaleRelative',
    label: 'VR Scale Relative',
    defaultValue: '1.0',
    impact: 'low',
    description: 'Table scale factor inside VR.',
    format: (v) => `${trimNum(v)}×`
  },
  {
    category: 'vrpreview',
    section: 'PlayerVR',
    key: 'NearPlane',
    label: 'VR Near Clip Plane',
    defaultValue: '5.0',
    impact: 'low',
    description: 'Closest rendered distance in VR camera units.',
    format: (v) => `${trimNum(v)}`
  },
  {
    category: 'vrpreview',
    section: 'Player',
    key: 'CaptureExternalDMD',
    label: 'Capture External DMD',
    defaultValue: '0',
    impact: 'medium',
    description: 'Captures external DMD windows (e.g. Freezy) for display inside VR.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  },
  {
    category: 'vrpreview',
    section: 'Player',
    key: 'CapturePUP',
    label: 'Capture PUP Pack',
    defaultValue: '0',
    impact: 'medium',
    description: 'Captures PinUp Player video overlays into the VR scene.',
    valueMap: {
      '0': 'Off',
      '1': 'On'
    }
  }
];

function isZero(val) {
  if (val === null || val === undefined || val === '') return false;
  const n = Number(val);
  return !Number.isNaN(n) && n === 0;
}

function trimNum(val) {
  if (val === null || val === undefined || val === '') return '';
  const n = Number(val);
  if (Number.isNaN(n)) return String(val).trim();
  return Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(4)));
}

/**
 * Normalizes INI values so "0" and "0.0", or "1.0" and "1.000", compare equal.
 */
function normalizeValue(val) {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  if (str === '') return '';
  if (/^-?\d+(\.\d+)?$/.test(str)) {
    const num = Number(str);
    if (!Number.isNaN(num)) {
      return String(num);
    }
  }
  return str.toLowerCase();
}

function formatSettingValue(def, rawValue, { isOmitted = false } = {}) {
  const effective = rawValue !== undefined && rawValue !== null && String(rawValue).trim() !== ''
    ? String(rawValue).trim()
    : def.defaultValue;

  let display;
  if (def.valueMap && Object.prototype.hasOwnProperty.call(def.valueMap, effective)) {
    display = `${def.valueMap[effective]} (${effective})`;
  } else if (def.valueMap && Object.prototype.hasOwnProperty.call(def.valueMap, normalizeValue(effective))) {
    const norm = normalizeValue(effective);
    display = `${def.valueMap[norm]} (${norm})`;
  } else if (typeof def.format === 'function') {
    display = def.format(effective);
  } else {
    display = effective;
  }

  return isOmitted ? `${display} · default` : display;
}

/**
 * Returns a lookup map keyed by `${section}:${key}` -> schema item.
 */
function getSchemaIndex() {
  const map = new Map();
  for (const item of VPX_PERFORMANCE_SCHEMA) {
    map.set(`${item.section}:${item.key}`, item);
  }
  return map;
}

ns.VPX_CATEGORIES = VPX_CATEGORIES;
ns.VPX_PERFORMANCE_SCHEMA = VPX_PERFORMANCE_SCHEMA;
ns.isZero = isZero;
ns.trimNum = trimNum;
ns.normalizeValue = normalizeValue;
ns.formatSettingValue = formatSettingValue;
ns.getSchemaIndex = getSchemaIndex;
})(window.VPXTune = window.VPXTune || {});
