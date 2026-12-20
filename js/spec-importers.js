(function (ns) {
  /**
   * Detects the user's GPU name in the browser via WebGL.
   * Cleans ANGLE wrapper strings down to a concise GPU model name.
   */
  function detectWebGLGpu() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return '';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (!ext) return '';
      const raw = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').trim();
      if (!raw) return '';

      // ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 (0x00002D05) Direct3D11 vs_5_0 ps_5_0, D3D11)
      const angleMatch = raw.match(/ANGLE\s*\([^,]+,\s*([^,(]+?)(?:\s*\(0x[0-9a-f]+\))?(?:\s+Direct3D|\s+OpenGL|\s+Vulkan|\s+Metal|,|\))/i);
      if (angleMatch && angleMatch[1]) {
        return angleMatch[1].trim();
      }
      return raw.replace(/\s*\(0x[0-9a-f]+\)/gi, '').trim();
    } catch {
      return '';
    }
  }

  /**
   * Parses Virtual Desktop's StreamerSettings.json and extracts ONLY
   * safe, non-personal fields (DeviceName, CodecName, OpenXRRuntime).
   */
  function parseVirtualDesktopSettings(jsonText) {
    let data;
    try {
      data = JSON.parse(jsonText);
    } catch {
      return null;
    }
    if (!data || typeof data !== 'object') return null;

    const hasVdKeys =
      Object.prototype.hasOwnProperty.call(data, 'DeviceName') ||
      Object.prototype.hasOwnProperty.call(data, 'CodecName') ||
      Object.prototype.hasOwnProperty.call(data, 'OpenXRRuntime');
    if (!hasVdKeys) return null;

    const runtimeMap = {
      0: 'Automatic',
      1: 'SteamVR',
      2: 'VDXR'
    };

    const result = {
      hardware: {},
      virtualDesktop: {}
    };

    if (typeof data.DeviceName === 'string' && data.DeviceName.trim()) {
      result.hardware.headset = data.DeviceName.trim();
    }
    if (typeof data.CodecName === 'string' && data.CodecName.trim()) {
      result.virtualDesktop.codec = data.CodecName.trim();
    }
    if (data.OpenXRRuntime !== undefined && data.OpenXRRuntime !== null) {
      const mapped = runtimeMap[data.OpenXRRuntime];
      result.virtualDesktop.openXrRuntime = mapped || String(data.OpenXRRuntime);
    }

    return result;
  }

  /**
   * Parses an NVIDIA Profile Inspector (.nip) XML export for common VPX overrides.
   */
  function parseNvidiaNipXml(xmlText) {
    let doc;
    try {
      doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    } catch {
      return null;
    }
    if (!doc || doc.querySelector('parsererror')) return null;

    const settings = doc.querySelectorAll('ProfileSetting');
    if (!settings || settings.length === 0) return null;

    const geforce = {};
    const profileName = doc.querySelector('ProfileName');
    if (profileName && profileName.textContent.trim()) {
      geforce.profileApp = profileName.textContent.trim();
    }

    const powerMap = {
      0: 'Adaptive',
      1: 'Prefer maximum performance',
      5: 'Normal'
    };
    const vsyncMap = {
      138504007: 'Off',
      1199655232: 'On',
      1620202130: 'Use the 3D application setting',
      411601032: 'Fast'
    };
    const lodMap = {
      0: 'Allow',
      1: 'Clamp'
    };

    settings.forEach((node) => {
      const idText = (node.querySelector('SettingID')?.textContent || '').trim();
      const valText = (node.querySelector('SettingValue')?.textContent || '').trim();
      const idNum = Number(idText);
      const valNum = Number(valText);
      if (Number.isNaN(idNum)) return;

      switch (idNum) {
        case 0x1057EB71:
          geforce.powerManagement = powerMap[valNum] || valText;
          break;
        case 0x00A879CF:
          geforce.verticalSync = vsyncMap[valNum] || valText;
          break;
        case 0x007BA09E:
          geforce.lowLatencyMode = valNum === 0 ? 'Off' : `On (Max Pre-Rendered Frames: ${valNum})`;
          break;
        case 0x101E61A9:
          geforce.anisotropicFiltering = valNum === 0 ? 'Application-controlled' : `${valNum}x`;
          break;
        case 0x0019BB68:
          geforce.negativeLodBias = lodMap[valNum] || valText;
          break;
        case 0x10835002:
          geforce.maxFrameRate = valNum === 0 ? 'Off' : `${valNum} FPS`;
          break;
        default:
          break;
      }
    });

    if (Object.keys(geforce).length === 0) return null;
    return { geforce };
  }

  /**
   * Parses JSON produced by the optional PowerShell collector script.
   */
  function parseCollectorJson(jsonText) {
    let data;
    try {
      data = JSON.parse(jsonText);
    } catch {
      return null;
    }
    if (!data || typeof data !== 'object') return null;

    const hasSection =
      (data.hardware && typeof data.hardware === 'object') ||
      (data.virtualDesktop && typeof data.virtualDesktop === 'object') ||
      (data.geforce && typeof data.geforce === 'object');

    if (!hasSection) return null;

    return {
      hardware: data.hardware && typeof data.hardware === 'object' ? data.hardware : {},
      virtualDesktop: data.virtualDesktop && typeof data.virtualDesktop === 'object' ? data.virtualDesktop : {},
      geforce: data.geforce && typeof data.geforce === 'object' ? data.geforce : {}
    };
  }

  /**
   * Optional Windows PowerShell 5.1 script users can run locally to copy
   * sanitized PC, Virtual Desktop Streamer, and GeForce settings as JSON.
   */
  const POWERSHELL_COLLECTOR_SCRIPT = `$out = @{ hardware = @{}; virtualDesktop = @{}; geforce = @{} }
try { $out.hardware.cpu = (Get-ItemProperty 'HKLM:\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0').ProcessorNameString.Trim() } catch {}
try {
  Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class VPXMem { [StructLayout(LayoutKind.Sequential)] public class MS { public uint l = (uint)Marshal.SizeOf(typeof(MS)); public uint ml; public ulong tp; public ulong ap; public ulong tpf; public ulong apf; public ulong tv; public ulong av; public ulong ae; } [DllImport("kernel32.dll")] public static extern bool GlobalMemoryStatusEx([In,Out] MS b); }' -ErrorAction SilentlyContinue
  $m = New-Object VPXMem+MS; [VPXMem]::GlobalMemoryStatusEx($m) | Out-Null
  $out.hardware.ram = "$([math]::Round($m.tp / 1GB)) GB"
} catch {}
try {
  $nv = (& nvidia-smi --query-gpu=name,driver_version,memory.total --format=csv,noheader 2>$null | Select-Object -First 1)
  if ($nv) {
    $p = $nv -split ',' | ForEach-Object { $_.Trim() }
    $vram = if ($p[2] -match '(\\d+)') { " ($([math]::Round([int]$Matches[1] / 1024)) GB)" } else { '' }
    $out.hardware.gpu = "$($p[0])$vram"
    $out.geforce.driverVersion = $p[1]
  }
} catch {}
try {
  $vdReg = Get-ItemProperty 'HKLM:\\SOFTWARE\\Virtual Desktop, Inc.\\Virtual Desktop Streamer' -ErrorAction SilentlyContinue
  if ($vdReg.Version) { $out.virtualDesktop.streamerVersion = $vdReg.Version }
  $vdJson = Get-Content 'C:\\ProgramData\\Virtual Desktop\\StreamerSettings.json' -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json
  if ($vdJson.DeviceName) { $out.hardware.headset = $vdJson.DeviceName }
  if ($vdJson.CodecName) { $out.virtualDesktop.codec = $vdJson.CodecName }
  if ($null -ne $vdJson.OpenXRRuntime) {
    $rt = @{ 0 = 'Automatic'; 1 = 'SteamVR'; 2 = 'VDXR' }
    $out.virtualDesktop.openXrRuntime = if ($rt.ContainsKey([int]$vdJson.OpenXRRuntime)) { $rt[[int]$vdJson.OpenXRRuntime] } else { "$($vdJson.OpenXRRuntime)" }
  }
} catch {}
$json = $out | ConvertTo-Json -Depth 4
Set-Clipboard -Value $json
Write-Host "Copied sanitized VPX specs to clipboard:" -ForegroundColor Cyan
Write-Host $json`;

  ns.detectWebGLGpu = detectWebGLGpu;
  ns.parseVirtualDesktopSettings = parseVirtualDesktopSettings;
  ns.parseNvidiaNipXml = parseNvidiaNipXml;
  ns.parseCollectorJson = parseCollectorJson;
  ns.POWERSHELL_COLLECTOR_SCRIPT = POWERSHELL_COLLECTOR_SCRIPT;
})(window.VPXTune = window.VPXTune || {});
