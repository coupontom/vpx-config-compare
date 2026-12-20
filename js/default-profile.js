(function (ns) {
  ns.DEFAULT_PROFILE = {
    "id": "wicheese-rtx5060-120fps-vr",
    "name": "wicheese — RTX 5060 · 120 FPS VR",
    "author": "wicheese",
    "updated": "2026-12-19",
    "mode": "VR",
    "vpxVersion": "10.9 (rev 10907328)",
    "targetFps": 120,
    "notes": "Tuned for 120 FPS VR play on Meta Quest 3 (connected via USB cable) through Virtual Desktop (VDXR + H.264+) with Direct3D 12 and aggressive post-processing/AO reductions.",
    "hardware": {
      "cpu": "Intel Core Ultra 5 225F",
      "gpu": "NVIDIA GeForce RTX 5060 (8 GB)",
      "ram": "32 GB",
      "headset": "Meta Quest 3 (USB cable)"
    },
    "virtualDesktop": {
      "connection": "USB Cable (wired)",
      "streamerVersion": "1.34.25",
      "openXrRuntime": "VDXR",
      "codec": "H.264+",
      "vrFrameRate": "120 Hz (target)",
      "vrGraphicsQuality": "Set on Quest 3 (TBD)",
      "vrBitrate": "Set on Quest 3 (TBD)",
      "ssw": "Set on Quest 3 (TBD)",
      "videoBuffering": "Set on Quest 3 (TBD)"
    },
    "geforce": {
      "driverVersion": "610.88",
      "profileApp": "VPinballX_BGFX64.exe",
      "powerManagement": "Prefer maximum performance",
      "verticalSync": "Off (App override; Global: On)",
      "lowLatencyMode": "On (Max Pre-Rendered Frames: 1)",
      "anisotropicFiltering": "16x (User-defined)",
      "negativeLodBias": "Clamp",
      "anisotropicFilterOpt": "Off",
      "anisotropicSampleOpt": "Off",
      "maxFrameRate": "Off"
    },
    "pinone": {
      "controller": "PinOne V2 (SDL Joystick)",
      "notes": "VPX 10.9 uses the new [Input] mapping format for analog plunger and accelerometer nudge. Your SDLJoy_<id> prefix may differ—bind the device in VPX first, then match the axis numbers, mode, deadzone, and 2G max (19.6133).",
      "plunger": {
        "sensorCount": "1",
        "axis": "Axis #2 (Element 514)",
        "mode": "P (Position)",
        "deadzone": "0.0",
        "rangeMax": "1.0",
        "gain": "1.0",
        "legacyAxis": "3 (Reverse: Off, DeadZone: 0, Retract: Off)"
      },
      "nudge": {
        "sensorCount": "1",
        "type": "1 (Accelerometer)",
        "strength": "1.0",
        "accX": "Axis #0 (512) · Mode A · Deadzone 0.0 · Max 19.6133 · Gain 1.0",
        "accY": "Axis #1 (513) · Mode A · Deadzone 0.0 · Max 19.6133 · Gain 1.0",
        "nudgeFilter": "Off (EnableNudgeFilter = 0)",
        "legacyNudge": "Off (EnableLegacyNudge = 0)",
        "tiltSensitivity": "400 (Visual NudgeStrength: 0.02)"
      },
      "iniSnippet": [
        "[Input]",
        "NudgeSensorCount = 1",
        "PlungerSensorCount = 1",
        "Mapping.Plunger0.Position = <YOUR_PINONE_SDLJOY_ID>;514;P;0.000000;1.000000;1.000000",
        "Mapping.Nudge0.Type = 1",
        "Mapping.Nudge0.Strength = 1.0",
        "Mapping.Nudge0.AccX = <YOUR_PINONE_SDLJOY_ID>;512;A;0.000000;19.613300;1.000000",
        "Mapping.Nudge0.AccY = <YOUR_PINONE_SDLJOY_ID>;513;A;0.000000;19.613300;1.000000"
      ]
    },
    "vpx": {
      "Player": {
        "GfxBackend": "Direct3D12",
        "SyncMode": "3",
        "MaxFramerate": "0.0",
        "MaxPrerenderedFrames": "1",
        "MSAASamples": "0",
        "AAFactor": "1.0",
        "FXAA": "0",
        "Sharpen": "0",
        "ForceAnisotropicFiltering": "1",
        "MaxTexDimension": "4096",
        "CompressTextures": "1",
        "ScaleFXDMD": "0",
        "PFReflection": "2",
        "SSRefl": "0",
        "DisableAO": "1",
        "DynamicAO": "0",
        "ForceBloomOff": "1",
        "ForceMotionBlurOff": "1",
        "DisableLightingForBalls": "1",
        "LegacyTableBallShadows": "0",
        "BallTrail": "0",
        "AlphaRampAccuracy": "8",
        "HDRDisableToneMapper": "1",
        "DisableDWM": "0",
        "UseNVidiaAPI": "0",
        "CaptureExternalDMD": "1",
        "CapturePUP": "1"
      },
      "PlayerVR": {
        "DisplayRefreshRate": "0",
        "EyeFBFormat": "1",
        "VRPreview": "1",
        "ShrinkPreview": "1",
        "PreviewWidth": "960",
        "PreviewHeight": "540",
        "ScaleRelative": "1.000",
        "NearPlane": "5.0"
      }
    }
  };
})(window.VPXTune = window.VPXTune || {});
