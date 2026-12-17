import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1240, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.13);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 250);
  } catch {
    // Audio playback may be restricted before interaction
  }
}

export default function CameraScannerModal({
  open,
  title = 'Scan Barcode with Camera',
  subtitle = 'Point your webcam or smartphone rear camera at a Code-128 or retail barcode.',
  onDetected,
  onClose,
}) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const streamRef = useRef(null);
  const detectedLockRef = useRef(false);

  const [cameras, setCameras] = useState([]);
  const [requestedDeviceId, setRequestedDeviceId] = useState('');
  const [activeDeviceId, setActiveDeviceId] = useState('');
  const [retryNonce, setRetryNonce] = useState(0);
  const [status, setStatus] = useState('starting'); // 'starting' | 'scanning' | 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const stopCamera = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      // ignore stop errors
    }
    controlsRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setTorchOn(false);
    setTorchSupported(false);
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return undefined;
    }

    let cancelled = false;
    detectedLockRef.current = false;

    const startScanner = async () => {
      stopCamera();
      setStatus('starting');
      setErrorMessage('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const isLocal =
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1';
        setStatus('error');
        setErrorMessage(
          isLocal
            ? 'Camera access is not supported in this browser.'
            : 'Camera access on smartphones requires a secure HTTPS connection (or localhost on a computer).'
        );
        return;
      }

      try {
        const videoConstraints = requestedDeviceId
          ? {
              deviceId: { exact: requestedDeviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        // Check flashlight / torch support (useful on smartphones)
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities();
          setTorchSupported(Boolean(caps?.torch));
        }

        // Enumerate cameras after permission grant so labels are visible
        if (navigator.mediaDevices.enumerateDevices) {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
          if (!cancelled) {
            setCameras(videoInputs);
            const activeId = track?.getSettings?.().deviceId || requestedDeviceId || '';
            setActiveDeviceId(activeId);
          }
        }

        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.CODE_128,
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.UPC_A,
          BarcodeFormat.UPC_E,
          BarcodeFormat.CODE_39,
          BarcodeFormat.QR_CODE,
        ]);
        hints.set(DecodeHintType.TRY_HARDER, true);

        const reader = new BrowserMultiFormatReader(hints, {
          delayBetweenScanAttempts: 160,
          delayBetweenScanSuccess: 1200,
        });

        if (!videoRef.current || cancelled) return;

        setStatus('scanning');

        const controls = await reader.decodeFromStream(
          stream,
          videoRef.current,
          (result) => {
            if (!result || detectedLockRef.current || cancelled) return;
            const code = String(result.getText() || '').trim();
            if (!code) return;

            detectedLockRef.current = true;
            if (soundEnabledRef.current) playScanBeep();
            stopCamera();
            onDetected(code);
          }
        );

        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          setErrorMessage(
            'Camera permission was denied. Please allow camera access in your browser settings and try again.'
          );
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          setErrorMessage('No webcam or camera was detected on this device.');
        } else if (err?.name === 'NotReadableError') {
          setErrorMessage(
            'Your camera is currently in use by another application. Close the other app and try again.'
          );
        } else {
          setErrorMessage(
            err?.message || 'Unable to start the camera scanner. Please check camera permissions.'
          );
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [open, requestedDeviceId, retryNonce]);

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()?.[0];
    if (!track || !torchSupported) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      // Ignore if device refuses torch change
    }
  };

  const handleFlipCamera = () => {
    if (cameras.length < 2) return;
    const currentIdx = cameras.findIndex((c) => c.deviceId === activeDeviceId);
    const nextIdx = (currentIdx + 1) % cameras.length;
    setRequestedDeviceId(cameras[nextIdx].deviceId);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-scanner-title"
      className="fixed inset-0 z-50 modal-backdrop flex items-end sm:items-center justify-center sm:p-gutter-lg"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-surface-card border border-outline-variant rounded-t-xl sm:rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[94dvh] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-gutter-lg sm:px-gutter-xl py-gutter-md sm:py-gutter-lg border-b border-outline-variant flex items-center justify-between gap-gutter-md">
          <div className="min-w-0">
            <h2
              id="camera-scanner-title"
              className="font-headline text-title-lg text-on-surface truncate"
            >
              {title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera scanner"
            className="w-9 h-9 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle shrink-0"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Camera Viewfinder */}
        <div className="relative bg-[#0B1522] aspect-[4/3] sm:aspect-video w-full overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`w-full h-full object-cover ${status === 'error' ? 'hidden' : ''}`}
          />

          {/* Targeting Reticle Overlay */}
          {status === 'scanning' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
              <div className="relative w-full max-w-[300px] h-[130px] rounded-md border border-white/30 shadow-[0_0_0_9999px_rgba(11,21,34,0.42)]">
                {/* Crisp architectural corner brackets */}
                <span className="absolute -top-0.5 -left-0.5 w-5 h-5 border-t-2 border-l-2 border-white rounded-tl-sm" />
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 border-t-2 border-r-2 border-white rounded-tr-sm" />
                <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 border-b-2 border-l-2 border-white rounded-bl-sm" />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 border-b-2 border-r-2 border-white rounded-br-sm" />
                {/* Subtle horizontal scan guide */}
                <span className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-px bg-emerald-400/80 scan-laser-pulse" />
              </div>
              <span className="mt-4 px-3 py-1 rounded-full bg-black/55 text-white font-label text-label-md backdrop-blur-sm">
                Align barcode horizontally inside the frame
              </span>
            </div>
          )}

          {/* Starting Loader */}
          {status === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-gutter-sm bg-[#0B1522]/85 text-white p-6 text-center">
              <span className="material-symbols-outlined text-[32px] animate-pulse" aria-hidden="true">
                videocam
              </span>
              <p className="font-label text-label-md">Starting camera...</p>
            </div>
          )}

          {/* Error State */}
          {status === 'error' && (
            <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-md max-w-md">
              <div className="w-12 h-12 rounded-full bg-expired-bg/95 text-on-expired-bg flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  videocam_off
                </span>
              </div>
              <p className="font-body text-body-sm text-white/90 leading-relaxed">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={() => setRetryNonce((n) => n + 1)}
                className="px-gutter-md py-gutter-xs rounded bg-white text-primary font-label text-label-md hover:bg-surface-subtle"
              >
                Retry Camera
              </button>
            </div>
          )}
        </div>

        {/* Camera Controls Footer */}
        <div className="px-gutter-lg sm:px-gutter-xl py-gutter-md border-t border-outline-variant bg-surface-hover flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm flex-1 min-w-0">
            {cameras.length > 1 && (
              <>
                <select
                  aria-label="Select camera"
                  value={activeDeviceId}
                  onChange={(e) => setRequestedDeviceId(e.target.value)}
                  className="max-w-[200px] sm:max-w-[240px] truncate bg-surface-card text-on-surface border border-outline-variant rounded px-gutter-sm py-gutter-xs font-body text-body-sm focus:outline-none focus:border-primary"
                >
                  {cameras.map((cam, idx) => (
                    <option key={cam.deviceId} value={cam.deviceId}>
                      {cam.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  title="Switch camera"
                  className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    cameraswitch
                  </span>
                  <span className="hidden sm:inline">Flip</span>
                </button>
              </>
            )}

            {torchSupported && (
              <button
                type="button"
                onClick={handleToggleTorch}
                className={`inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border font-label text-label-md ${
                  torchOn
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-card text-on-surface border-outline-variant hover:bg-surface-subtle'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {torchOn ? 'flashlight_on' : 'flashlight_off'}
                </span>
                <span>Light</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Mute scan beep' : 'Enable scan beep'}
              className="inline-flex items-center gap-1 px-gutter-sm py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {soundEnabled ? 'volume_up' : 'volume_off'}
              </span>
              <span className="hidden sm:inline">{soundEnabled ? 'Beep On' : 'Muted'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-xs rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-subtle font-label text-label-md shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
