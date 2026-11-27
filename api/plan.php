<?php
/**
 * KidCurator AI — Quota-Safe Plan & Scene Generator
 * POST ./api/plan.php
 *
 * 1. Classifies parent concern into a skill_slug.
 * 2. Looks up curated_scenes in MySQL (0 YouTube quota units).
 * 3. Falls back to youtube_query_cache -> YouTube Data API v3 search + embeddable check.
 * 4. Calls Gemini 2.5 Flash with Structured JSON output to generate BOTH:
 *    - The 3-beat "Tonight's 10-Minute Moment" experience
 *    - The collapsible 7-step pedagogical breakdown
 * 5. Persists plan to skill_plans when user is signed in.
 */

declare(strict_types=1);
require_once __DIR__ . '/common.php';

$cfg = kc_config();
$pdo = kc_db();
$userId = kc_current_user_id();
$input = kc_json_input();

$concern = trim((string)($input['concern'] ?? ''));
$childName = trim((string)($input['childName'] ?? 'Maya')) ?: 'Maya';
$childAge = max(2, min(10, (int)($input['childAge'] ?? 4)));

if ($concern === '') {
    kc_respond(['ok' => false, 'error' => 'Please enter a parenting concern.'], 422);
}

$skillSlug = classify_skill($concern);
$scene = resolve_scene($pdo, $cfg, $skillSlug, $concern, $childAge);

// Try Gemini 2.5 Flash if configured; otherwise fall back cleanly to deterministic template
$plan = null;
$source = 'fallback_template';

if (!empty($cfg['GEMINI_API_KEY'])) {
    $aiPlan = call_gemini_plan($cfg, $concern, $childName, $childAge, $skillSlug, $scene);
    if ($aiPlan !== null) {
        $plan = $aiPlan;
        $source = 'gemini_live';
    }
}

if ($plan === null) {
    $plan = build_fallback_plan($concern, $childName, $childAge, $skillSlug, $scene);
}

// Persist custom plan for signed-in parent
if ($pdo && $userId) {
    $stmt = $pdo->prepare(
        'INSERT INTO skill_plans (user_id, source_type, skill_slug, concern_prompt, title, age_years, plan_payload_json, approved_for_kids_home)
         VALUES (:uid, "ai_custom", :slug, :concern, :title, :age, :payload, 1)'
    );
    $stmt->execute([
        ':uid'     => $userId,
        ':slug'    => $skillSlug,
        ':concern' => mb_substr($concern, 0, 290),
        ':title'   => mb_substr($plan['title'], 0, 155),
        ':age'     => $childAge,
        ':payload' => json_encode($plan, JSON_UNESCAPED_UNICODE),
    ]);
    $plan['dbId'] = (int)$pdo->lastInsertId();
}

kc_respond([
    'ok'     => true,
    'source' => $source,
    'plan'   => $plan,
]);

function classify_skill(string $concern): string {
    $l = mb_strtolower($concern);
    if (str_contains($l, 'turn') || str_contains($l, 'share')) return 'taking-turns';
    if (str_contains($l, 'wait') || str_contains($l, 'patient')) return 'waiting-calmly';
    if (str_contains($l, 'angry') || str_contains($l, 'mad') || str_contains($l, 'hit') || str_contains($l, 'los')) return 'big-feelings';
    if (str_contains($l, 'clean') || str_contains($l, 'tidy') || str_contains($l, 'toy')) return 'helping-tidy';
    if (str_contains($l, 'bed') || str_contains($l, 'sleep')) return 'bedtime-calm';
    if (str_contains($l, 'food') || str_contains($l, 'eat') || str_contains($l, 'veggie')) return 'trying-foods';
    return 'custom-skill';
}

function format_sec(int $sec): string {
    return sprintf('%d:%02d', intdiv($sec, 60), $sec % 60);
}

function resolve_scene(?PDO $pdo, array $cfg, string $slug, string $concern, int $age): array {
    // 1. Curated scenes table (0 YouTube quota units!)
    if ($pdo) {
        $stmt = $pdo->prepare(
            'SELECT youtube_video_id, channel_name, title, start_sec, end_sec, why_it_works
             FROM curated_scenes
             WHERE skill_slug = :slug AND min_age <= :age AND max_age >= :age AND is_active = 1
             ORDER BY id ASC LIMIT 1'
        );
        $stmt->execute([':slug' => $slug, ':age' => $age]);
        if ($row = $stmt->fetch()) {
            $start = (int)$row['start_sec'];
            $end = (int)$row['end_sec'];
            $dur = max(30, $end - $start);
            return [
                'youtubeId'     => $row['youtube_video_id'],
                'channel'       => $row['channel_name'],
                'title'         => $row['title'],
                'startSec'      => $start,
                'endSec'        => $end,
                'startLabel'    => format_sec($start),
                'endLabel'      => format_sec($end),
                'durationLabel' => sprintf('%d min %02d sec scene', intdiv($dur, 60), $dur % 60),
                'whyItWorks'    => $row['why_it_works'],
            ];
        }
    }

    // 2. Cached YouTube search (saves 100 units per repeated query)
    if (!empty($cfg['YOUTUBE_API_KEY'])) {
        $query = sprintf('%s lesson for %d year old kids cartoon short', str_replace('-', ' ', $slug === 'custom-skill' ? $concern : $slug), $age);
        $query = mb_substr($query, 0, 120);
        $hash = hash('sha256', mb_strtolower($query));

        if ($pdo) {
            $cStmt = $pdo->prepare('SELECT results_json FROM youtube_query_cache WHERE query_hash = :h AND expires_at > NOW() LIMIT 1');
            $cStmt->execute([':h' => $hash]);
            if ($cRow = $cStmt->fetch()) {
                $cached = json_decode($cRow['results_json'], true);
                if (!empty($cached['youtubeId'])) {
                    return $cached;
                }
            }
        }

        // Live cache miss: search.list (100 units) + videos.list embed check (1 unit)
        $searchUrl = 'https://www.googleapis.com/youtube/v3/search?' . http_build_query([
            'part'            => 'snippet',
            'type'            => 'video',
            'videoEmbeddable' => 'true',
            'safeSearch'      => 'strict',
            'videoDuration'   => 'short',
            'maxResults'      => 5,
            'q'               => $query,
            'key'             => $cfg['YOUTUBE_API_KEY'],
        ]);
        $res = kc_http_json($searchUrl);
        if ($res['ok'] && !empty($res['data']['items'])) {
            $ids = [];
            $meta = [];
            foreach ($res['data']['items'] as $item) {
                $vid = $item['id']['videoId'] ?? '';
                if ($vid) {
                    $ids[] = $vid;
                    $meta[$vid] = $item['snippet'] ?? [];
                }
            }
            if ($ids) {
                $vUrl = 'https://www.googleapis.com/youtube/v3/videos?' . http_build_query([
                    'part' => 'status,contentDetails',
                    'id'   => implode(',', $ids),
                    'key'  => $cfg['YOUTUBE_API_KEY'],
                ]);
                $vRes = kc_http_json($vUrl);
                if ($vRes['ok'] && !empty($vRes['data']['items'])) {
                    foreach ($vRes['data']['items'] as $vItem) {
                        if (!empty($vItem['status']['embeddable'])) {
                            $vid = $vItem['id'];
                            $found = [
                                'youtubeId'     => $vid,
                                'channel'       => $meta[$vid]['channelTitle'] ?? 'YouTube Kids Pick',
                                'title'         => html_entity_decode($meta[$vid]['title'] ?? 'Selected Learning Story', ENT_QUOTES | ENT_HTML5),
                                'startSec'      => 15,
                                'endSec'        => 145,
                                'startLabel'    => '0:15',
                                'endLabel'      => '2:25',
                                'durationLabel' => '2 min 10 sec scene',
                                'whyItWorks'    => 'Verified embeddable short clip matched via KidCurator safe-search cache.',
                            ];
                            if ($pdo) {
                                $ins = $pdo->prepare(
                                    'REPLACE INTO youtube_query_cache (query_hash, query_text, results_json, expires_at)
                                     VALUES (:h, :q, :r, DATE_ADD(NOW(), INTERVAL 14 DAY))'
                                );
                                $ins->execute([
                                    ':h' => $hash,
                                    ':q' => $query,
                                    ':r' => json_encode($found, JSON_UNESCAPED_UNICODE),
                                ]);
                            }
                            return $found;
                        }
                    }
                }
            }
        }
    }

    // 3. Offline/unconfigured scene placeholder
    return [
        'youtubeId'     => '',
        'channel'       => 'Curated Story Library',
        'title'         => 'Short Story Scene for ' . ucwords(str_replace('-', ' ', $slug)),
        'startSec'      => 30,
        'endSec'        => 155,
        'startLabel'    => '0:30',
        'endLabel'      => '2:35',
        'durationLabel' => '2 min 05 sec scene',
        'whyItWorks'    => 'A short 2-minute story slice isolates one concrete skill without overstimulating your child.',
    ];
}

function call_gemini_plan(array $cfg, string $concern, string $childName, int $childAge, string $slug, array $scene): ?array {
    $model = $cfg['GEMINI_MODEL'] ?: 'gemini-2.5-flash';
    $endpoint = sprintf(
        'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s',
        rawurlencode($model),
        rawurlencode($cfg['GEMINI_API_KEY'])
    );

    $prompt = <<<PROMPT
You are KidCurator AI, a warm, practical early-childhood coach for busy parents.
Create a concise, actionable 10-minute plan for a parent whose {$childAge}-year-old named {$childName} has this concern:
"{$concern}"

The parent will show a 2-minute scene titled "{$scene['title']}".
Return ONLY valid JSON matching this exact structure (no markdown fences):
{
  "title": "Short encouraging title (3-5 words)",
  "category": "Social Skills | Emotional Regulation | Daily Routines | Self-Regulation",
  "beforeLine": "One warm curiosity sentence the parent says before pressing play",
  "pausePrompt": "One 15-second mid-scene pause question for a {$childAge}-year-old",
  "afterQuestion": "One connecting question right when the video curtain closes",
  "activityTitle": "Fun 5-minute offline game title",
  "activitySummary": "One-sentence explanation of why this low-stakes rehearsal works",
  "materials": ["item 1", "item 2"],
  "steps": ["step 1", "step 2", "step 3", "step 4"],
  "playCueA": "Short turn/phase label A",
  "playCueB": "Short turn/phase label B",
  "magicPhrase": "One memorable sentence the parent can reuse tomorrow",
  "tomorrowCues": ["concrete cue 1 to spot tomorrow", "concrete cue 2 to spot tomorrow"],
  "ifItGetsHard": "One calm troubleshooting tip if the child resists",
  "visualCards": [
    {"label": "1. Step", "hint": "short child-friendly cue"},
    {"label": "2. Step", "hint": "short child-friendly cue"},
    {"label": "3. Step", "hint": "short child-friendly cue"}
  ],
  "sevenSteps": [
    {"step": 1, "label": "Skill Focus", "detail": "..."},
    {"step": 2, "label": "Curated Scene", "detail": "..."},
    {"step": 3, "label": "Pre-Watch Framing", "detail": "..."},
    {"step": 4, "label": "Mid-Scene Pause & Talk", "detail": "..."},
    {"step": 5, "label": "Screen-Off Transition & Game", "detail": "..."},
    {"step": 6, "label": "Printable Reinforcement", "detail": "..."},
    {"step": 7, "label": "Next-Day Cue & Reflection", "detail": "..."}
  ]
}
PROMPT;

    $resp = kc_http_json($endpoint, [
        'contents' => [
            ['parts' => [['text' => $prompt]]],
        ],
        'generationConfig' => [
            'temperature'      => 0.6,
            'responseMimeType' => 'application/json',
        ],
    ], [], 25);

    if (!$resp['ok']) {
        return null;
    }

    $text = $resp['data']['candidates'][0]['content']['parts'][0]['text'] ?? '';
    $ai = json_decode($text, true);
    if (!is_array($ai) || empty($ai['title']) || empty($ai['activityTitle'])) {
        return null;
    }

    return [
        'id'                  => 'ai-' . time(),
        'slug'                => $slug,
        'badge'               => "Gemini AI Plan · Age {$childAge}",
        'category'            => $ai['category'] ?? 'Custom Skill',
        'title'               => $ai['title'],
        'concern'             => $concern,
        'ageRange'            => "Age {$childAge}",
        'totalTime'           => '10 min total',
        'approvedForKidsHome' => true,
        'colorTheme'          => 'terracotta',
        'illustrationType'    => 'blocks',
        'scene'               => array_merge($scene, [
            'parentPrepTip'  => 'Keep the phone in your hand until any YouTube pre-roll ad finishes, then tilt the screen to watch together.',
            'beforeLine'     => $ai['beforeLine'] ?? '“Let’s watch how they handle this tricky moment!”',
            'pauseAtPercent' => 50,
            'pausePrompt'    => $ai['pausePrompt'] ?? "Pause & ask {$childName}: “What could they try next?”",
            'afterQuestion'  => $ai['afterQuestion'] ?? '“Want to try that trick together right now?”',
        ]),
        'activity'            => [
            'title'       => $ai['activityTitle'],
            'duration'    => '5 min offline',
            'materials'   => is_array($ai['materials'] ?? null) ? $ai['materials'] : ['Everyday items in your room'],
            'summary'     => $ai['activitySummary'] ?? 'Practice the skill in low-stakes play right after watching.',
            'steps'       => is_array($ai['steps'] ?? null) ? $ai['steps'] : ['Practice 3 quick playful rounds together.'],
            'turnSeconds' => 20,
            'playCueA'    => $ai['playCueA'] ?? "{$childName}’s Turn",
            'playCueB'    => $ai['playCueB'] ?? 'Grown-Up’s Turn',
        ],
        'worksheet'           => [
            'title'       => $ai['title'] . ' — Fridge Cue Sheet',
            'subtitle'    => "Tailored for {$childName} (Age {$childAge})",
            'magicPhrase' => $ai['magicPhrase'] ?? '“Let’s try it together!”',
            'visualCards' => is_array($ai['visualCards'] ?? null) ? array_slice($ai['visualCards'], 0, 3) : [
                ['label' => '1. Notice', 'hint' => 'Spot the tricky moment'],
                ['label' => '2. Cue', 'hint' => 'Use our magic phrase'],
                ['label' => '3. Celebrate', 'hint' => 'High-five small wins'],
            ],
            'starsGoal'   => 4,
        ],
        'tomorrow'            => [
            'magicPhrase' => $ai['magicPhrase'] ?? '“Let’s try it together!”',
            'cues'        => is_array($ai['tomorrowCues'] ?? null) ? $ai['tomorrowCues'] : ['Notice one tiny try tomorrow and name it out loud.'],
            'ifItGetsHard'=> $ai['ifItGetsHard'] ?? 'Shrink the ask in half and try again when everyone is calm.',
        ],
        'sevenSteps'          => is_array($ai['sevenSteps'] ?? null) ? $ai['sevenSteps'] : [],
    ];
}

function build_fallback_plan(string $concern, string $childName, int $childAge, string $slug, array $scene): array {
    return [
        'id'                  => 'plan-' . time(),
        'slug'                => $slug,
        'badge'               => "Guided Plan · Age {$childAge}",
        'category'            => 'Custom Skill',
        'title'               => 'Practicing Calm Cooperation',
        'concern'             => $concern,
        'ageRange'            => "Age {$childAge}",
        'totalTime'           => '10 min total',
        'approvedForKidsHome' => true,
        'colorTheme'          => 'terracotta',
        'illustrationType'    => 'blocks',
        'scene'               => array_merge($scene, [
            'parentPrepTip'  => 'Keep the phone in your hand until any YouTube pre-roll ad finishes, then tilt the screen to watch together.',
            'beforeLine'     => '“Let’s watch how they handle this tricky moment—see if you spot their trick!”',
            'pauseAtPercent' => 50,
            'pausePrompt'    => "Pause & ask {$childName}: “What’s feeling hard right now? What could they try?”",
            'afterQuestion'  => '“Want to practice that exact trick in a quick 3-minute game?”',
        ]),
        'activity'            => [
            'title'       => 'The 2-Minute Rehearsal Game',
            'duration'    => '5 min offline',
            'materials'   => ['Everyday toys nearby', 'Built-in visual practice timer'],
            'summary'     => "Rehearse “{$concern}” in playful, low-stakes rounds while {$childName} is calm.",
            'steps'       => [
                'Act out a playful 20-second pretend version of the tricky moment—let your child coach YOU first.',
                'Swap roles using the visual timer below for 2–3 quick rounds.',
                'Stop while it is still fun and celebrate the effort, not perfection.',
            ],
            'turnSeconds' => 20,
            'playCueA'    => "{$childName}’s Turn",
            'playCueB'    => 'Grown-Up’s Turn',
        ],
        'worksheet'           => [
            'title'       => 'Calm Practice — Fridge Cue Sheet',
            'subtitle'    => "Tailored for {$childName} (Age {$childAge})",
            'magicPhrase' => '“That felt tricky, and we know how to practice it together!”',
            'visualCards' => [
                ['label' => '1. Pause', 'hint' => 'Take one slow breath together'],
                ['label' => '2. Cue', 'hint' => 'Say our magic phrase'],
                ['label' => '3. Try', 'hint' => 'Celebrate any small step'],
            ],
            'starsGoal'   => 4,
        ],
        'tomorrow'            => [
            'magicPhrase' => '“That felt tricky, and we know how to practice it together!”',
            'cues'        => [
                'Give a calm 1-minute heads-up right before this situation comes up tomorrow.',
                "Spot ONE small win and praise it specifically out loud to {$childName}.",
            ],
            'ifItGetsHard'=> 'Lower the bar by half and try a silly 10-second rehearsal when everyone is relaxed.',
        ],
        'sevenSteps'          => [
            ['step' => 1, 'label' => 'Skill Focus', 'detail' => "Translate “{$concern}” into one concrete habit."],
            ['step' => 2, 'label' => 'Curated Scene', 'detail' => "2-minute slice: {$scene['title']}."],
            ['step' => 3, 'label' => 'Pre-Watch Framing', 'detail' => 'One warm curiosity line before pressing play.'],
            ['step' => 4, 'label' => 'Mid-Scene Pause & Talk', 'detail' => 'One 15-second feeling/prediction question.'],
            ['step' => 5, 'label' => 'Screen-Off Transition & Game', 'detail' => 'Curtain handoff into 5 minutes of playful offline rehearsal.'],
            ['step' => 6, 'label' => 'Printable Reinforcement', 'detail' => '3-card visual fridge cue strip + 4-star tracker.'],
            ['step' => 7, 'label' => 'Next-Day Cue & Reflection', 'detail' => '1 magic phrase + 5-second check-in tomorrow.'],
        ],
    ];
}
