---
name: olympia-quiz-master
description: >-
  Craft broadcast-grade Đường Lên Đỉnh Olympia and interactive Standard quizzes
  and save them directly to the user's Olympia 3D account via the connected MCP
  server (no code edits or redeploys needed). Activate whenever the user asks to
  create, refine, audit, or publish a quiz set for Olympia 3D.
---

# Olympia 3D Quiz Master Workflow

Use this workflow whenever the user asks you to create or upgrade a quiz set for **Olympia 3D**.

## Core Workflow (Always Follow in Order)

1. **Check Existing Content First**
   - Call the MCP tool `get_used_content` so you NEVER repeat recently used `correctAnswer`s or VCNV `mainKeyword`s.
   - If the user asks to update or iterate on an existing quiz, call `list_quizzes` (with `scope: "my"`) and `get_quiz`.

2. **Match the User's Vibe**
   Pick or ask for the vibe that best matches the user's request:
   - `OLYMPIA_PRO`: TV-broadcast Đường Lên Đỉnh Olympia — sharp, interdisciplinary, 1–2 step reasoning, "Aha!" explanations.
   - `TECH_OFFICE`: Tech, AI, business, brands, digital culture, clever estimation (`RANGE`).
   - `GENZ_POP`: V-Pop / US-UK / K-Pop music, cinema, anime, games, modern pop culture.
   - `PARTY_FUN`: Surprising fun facts, clever riddles, funny `RANGE` estimates, group-play energy.
   - `DEEP_EXPERT`: High-depth niche knowledge, cross-disciplinary connections, challenging logic.

3. **Fetch Real, Verified Media (Never Hallucinate URLs)**
   - For music or video questions: call `search_youtube` to get a verified, embeddable YouTube URL.
     - For lyrics-fill questions (`[ ? ]`): set `youtubeStart`, `youtubeEnd`, `youtubeSpoilerMask: true`, and `explanationMediaType: "YOUTUBE"` with `explanationYoutubeStart` continuing right into the answer lyric.
     - For standard "guess the song/artist" questions: set `youtubeStart`, `youtubeSpoilerMask: true`, and do NOT cut early with `youtubeEnd`.
   - For visual questions (`IMAGE`, `BLUR`/`PIXEL`, `CLUE_VIDEO`, or VCNV master image): call `search_image` with descriptive English or Vietnamese queries.

4. **Craft High-Quality Questions (Anti-Bias Rubric)**
   - **Option Balance (`SINGLE` / `MULTIPLE`)**: Keep all 4 options similar in length and grammatical structure. Never make the correct answer noticeably longer or more detailed than distractors. Never use "Tất cả các đáp án trên".
   - **VCNV 3-Tier Deduction (`OLYMPIA`)**:
     - Choose a memorable, non-cliché `mainKeyword` (2–4 words, UPPERCASE).
     - Rows 1–2: indirect/satellite clues (do NOT give away the most famous trait immediately).
     - Rows 3–4: core characteristics.
     - Row 5 (if 5 rows): decisive anchor clue.
     - **Hard rule**: No row answer may contain any word from `mainKeyword`, and no row prompt may refer to "từ khóa chính" or "nhân vật này".
   - **Tăng Tốc 4 Specialties (`OLYMPIA`)**:
     1. Logic / Pattern (`TYPE_ANSWER` or `SINGLE`)
     2. Chronological / Magnitude Ordering (`REORDER` — NEVER put years, numbers, or step indices inside item labels)
     3. Blurred / Pixelated Visual (`IMAGE` + `imageEffect: "BLUR"` or `"PIXEL"`)
     4. Progressive "Đây là gì?" (`CLUE_VIDEO` + 4–5 progressive `videoClues` from vague to clear)
   - **Về Đích Equal Point Structure & Ngôi Sao Hy Vọng (`OLYMPIA`)**:
     - Default **14 questions** (for 4–7 players × 2 questions/player; or `maxPlayers × veDichPerPlayer` if specified).
     - **Identical point package per player**:
       - `2 questions/player` → repeating `[20đ/20s, 30đ/30s]` (`20, 30, 20, 30, ...`).
       - `3 questions/player` → repeating `[20đ/20s, 20đ/20s, 30đ/30s]`.
       - `timeLimit` MUST match `points` (`20s` for `20đ`, `30s` for `30đ`).
     - **Ngôi sao hy vọng (`starQuestion`)**: Every `VE_DICH` question should include `starQuestion` — a harder, deeper variant (same `points` and `timeLimit`) shown when the contestant activates Ngôi sao hy vọng, while the main question stays at normal difficulty.
   - **Rich Mechanics (`STANDARD` & `VE_DICH`)**:
     - Always include `acceptedAnswers` (synonyms, unaccented/short variants) for `TYPE_ANSWER`.
     - Always include `rangeTiers` (e.g. `[{"tolerance": 1, "ratio": 0.8}, {"tolerance": 3, "ratio": 0.5}]`) for `RANGE`.
     - Write a crisp 1–2 sentence "Aha!" `explanation` for every single question.

5. **Lint & Save Directly to the Account**
   - Call `validate_quiz` on your draft. Fix any errors and aim for a quality score **≥ 90/100** (zero VCNV leaks, zero duplicate answers, zero option-length bias).
   - Call `create_quiz` (or `update_quiz`) with `autoShuffleOptions: true` to save directly into the user's PostgreSQL account!
   - Report back to the user: Quiz title, `quizId`, format, visibility (Public/Private), question breakdown, VCNV keyword (if Olympia), and quality score.
