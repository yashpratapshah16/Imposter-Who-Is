# Official Word Pack and Hint Guidelines

## 1. Required entry format
```json
{
  "answer": "ROTI",
  "hintWord": "ROUND",
  "aliases": ["CHAPATI", "CHAPATTI"],
  "category": "INDIAN_FOOD",
  "difficulty": "EASY",
  "locale": "en-IN",
  "reviewStatus": "approved"
}
```

## 2. Hint constraints
- `hintWord` must be exactly one word.
- No spaces, hyphens, punctuation, emojis, or explanatory sentence.
- Use common vocabulary understood by Indian English/Hinglish speakers.
- Hint should point toward the answer without naming it.
- Prefer a useful association, shape, use, ingredient, location, or context.
- Avoid hints that are either too broad or effectively the answer.
- Avoid exact answer, spelling variant, direct translation, or obvious part of a multi-word answer.
- Human review is mandatory for official packs.

## 3. Example pairs
These are illustrative and must be reviewed for difficulty and ambiguity before production:
| Answer | Hint | Why it can work |
|---|---|---|
| ROTI | ROUND | Common shape association |
| KEYCHAIN | KEYS | Common association |
| UMBRELLA | RAIN | Main use/context |
| TOOTHBRUSH | MORNING | Common routine |
| SAMOSA | TRIANGLE | Common shape |
| DOSA | CRISPY | Common texture |
| JALEBI | SWEET | Category/quality |
| PRESSURE COOKER | WHISTLE | Familiar sound |
| CRICKET | BAT | Equipment |
| MUMBAI | LOCAL | Familiar city association |

Note: A hint can be easier or harder depending on the group. Store difficulty metadata and allow pack curation. For the first release, prefer easy hints.

## 4. Hinglish support
- UI can use Hinglish labels, but keep answer/hint entries normalized.
- Support Romanized Hindi where familiar: `CHAI`, `DABBA`, `AUTO`, `TAPRI`.
- Do not mix scripts randomly in one pack.
- Store locale and accepted aliases.
- Normalize case, Unicode, repeated spaces, and common punctuation when checking final guesses.
- Avoid treating every transliteration as equivalent unless it is an approved alias.

## 5. Pre-generation workflow
1. Generate candidate pairs offline using an AI-assisted content workflow or editorial spreadsheet.
2. Run automated validation: one-word hint, no answer leakage, duplicate detection, profanity screening, category validation.
3. Human review each pair.
4. Import approved entries into Convex as official word packs.
5. Never generate words dynamically while a round is running.
6. Track pack version so an active round uses a stable snapshot.

## 6. Initial pack targets
- Everyday objects: 40
- Indian food: 30
- Home/kitchen: 20
- India places: 20
- Actors/famous people: 20
- Sports/entertainment: 20
Total target: 150 approved entries.
