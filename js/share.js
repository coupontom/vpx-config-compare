/**
 * Share-link compression (#p=...) and GitHub Issue submission helper.
 * Enables zero-backend sharing via Discord, Reddit, VPForums, or GitHub Pages.
 */

(function (ns) {
const DEFAULT_GITHUB_REPO = 'YOUR_USERNAME/vpx-config-compare';

function bytesToBase64Url(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url) {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function encodeProfileToHash(profile) {
  const json = JSON.stringify(profile);
  const encoder = new TextEncoder();
  const rawBytes = encoder.encode(json);

  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return `#p=z.${bytesToBase64Url(compressed)}`;
    } catch {
      // Fallback to uncompressed base64url below
    }
  }

  return `#p=u.${bytesToBase64Url(rawBytes)}`;
}

async function decodeProfileFromHash(hash) {
  if (!hash || !hash.includes('p=')) return null;
  const cleaned = hash.replace(/^#/, '');
  const params = new URLSearchParams(cleaned);
  const payload = params.get('p');
  if (!payload) return null;

  try {
    let jsonText;
    if (payload.startsWith('z.') && typeof DecompressionStream !== 'undefined') {
      const bytes = base64UrlToBytes(payload.slice(2));
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      jsonText = await new Response(ds.readable).text();
    } else if (payload.startsWith('u.')) {
      const bytes = base64UrlToBytes(payload.slice(2));
      jsonText = new TextDecoder().decode(bytes);
    } else {
      // Legacy bare base64url fallback
      const bytes = base64UrlToBytes(payload);
      jsonText = new TextDecoder().decode(bytes);
    }

    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !parsed.vpx) {
      return null;
    }
    return parsed;
  } catch (err) {
    console.warn('Failed to decode shared profile hash:', err);
    return null;
  }
}

function buildGitHubIssueUrl(profile, repoSlug = DEFAULT_GITHUB_REPO) {
  const gpu = profile.hardware?.gpu || 'GPU';
  const fps = profile.targetFps ? `${profile.targetFps} FPS` : 'VR';
  const author = profile.author || 'Community';
  const title = `[Profile] ${author} — ${gpu} · ${fps} ${profile.mode || 'VR'}`;
  const jsonBlock = JSON.stringify(profile, null, 2);

  const body = [
    `### Community VPX 10.9 Profile Submission`,
    '',
    `- **Author:** ${author}`,
    `- **Hardware:** ${profile.hardware?.cpu || 'N/A'} / ${gpu} / ${profile.hardware?.headset || 'N/A'}`,
    `- **Target FPS:** ${profile.targetFps || 'N/A'}`,
    `- **VPX Version:** ${profile.vpxVersion || '10.9'}`,
    '',
    '```json',
    jsonBlock,
    '```'
  ].join('\n');

  const params = new URLSearchParams({
    title,
    labels: 'profile-submission',
    body
  });

  return `https://github.com/${repoSlug}/issues/new?${params.toString()}`;
}

ns.DEFAULT_GITHUB_REPO = DEFAULT_GITHUB_REPO;
ns.encodeProfileToHash = encodeProfileToHash;
ns.decodeProfileFromHash = decodeProfileFromHash;
ns.buildGitHubIssueUrl = buildGitHubIssueUrl;
})(window.VPXTune = window.VPXTune || {});
