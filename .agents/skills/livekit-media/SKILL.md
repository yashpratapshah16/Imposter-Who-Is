---
name: livekit-media
description: Integrate optional LiveKit audio/video into online Imposter rooms securely.
---

# LiveKit Media Skill

- Read architecture and security docs.
- Consult current official LiveKit docs before implementation.
- Media is optional and must not block game participation.
- Request camera/microphone permissions only after explicit user action.
- Issue short-lived tokens server-side after verifying guest session and room membership.
- Keep API secret out of browser bundles.
- Use opaque internal room identifiers, not public room codes, for provider room names.
- Provide mute, camera off, leave media, reconnect, permission-denied, and unsupported-device states.
- Text chat and game state remain independent of LiveKit.
- No recording in MVP.
- Test with multiple real browser sessions and mobile devices.
