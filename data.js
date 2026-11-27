/* KidCurator AI — Curated Skill Packs, Realistic Family Example & Parent Field Notes */

window.KIDCURATOR_DATA = {
  family: {
    parentName: 'Jordan',
    childName: 'Maya',
    childAge: 4,
    tier: 'free',
    momentsPracticed: 4,
    savedTweaks: [],
    adBufferEnabled: true,
    curtainGuardEnabled: true,
    checkinLog: [
      {
        date: '2 days ago',
        skillTitle: 'Waiting Calmly',
        outcome: 'clicked',
        note: 'Using the "hands on belly, count to 5" cue worked while waiting for pancakes.'
      }
    ]
  },

  skillPacks: [
    {
      id: 'taking-turns',
      slug: 'taking-turns',
      badge: 'Active Tonight · Age 4',
      category: 'Social Skills',
      title: 'Taking Turns Without Tears',
      concern: 'My four-year-old struggles to take turns with toys and blocks.',
      ageRange: 'Ages 3–5',
      totalTime: '10 min total',
      approvedForKidsHome: true,
      colorTheme: 'terracotta',
      illustrationType: 'blocks',
      scene: {
        title: 'Pip & Bear Share the Red Dump Truck',
        channel: 'Gentle Stories Studio (Curated)',
        youtubeId: '', // Optional: paste any embeddable YouTube ID in Theater Mode to test live iframe
        startLabel: '0:42',
        endLabel: '2:52',
        durationLabel: '2 min 10 sec scene',
        whyItWorks: 'Shows the exact moment a 4-year-old feels frustrated waiting—and models a visual timer swap instead of lecturing.',
        parentPrepTip: 'Keep the phone in your hand until any YouTube pre-roll ad finishes, then tilt the screen so you watch together.',
        beforeLine: '“Let’s watch what Bear does when he really, really wants the red truck right now.”',
        pauseAtPercent: 52,
        pausePrompt: 'Pause & ask Maya: “Look at Bear’s face—is waiting hard? What could Bear do with his hands while he waits?”',
        afterQuestion: '“When Pip handed the truck back, how did Bear know his turn was really coming?”'
      },
      activity: {
        title: 'The 2-Minute Block Swap',
        duration: '5 min offline',
        materials: ['6–8 blocks, cars, or crayons', 'Built-in visual Turn Flipper below'],
        summary: 'Turn taking-turns into a short, predictable game with YOU first—low stakes, zero siblings grabbing, big confidence.',
        steps: [
          'Sit on the floor with 1 favorite toy (or a small stack of blocks) between you and Maya.',
          'Say the magic phrase: “My turn for 30 seconds, then your turn! Watch the sun fill up.”',
          'Start the Turn Flipper below. On YOUR turn, exaggerate handing it over cheerfully when it chimes: “Ding! Your turn, Maya!”',
          'Do 3 quick rounds (about 3 minutes total). Stop while it’s still fun and celebrate the hand-off, not perfection.'
        ],
        turnSeconds: 20,
        playCueA: 'Maya’s Turn',
        playCueB: 'Grown-Up’s Turn'
      },
      worksheet: {
        title: 'Turn-Taking Token Strip & Fridge Cues',
        subtitle: 'Cut out the 2 turn cards or check off 4 tiny wins this week.',
        magicPhrase: '“My turn, then your turn — I’ll hold it safe until the ding.”',
        visualCards: [
          { label: '1. Ask', hint: '“Can I have a turn next?”' },
          { label: '2. Wait', hint: 'Pick a waiting job (count or hold the timer)' },
          { label: '3. Trade', hint: 'Hand it over with two hands' }
        ],
        starsGoal: 4
      },
      tomorrow: {
        magicPhrase: '“You’re waiting so hard — your turn is next, just like Bear!”',
        cues: [
          'Watch for the “grab reflex” when another child picks up a toy Maya wasn’t holding—step in calmly before tears and offer a 1-minute countdown.',
          'Spot ONE tiny wait (even 5 seconds!) and name it out loud: “You waited while I poured the milk. That’s taking turns!”'
        ],
        ifItGetsHard: 'If Maya refuses to give a toy back, don’t force a lecture. Offer a “waiting job”: “You can hold the timer while it’s Leo’s turn.”'
      },
      sevenSteps: [
        { step: 1, label: 'Skill Focus', detail: 'Shift turn-taking from “losing my toy forever” to a predictable back-and-forth rhythm for a 4-year-old.' },
        { step: 2, label: 'Curated Scene', detail: 'Selected 2m 10s clip (0:42–2:52) isolating the waiting & hand-off moment—skipping unrelated intro/outro fluff.' },
        { step: 3, label: 'Pre-Watch Framing', detail: 'Prime Maya’s attention with one warm curiosity line before pressing play.' },
        { step: 4, label: 'Mid-Scene Pause & Talk', detail: 'One 15-second pause at the frustration peak to name Bear’s feeling and predict the solution.' },
        { step: 5, label: 'Screen-Off Transition & Game', detail: 'Curtain-down goodbye ritual flows directly into the 5-minute “2-Minute Block Swap” offline activity.' },
        { step: 6, label: 'Printable Reinforcement', detail: 'Cut-out Ask / Wait / Trade visual cue cards + fridge star strip for tactile reminders during playdates.' },
        { step: 7, label: 'Next-Day Cue & Reflection', detail: 'Specific playground/home moments to spot tomorrow + a 10-second check-in to adapt Day 2.' }
      ]
    },
    {
      id: 'waiting-calmly',
      slug: 'waiting-calmly',
      badge: 'Ready-Made Pack · Ages 3–5',
      category: 'Self-Regulation',
      title: 'Waiting Without Meltdowns',
      concern: 'My child melts down whenever I’m on a call or making dinner and they have to wait.',
      ageRange: 'Ages 3–5',
      totalTime: '9 min total',
      approvedForKidsHome: true,
      colorTheme: 'sage',
      illustrationType: 'timer',
      scene: {
        title: 'Sunny’s Waiting Game at the Bakery',
        channel: 'Calm Sprouts (Curated)',
        youtubeId: '',
        startLabel: '1:05',
        endLabel: '3:00',
        durationLabel: '1 min 55 sec scene',
        whyItWorks: 'Demonstrates turning “empty waiting” into an active mini-mission (spotting colors & tapping knees).',
        parentPrepTip: 'Watch this during a calm afternoon—never in the middle of an actual meltdown.',
        beforeLine: '“Sunny has to wait in a super long line—let’s see the secret trick she uses!”',
        pauseAtPercent: 48,
        pausePrompt: 'Pause & ask: “What could we look for in this room while we wait?”',
        afterQuestion: '“Did waiting feel faster when Sunny gave her eyes a job?”'
      },
      activity: {
        title: 'The 3-Thing Color Hunt',
        duration: '4 min offline',
        materials: ['Nothing needed — just your room'],
        summary: 'Practice giving your child a “waiting job” while you pretend to wash one dish or send one text.',
        steps: [
          'Tell Maya: “I’m going to pretend to stir soup for 20 seconds. Your waiting job is to point to 3 blue things!”',
          'Start the short timer below and pretend to be busy while smiling warmly.',
          'When the timer chimes, turn immediately and celebrate all 3 items she found.',
          'Switch roles! Let Maya pretend to cook while YOU do a waiting job.'
        ],
        turnSeconds: 20,
        playCueA: 'Waiting Job!',
        playCueB: 'Show & Celebrate!'
      },
      worksheet: {
        title: 'My 3 Waiting Jobs Door Hanger',
        subtitle: 'Keep near the kitchen counter for dinner-prep waiting moments.',
        magicPhrase: '“I need 2 minutes—pick your waiting job!”',
        visualCards: [
          { label: 'Color Spy', hint: 'Find 3 things of one color' },
          { label: 'Sticker Line', hint: 'Put 5 dots on paper' },
          { label: 'Helper Count', hint: 'Count spoons or cushions' }
        ],
        starsGoal: 4
      },
      tomorrow: {
        magicPhrase: '“I’m finishing this one thing—want Color Spy or Helper Count while you wait?”',
        cues: [
          'Before starting dinner prep or a 2-minute phone call, offer a waiting job BEFORE whining begins.',
          'Keep your first real-world wait short (under 60 seconds) so she feels immediate mastery.'
        ],
        ifItGetsHard: 'Lower the wait time to 15 seconds and keep a hand on her shoulder while finishing your sentence.'
      },
      sevenSteps: [
        { step: 1, label: 'Skill Focus', detail: 'Replace passive waiting (hard for preschool brains) with an active “waiting job”.' },
        { step: 2, label: 'Curated Scene', detail: '1m 55s bakery line scene modeling playful waiting strategies.' },
        { step: 3, label: 'Pre-Watch Framing', detail: 'Frame waiting as discovering Sunny’s “secret trick”.' },
        { step: 4, label: 'Mid-Scene Pause & Talk', detail: 'Spot one thing in your own living room to connect screen to real life.' },
        { step: 5, label: 'Screen-Off Transition & Game', detail: 'Practice a 20-second “Color Hunt” role-play immediately after the curtain drops.' },
        { step: 6, label: 'Printable Reinforcement', detail: 'Kitchen-counter visual choice card with 3 independent waiting jobs.' },
        { step: 7, label: 'Next-Day Cue & Reflection', detail: 'Use during real dinner prep tomorrow and log which waiting job worked best.' }
      ]
    },
    {
      id: 'big-feelings',
      slug: 'big-feelings',
      badge: 'Ready-Made Pack · Ages 4–6',
      category: 'Emotional Regulation',
      title: 'Cooling Down Big Mad Feelings',
      concern: 'When a block tower falls or a game doesn’t go their way, my child throws toys or yells.',
      ageRange: 'Ages 4–6',
      totalTime: '11 min total',
      approvedForKidsHome: false,
      colorTheme: 'amber',
      illustrationType: 'breath',
      scene: {
        title: 'Milo’s Volcano Breath',
        channel: 'Little Mindful Tales (Curated)',
        youtubeId: '',
        startLabel: '0:30',
        endLabel: '2:45',
        durationLabel: '2 min 15 sec scene',
        whyItWorks: 'Gives a concrete body image (“smell the warm cocoa, blow it cool”) that 4-year-olds actually remember when upset.',
        parentPrepTip: 'Practice the breath together while giggling—kids retrieve calm tools they rehearsed in play.',
        beforeLine: '“Uh-oh, Milo’s tower just crashed! Let’s see how he cools down his hands.”',
        pauseAtPercent: 55,
        pausePrompt: 'Pause & try right now: “Hold up pretend hot cocoa with me—smell it… now blow it cool!”',
        afterQuestion: '“Did Milo’s hands feel gentler after three cocoa breaths?”'
      },
      activity: {
        title: 'Crash & Cocoa Breath',
        duration: '5 min offline',
        materials: ['3 pillows or soft cups to stack', 'Pretend mug of hot cocoa'],
        summary: 'Intentionally knock down a silly pillow tower so your child practices the calm reset while laughing.',
        steps: [
          'Build a goofy 3-pillow tower together—then YOU dramatically knock it over and say, “Oh no! My hands feel mad!”',
          'Ask Maya to coach YOU through 2 “hot cocoa breaths” (smell in, blow cool).',
          'Swap! Let Maya knock down the tower and do her own cocoa breath before rebuilding.',
          'End with a high-five: “We know what to do when towers crash!”'
        ],
        turnSeconds: 15,
        playCueA: 'Smell the Cocoa',
        playCueB: 'Blow It Cool'
      },
      worksheet: {
        title: 'My Calm-Down Cocoa Poster',
        subtitle: 'Hang in a cozy corner so your child can point to it when words feel too hard.',
        magicPhrase: '“Your tower crashed and that’s SO frustrating. Want a cocoa breath with me?”',
        visualCards: [
          { label: '1. Stop Hands', hint: 'Hands on knees or pillow' },
          { label: '2. Smell Cocoa', hint: 'Slow sniff in through nose' },
          { label: '3. Blow Cool', hint: 'Long gentle puff out' }
        ],
        starsGoal: 4
      },
      tomorrow: {
        magicPhrase: '“Whoa, volcano hands! Let’s blow our cocoa cool before we fix it.”',
        cues: [
          'Notice early tension signs (tight jaw, loud sigh, leaning over a wobbly toy) and model ONE cocoa breath yourself.',
          'Validate first (“It’s so annoying when it falls!”) before suggesting the breath.'
        ],
        ifItGetsHard: 'Skip talking and just breathe slowly next to her with pretend cocoa hands—co-regulation comes first.'
      },
      sevenSteps: [
        { step: 1, label: 'Skill Focus', detail: 'Build muscle memory for a physical pause before throwing or yelling.' },
        { step: 2, label: 'Curated Scene', detail: '2m 15s tower-crash story illustrating “cocoa breathing”.' },
        { step: 3, label: 'Pre-Watch Framing', detail: 'Focus on Milo’s hands so the cue stays concrete and physical.' },
        { step: 4, label: 'Mid-Scene Pause & Talk', detail: 'Rehearse one live cocoa breath mid-video.' },
        { step: 5, label: 'Screen-Off Transition & Game', detail: 'Playful “Crash & Cocoa” pillow rehearsal where the child coaches the parent.' },
        { step: 6, label: 'Printable Reinforcement', detail: 'Cozy-corner 3-step visual Calm-Down Cocoa poster.' },
        { step: 7, label: 'Next-Day Cue & Reflection', detail: 'Catch early frustration moments tomorrow without lecturing.' }
      ]
    },
    {
      id: 'helping-tidy',
      slug: 'helping-tidy',
      badge: 'Ready-Made Pack · Ages 3–5',
      category: 'Daily Routines',
      title: 'Toy Cleanup Without Power Struggles',
      concern: 'Bedtime cleanup always turns into a battle because there are too many toys on the floor.',
      ageRange: 'Ages 3–5',
      totalTime: '8 min total',
      approvedForKidsHome: false,
      colorTheme: 'plum',
      illustrationType: 'tidy',
      scene: {
        title: 'The 5-Toy Rescue Mission',
        channel: 'Story Helpers (Curated)',
        youtubeId: '',
        startLabel: '0:20',
        endLabel: '2:15',
        durationLabel: '1 min 55 sec scene',
        whyItWorks: 'Shrinks an overwhelming messy room into one tiny, concrete mission (“rescue just the red toys”).',
        parentPrepTip: 'Try this 15 minutes before bedtime—not when everyone is already exhausted.',
        beforeLine: '“Look at that giant toy mess! Watch how they make it tiny.”',
        pauseAtPercent: 50,
        pausePrompt: 'Pause & ask: “If you were a Toy Rescuer, would you rescue cars first or books first?”',
        afterQuestion: '“Was it easier to pick up ONE kind of toy instead of everything at once?”'
      },
      activity: {
        title: 'The 60-Second Toy Rescue',
        duration: '4 min offline',
        materials: ['1 laundry basket or toy bin', 'A handful of scattered toys'],
        summary: 'Turn cleanup into a quick team rescue with super-specific micro-jobs.',
        steps: [
          'Never say “clean your room.” Instead say: “You rescue all the books, I’ll rescue the blocks!”',
          'Start the 20-second rescue timer below and cheer like a sports announcer.',
          'Do 2 fast rounds max so cleanup ends on a high note.'
        ],
        turnSeconds: 20,
        playCueA: 'Rescue Round 1!',
        playCueB: 'Rescue Round 2!'
      },
      worksheet: {
        title: 'Evening Toy Rescue Checklist',
        subtitle: 'Let your child pick which 2 rescue jobs they want tonight.',
        magicPhrase: '“Want to rescue the books or the soft animals first?”',
        visualCards: [
          { label: 'Book Team', hint: 'Stack on shelf' },
          { label: 'Block Crew', hint: 'Drop into bin' },
          { label: 'Plush Patrol', hint: 'Tuck on bed' }
        ],
        starsGoal: 4
      },
      tomorrow: {
        magicPhrase: '“Time for a 2-minute rescue—you pick your team, I’ll pick mine!”',
        cues: [
          'Offer a binary choice (“books or blocks?”) right when play winds down.',
          'Clean alongside them for the first 30 seconds to build momentum.'
        ],
        ifItGetsHard: 'Shrink the ask to “Let’s put away just 3 toys together and race the bin.”'
      },
      sevenSteps: [
        { step: 1, label: 'Skill Focus', detail: 'Eliminate overwhelm by breaking cleanup into concrete single-category jobs.' },
        { step: 2, label: 'Curated Scene', detail: '1m 55s playful team-cleanup clip.' },
        { step: 3, label: 'Pre-Watch Framing', detail: 'Highlight how a big mess shrinks into one small job.' },
        { step: 4, label: 'Mid-Scene Pause & Talk', detail: 'Let the child choose a favorite “rescue team”.' },
        { step: 5, label: 'Screen-Off Transition & Game', detail: 'Immediate 60-second timed Toy Rescue together.' },
        { step: 6, label: 'Printable Reinforcement', detail: 'Visual evening Toy Rescue choice cards.' },
        { step: 7, label: 'Next-Day Cue & Reflection', detail: 'Use binary choice phrasing before bedtime tomorrow.' }
      ]
    }
  ],

  fieldNotes: [
    {
      id: 'fn-1',
      skillSlug: 'taking-turns',
      skillLabel: 'Taking Turns',
      parentName: 'Elena M.',
      childAge: 4,
      outcomeTag: 'Worked by Day 2',
      situation: 'My 4yo grabbed every Magnatile whenever her cousin came over.',
      tweak: 'We let my daughter be the “Timer Keeper” during her cousin’s turn—holding the phone’s visual sun timer made waiting feel like an important job instead of a punishment.',
      helpful: 34,
      helpfulClicked: false
    },
    {
      id: 'fn-2',
      skillSlug: 'taking-turns',
      skillLabel: 'Taking Turns',
      parentName: 'Marcus T.',
      childAge: 4,
      outcomeTag: 'Great Tweak',
      situation: '20 seconds felt too long on our very first try of Block Swap.',
      tweak: 'We started with silly 5-second speed turns (“Zoom! Your turn! Zoom! My turn!”) to get giggles first, then stretched to 20 seconds the next evening.',
      helpful: 27,
      helpfulClicked: false
    },
    {
      id: 'fn-3',
      skillSlug: 'waiting-calmly',
      skillLabel: 'Waiting Calmly',
      parentName: 'Priya K.',
      childAge: 3,
      outcomeTag: 'Worked Day 1',
      situation: '5:30 PM dinner prep always ended in leg-clinging tears.',
      tweak: 'We taped the 3 Waiting Jobs printable to the bottom of the fridge at eye level. Letting him point to “Color Spy” stopped the whining before it started.',
      helpful: 41,
      helpfulClicked: false
    },
    {
      id: 'fn-4',
      skillSlug: 'big-feelings',
      skillLabel: 'Big Feelings',
      parentName: 'Devon R.',
      childAge: 5,
      outcomeTag: 'Took a Few Tries',
      situation: 'He ignored “take a deep breath” whenever he was actually angry.',
      tweak: 'Playing Crash & Cocoa Breath when he was happy was the unlock. When I messed up MY pillow tower and acted grumpy, he loved bossing me into taking a cocoa breath—and used it himself two days later.',
      helpful: 19,
      helpfulClicked: false
    }
  ]
};
