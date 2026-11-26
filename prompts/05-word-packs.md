# Phase 5 — Official and Custom Word Packs

Implement word pack management and seed/import workflow.

Read `docs/WORD_PACK_GUIDE.md`.

Requirements:
- Official curated packs with answer, exactly one hintWord, aliases, category, difficulty, locale, review status.
- Host-created custom packs and entries.
- Validate hintWord is exactly one word.
- Reject empty, duplicate, answer-leaking, or malformed entries.
- Support English and familiar Romanized Hindi/Hinglish terms.
- Human review status required before an official entry is playable.
- Host can select enabled packs for a room.
- Snapshot chosen entry at round start so editing/deleting a pack cannot mutate an active round.
- Provide a safe seed/import script and sample dataset.
- Do not call an AI API during gameplay.
- Do not generate or publish unreviewed public figures or sensitive content.

Add tests for one-word validation, aliases, normalization, duplicates, and answer leakage. Build a clear host UI for creating and managing packs.
