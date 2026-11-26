# Phase 4 — Optional LiveKit Audio/Video

Add optional audio/video to online rooms only.

Read architecture/security docs and LiveKit skill. Confirm current LiveKit SDK/token APIs using official docs/Context7.

Requirements:
- Explicit user opt-in before requesting camera/microphone permission.
- Server-only token issuance after validating guest session and active room membership.
- Short-lived least-privilege participant token.
- Opaque internal room ID for LiveKit room name.
- Participant grid, mic mute, camera toggle, leave media, reconnect UI.
- Text chat and game actions must work with media disabled.
- Permission denial, unsupported browser, device missing, and reconnect states.
- No media recording.
- Do not expose LiveKit API secret to client.
- Test multiple browser sessions and mobile viewport/device behavior.

Do not change the core game engine or make video mandatory. Report actual tested browsers and limitations.
