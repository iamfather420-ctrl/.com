# DAISY_PRESENCE_AWARENESS

First-party presence, speech-intent, and conversation control for the uarefake.com Daisy hologram.

This work stacks on PR #23 (`cursor/daisy-voice-catalog-sync-3c51`), which already owns canonical voice playback and Web Audio lip sync. Presence reuses that analyser path. It does not add a second voice or lip-sync system.

## Owner constraints

- First-party only. No MediaPipe, TensorFlow.js, face-api, or vendored vision models.
- Allowed platform APIs: `getUserMedia`, Web Audio, Web Speech API (owner-approved for recognition), and Shape Detection `FaceDetector` where the browser offers it.
- Never identify people by face.
- Never send raw frames to a server.
- Never persist frames, landmarks, or biometric templates.
- Presence never grants authorization.
- The existing Daisy avatar look is unchanged.

## Modules

| Module | Role |
|---|---|
| `conversationStateMachine.ts` | Central states: `DISABLED`, `PERMISSION_REQUIRED`, `IDLE`, `PRESENCE_DETECTED`, `ATTENTION_DETECTED`, `SPEECH_INTENT_DETECTED`, `LISTENING`, `PROCESSING`, `RESPONDING`, `TURN_HANDOFF`, `WAITING_FOR_USER`, `TEMPORARILY_UNAVAILABLE`, `ERROR` |
| `vad.ts` + `fft.ts` | First-party energy/spectral VAD, onset/endpoint, think-pause, playback gating, barge-in |
| `visionProvider.ts` | Pluggable `VisionProvider` interface |
| `faceDetectorVisionProvider.ts` | Face boxes, anonymous tracks, coarse head orientation from box geometry |
| `heuristicVisionProvider.ts` | Low-confidence motion/skin-region fallback |
| `speechIntentFusion.ts` | Combines VAD with visual evidence when available. Looking alone never starts a conversation |
| `hologramBehavior.ts` | Smooth look targets and listening/thinking/speaking expressions |
| `privacyController.ts` | Independent camera/mic toggles, page-hide stop, no frame transmission |
| `daisySessionAdapter.ts` | Codes against Full-Build `WSS /api/daisy/session` and public `POST /api/daisy/chat` |
| `presenceRuntime.ts` | Deterministic tick loop for live and simulated sensors |

## Gaze and mouth limitations

Precise gaze and mouth landmarks need a future first-party landmark model.

Current providers report `gazeTowardDaisy`, `mouthOpen`, and `mouthMoving` as `unsupported` with confidence `0`. They are never faked.

Attention uses coarse head orientation from face-box or skin-region geometry, labelled low-confidence. That is not laboratory gaze.

The heuristic provider is labelled: `Low-confidence first-party motion/skin-region heuristics. Not a face-landmark model.`

## Intelligence

Turns go to the authoritative Daisy backend in Full-Build.

- Preferred: `WSS /api/daisy/session` per `docs/contracts/DAISY_SESSION_PROTOCOL.md` on Full-Build branch `cursor/fb3-daisy-session-ws-1557`
- Fallback on the same backend: public `POST /api/daisy/chat` from FB-1
- If neither is live: the UI shows **Daisy is unavailable**. No regex answer is presented as Daisy.
- The local regex helper remains only as a clearly labelled **offline page guide (not Daisy)**
- No external LLM is called

Configure the backend origin with `VITE_DAISY_BACKEND_ORIGIN`. Default: `https://solvex-kinetic-120-clone.onrender.com`.

Canonical reply audio uses the shared `voiceAdapter.resolveUtterance` path. After PR #26 that adapter speaks through Full-Build `POST /api/daisy/voice/speak` and accepts only F4 WAV. Session `audio_chunk` frames are played only when they are canonical F4 WAV with `fallbackVoice: null`. If voice is unavailable, the reply stays text with **Voice unavailable**. Browser speech synthesis is not used.

## Privacy

- Independent camera and microphone toggles
- Auto-conversation toggle
- Push-to-talk
- Visible camera/mic active indicators
- Immediate stop
- Text input always works
- Sensors stop on revoke, toggle-off, and page hide
- Echo cancellation, noise suppression, and auto gain are requested on the microphone

## Tests

Simulated tests use deterministic sensor scripts and are labelled `SIMULATED`. They are not real-device camera, microphone, or hardware checks.

Real-device checks still needed:

- Webcam FaceDetector / heuristic fallback in Chrome and other browsers
- Microphone VAD, echo cancellation, and barge-in with Daisy playback
- Live Full-Build session WebSocket after FB-3 is deployed
