# Rim Rush

[Play Rim Rush](https://anshulmao.github.io/rim-rush/) in a desktop browser. For solo play, open [index.html](index.html) directly. The local game needs no internet connection, installation, or server.

[Squad selection](squad-preview.png) · [Gameplay](preview.png) · [Victory podium](victory-preview.png) · [Dribble Rush](rush-preview.png) · [Controls guide](controls-preview.png) · [Artwork and generation prompts](ART.md)

## Play a friend

1. Choose **Play a friend → Copy invite link**. Send the link privately to one friend and keep the tab open. If clipboard access is unavailable, copy the selected URL.
2. Open **Room settings** at any time in the lobby. The host can change **1v1 / 2v2**, the game length and the court. The same invite still works. Both players must press **Ready** again after a change. Each person can edit their own controls. In 2v2, use **Tactics** beside **Room settings** to choose your offense and defense.
3. Your friend opens the link and chooses **Join friend**. Each of you can enter a **Username** of up to 14 characters. The host is blue and attacks right first. The guest is orange and attacks left first.
4. Pick a captain and, in 2v2, an AI teammate. If both teams pick the same character, the guest’s copy wears a black jersey with white trim. Silk already wears black, so a matching guest Silk wears orange. A jersey icon marks that pick in the lobby. Both players press **Ready**, then jump at the tip.
5. Both teams switch sides at halftime. In 2v2, choose your own offense and defense and both press **Ready for second half**. The player who pauses resumes play.
6. On the results screen, choose **Rematch** to keep your lineup or **Change teams** to pick again. Either player can change teams independently. The host can also open **Change teams → Room settings** to change the next game. Your wins, losses and draws stay with you through lineup and format changes. Leaving or reloading clears the room’s names and series record.

**Connection requirements.** Online play uses [PeerJS Cloud](https://peerjs.com/server/getting-started) to introduce the two browsers. Match traffic uses WebRTC data channels. The host runs the simulation and sends the guest court updates. The link contains a private room key in its URL fragment. Share it only with the intended player. A direct connection can reveal network addresses to the other player. Keep both tabs open. Leaving or refreshing ends the room. To play again after a disconnect, create a fresh invite. Some managed networks or firewalls may prevent a connection.

## Start a game

Choose **Settings → Game → Quick Match difficulty → Legend** to face the cup final AI immediately in 1v1 or 2v2. Classic uses the standard difficulty. Pro, Superstar and Legend match the quarterfinal, semifinal and final. From Pro up, opponents read your defense, close down shooters and may trap the ball in 2v2. All-Star uses 60% of Legend's defensive pressure setting. Superstar and MVP turn it up further. Shot odds and the two-super limit apply equally to both teams. Difficulty changes apply to the next Quick Match or rematch.

- **Quick Match** uses the current lineup. Open **Choose teams**, pick a slot, then swipe, drag, scroll or press ← / → to browse. Click the center card or **Flip for super** to see its effect and timing. **Select** below the card or Space confirms the pick and advances to the next slot. **Play match**, **Practice**, **View draw** and **Ready** also select the highlighted card. Choosing an assigned player swaps slots. Use 1–9 and 0 for the first ten players. Press ← from Volt to reach Silk.
- **Tournament** starts the Rooftop Cup, a three-round knockout. Pick yourself and, in 2v2, your teammate, then choose **View draw** to see the bracket. In 2v2 all twelve players form six teams and the two strongest opposing pairs skip the quarterfinal. In 1v1 eight players enter. Win the quarterfinal, semifinal and final to lift the cup. The other games are played out by the AI, and each result appears on the bracket once you have finished that round. The AI reacts faster and times shots better each round. The Legend final lasts 30 seconds longer.
- **Heat Check**, **Lockdown** and **Lob City** are scored practice modes for shooting, defense and passing. See [Practice modes](#practice-modes).
- **Practice court** gives you unlimited time and returns possession after turnovers. Use R to reset a drill.
- **Courts** can be changed in **Settings → Game** or the host’s **Room settings**. Rooftop Arena, Pacific Pier and Neon Dome have the same basket and court dimensions. Changing courts in a local match pauses play and preserves the score.
- **Settings → Game** offers 30, 60, 90, 120, 180 and 300 seconds of live play. Set the length before starting a match or the first round of a cup. Later changes apply to the next match or cup. Match settings, lineups and cup progress last until you reload or leave the game. The browser saves key bindings, the switching preference and your medals separately when storage is available.

After a basket, the other team starts directly under its own hoop. Bring the ball upcourt or pass ahead. Even a well-timed shot from your own baseline has low odds.

## Winning and medals

A standalone match win or Rooftop Cup championship brings the winning lineup to the podium for an animated medal and trophy presentation. Earlier cup rounds show match highlights as stat badges. Click the medals or open **Playbook → Medals** to see nine collectible awards. Up to two performance medals recognize your team's best plays alongside Winner or Champion. Each eligible win counts once. After every match, both teams' player box scores show points, rebounds, assists, steals, blocks, three-pointers made/attempted and field goals made/attempted. Reduced motion keeps the podium still.

Every match names an MVP using points, rebounds, assists, steals, blocks and missed shots. In the Rooftop Cup, the **Leaderboard** adds the stats from each completed round and ranks all participating players by cumulative impact, including games played and MVP awards. The cup MVP is announced at the end of your run. A final loss presents the opposing champions on the podium. An earlier elimination presents the round winners and the standings from the games played.

## Dribble Rush

Choose **Dribble Rush** and pick a ball handler. **? How to play** shows four lessons with screenshots and your current keys. During a run, **? Rush guide** pauses the action so you can check a move. Supers are disabled throughout the run.

| Waves | Set | Guards on the way to the hoop | Required finish | Starting lives |
| --- | --- | --- | --- | --- |
| 1–2 | First light | One stationary guard per wave | Open layup, then dunk | 3 |
| 3–4 | First light | Two guards who follow you, one at a time | Guarded layup, then open midrange | Keep remaining lives |
| 5–7 | High tide | Four to five guards. Stance, steals, then hands up | Guarded midrange, open three, guarded three | 3 |
| 8 | High tide | Six guards, up to two at a time with backtaps | Guarded dunk | Keep remaining lives |
| 9–11 | After hours | Four or five guards, up to three at once | Guarded midrange, guarded three, then any bucket against two | 3 + banked lives |
| 12 | Inferno | Three glowing elites stay on court with 99 Speed, Jump, Block and Steal | One bucket wins | 5 + banked lives |

- **D D** bursts past a defender, **D D A** crosses over, **D D A S D** steps through, and **W + D** spins. **Shift + S** hesitates. Hold **Shift** to protect the ball and launch a faster move.
- Each defender beaten adds one point. Chain different moves close to the same defender within 1.9 seconds to earn extra points. The progress bar pops for each guard, wave and set.
- Move into the gold zone until it turns mint. Jump with **Space** and shoot with **L** near the peak. For the dunk, jump near the rim and release in the air while facing the basket. The layup lesson keeps the finish soft even at point-blank range.
- A tap outside the zone shows the direction to move. A steal, backtap, missed shot or block costs one life. After a missed shot you retry the same finish. When you run out of lives, the run ends.
- Each made three banks **one extra life for the next set**. Making threes on waves 10 and 11 gives you seven lives for the final. Unused lives reset at set boundaries. The browser keeps a separate best score for this shorter course.
- **R** restarts the run and **Esc** pauses. All movement and shooting controls follow your current bindings.

## Experimental game modes

Choose **Experimental** on the main menu to play Heat Check, Lockdown or Lob City. Each one uses the real match rules, players and AI, keeps its own best score in the browser, and turns supers off. Pick a player in the same picker as Dribble Rush. **R** restarts a run and **Esc** pauses.

### Heat Check · shot timing

You have 45 seconds. Run to the glowing spot, jump with **Space** and release with **L** at the top of the jump.

- Each spot is a rack of five balls. The fifth is the **money ball** and counts double. Spots alternate between midrange and three-point range, and from the fifth rack the spot drifts while you shoot.
- A made shot adds one second and a **perfect** release adds two, up to 60 on the clock.
- **Heat** runs from 0 to 8 and sets the score multiplier from ×1 to ×5. A make adds one heat, a perfect release adds two and a miss removes three.
- From the third rack a defender closes out on you. Pump fake with **S** to get them in the air, then shoot.
- A release away from the spot shows which way to move and does not count as a miss. Dunks are off.

### Lockdown · one-on-one defense

You guard eight scorers, weakest first. Stop each one three times to bring on the next.

- A **steal** or a **block** is worth 3 points. A **defensive rebound** or a 12-second **shot clock** stop is worth 2. Consecutive stops raise a multiplier up to ×4.
- You start with three lives. A basket against you costs one, and each scorer you beat returns one.
- Each new scorer plays one difficulty level higher, up to Legend.
- Hold **Shift** for a defensive stance, **K** for hands up, **L** to swipe at an exposed dribble, and **Space** to block or rebound.

### Lob City · passing and team play

A 2v2 drill with your current teammate. Run twelve called plays. Only baskets scored **off a pass** count.

| Play | What to do |
| --- | --- |
| Any assist | Pass with **K**, and your teammate scores |
| Catch-and-shoot three | Pass to your teammate beyond the arc and tap **L** during the pass |
| Alley-oop | Lob with **W + K** when your teammate cuts, then tap **L** in flight |
| Pick and roll | Call a screen with **E**, use it, then hit the roller |

- Finishing the called play scores a bonus and moves to the next play. Any other assisted basket still scores, and the same play is called again.
- A steal or a 14-second shot clock costs one of three lives. A missed shot only replays the play.
- Every four plays the defenders change to a tougher pair and your lives refill.

## Tactics

Open **Settings → Tactics** or press **Esc → Edit tactics** during a match. Choose a play and press **Done** to return to the pause menu. Your changes take effect when you resume. In local 2v2 you can set tactics for your teammate and the opponents. In local 1v1 you can set the opposing defense. In friend matches and at halftime, each player chooses their own team's 2v2 tactics.

- **Auto** finds space as the play develops.
- **3PT line** keeps the receiver outside the arc. Pass with K, then tap L to call for a shot.
- **Cut to rim** sends the receiver to the hoop. Use W + K then L for an alley-oop.
- **Pick and roll** sends the screener to the rim after contact. Pass with K or lob with W + K.
- **Pick and pop** sends the screener outside the arc after contact. Pass with K and tap L during the pass to call for a three.
- **Random** selects a play each possession. Defense has a separate Random option.

Press **E** to call a screen on any play. Wait for **Pick set** before driving past the pick. Unless you chose Pick and pop, the screener rolls to the rim. A grounded defender loses pursuit briefly on contact, and the other defender switches. A jump or sprint can beat the screen. Hold **Shift** off the ball to set a screen yourself.

**Settings → Tactics → Defense** applies immediately in matches. Choose separately for the opposing AI and your 2v2 teammate. **Stay back** protects the paint. **Half-court press** picks up the ball at midcourt and is the default. **Full-court press** challenges the ball handler from the baseline and can leave room for cuts behind the defense.

**CPU offense** usually runs through the stronger dribbler, who takes the tip and starts with the ball after a basket. With Auto selected, the CPU changes plays between possessions and passes to open cutters and shooters. From Pro up, pressure draws cuts and rolls. Dropping toward the rim invites threes and pops. Pick a specific opponent play to override Auto.

**CPU defense** tracks recent attempts, giving makes more weight. Outside shots draw earlier closeouts at the arc. Repeated finishes at the rim draw help inside. Watch for **Guarding the arc** or **Packing the paint** on the scoreboard. A stalled dribble can draw a **Double team** in 2v2. Pass out while the second defender leaves their assignment. Legend reacts fastest. Rookie sticks to the chosen defense. Opponents remember the first half and start fresh each game.

Timed matches have two equal halves, 30 seconds each by default. Your player is marked **YOU**. In solo matches, attack right in the first half and left in the second. The team that loses the opening tip gets the ball after halftime. The clock pulses during the last five seconds of each half unless your device requests reduced motion. Play freezes for 1.5 seconds before the 2v2 tactics menu opens. It waits for your choice. The short 1v1 break resumes automatically. Score, player stats, charge and remaining super uses carry over. A shot released before the buzzer can still score. Quick Match allows a draw. A tied cup game goes to a new jump ball and the next basket wins.

## Controls

Open **Settings → Controls**, click a primary or alternate key and press its replacement. Letters, numbers, punctuation, arrows, function keys, and Ctrl, Alt or Shift can all be assigned. Assigning a key already used by another action swaps the bindings. Esc cancels an edit and Backspace clears an alternate. Use **Restore defaults** to start over. The game remembers your layout in this browser when local storage is available. In-game prompts, the guide and move sequences use your current keys.

**Switch teammate** is off by default. Enable it under **Settings → Controls** and use **Tab** on offense or defense in 2v2. Click the primary or alternate key in the **Switch teammate** row to rebind it. The ring and **You** marker follow the player you control. Your previous player becomes AI-controlled and keeps the ball if they had it. Use K for a return pass or L to call for their shot. Your team shares the same score and super meter. Each side can switch independently in a friend match. Selection lasts through halftime and resets for a new game.

| Key | On offense | On defense |
| --- | --- | --- |
| A / D or ← / → | Move, double-tap to sprint | Move, double-tap to sprint |
| Space or ↑ | Jump at tip-off or before a shot | Jump for a rebound or block |
| L | Shoot, dunk in the air near the rim or tell your teammate to shoot | Steal a dribble, intercept a pass or swat a rising shot in midair |
| K | Pass or call for the ball in 2v2 | Hold for hands up, jump with Space + K to contest |
| W + K | Lob or call for a lob | Jump with Space and tap L near the receiver |
| S or ↓ | Pump fake | — |
| Shift + S | Hesitate to draw a defender into a jump | — |
| E | Call for a screen in 2v2 | — |
| Shift | Protect the dribble, set an off-ball screen or box out | Hold a defensive stance or box out on a rebound |
| Tab | Switch teammate when enabled | Switch teammate when enabled |
| Z | Use the ball handler’s super | Use an available defensive or rebound super |
| Esc | Pause or resume | Pause or resume |

X also shoots and steals. J also passes or calls for a pass. **Playbook → Player stats** shows all seven ratings, overall, and the live box score.

- **Second jumps** — Tap Space again after you land. A higher Jump rating cuts the wait for a quick second takeoff. The card shows each player’s recovery time. Taps during that first landing delay are queued. A second leap within 0.62 seconds of landing triggers a 0.52-second rest. Airborne taps have no effect.
- **Hesitation** — Press Shift + S with the ball. A nearby CPU defender is more likely to jump than on a regular S pump fake. Drive or shoot after they bite. Disciplined defenders may stay down.
- **Shooting** — Tap L near the peak of a jump for the best odds. A meter beside your shooter rises with the jump, and the gold band at the top marks a perfect release. Each release is called **Early**, **Late**, **Good** or **Perfect**. A standing shot can still go in. If you land with the ball, you shoot automatically. Shots from beyond the arc count for three. The ball can bank off the glass or bounce around the rim before falling in or out. A shot released before the buzzer stays live until it drops or misses.
- **Passing** — K passes to your teammate. Tap L during a pass for a catch-and-shoot. To intercept, get close to the receiver and tap L just before the catch. Standing on the receiver or raising your hands alone lets the pass through.
- **Alley-oops** — Look for **OOP · W + K** near the rim. Lob with W + K, then tap L in flight so your teammate jumps for the catch and dunk. A defender can jump and swipe at the lob or try to block the finish.
- **Protect the ball** — Hold Shift to dribble behind your body at about half speed. Close defenders with a strong steal rating can still take it. Double-tap a direction to burst into a sprint. Starting a move while protected or within 0.24 seconds of letting go gives you 12% more speed, a longer combo window and faster recovery. Skill moves work with or without protection.
- **Steals** — Tap L when the dribble is exposed. Reach, position, timing and both players' ratings affect the result. A swipe lasts about a third of a second. You can move and defend as soon as it ends, then tap again for another attempt. A successful strip stuns the dribbler for half a second. An interception leaves both opponents free to defend. After a takeaway or rebound, stop tapping L briefly to unlock shooting.
- **Rim defense** — Get between the driver and the front of the rim. Use Space + K to contest near release or Space + L to swat a rising shot. Taking off under or behind the rim prevents a contest or block, even if you drift forward. A descending shot or a ball bouncing on the rim is safe from ordinary swats. Dunk blocks depend on timing, height and both players' ratings. Either team can recover a blocked ball.
- **Boxing out** — Hold Shift beside a grounded opponent after a shot or block. **BOX OUT** indicates you are keeping them from moving or getting the rebound. Press A or D toward the opponent while holding Shift to push them away. Airborne players cannot be pushed. Jump to grab the board yourself. AI players can shoot or dunk on the way down after grabbing an offensive rebound.

## Charging and using supers

Both teams start each game at **0/10**. Earn 10 charge for each use. The gold segments show charge and the two dots show how many uses are left this match. The meter stays full until you spend it. Unavailable moves never spend charge. Each team has a two-use limit, including overtime. Charge carries over at halftime and resets in a new match.

| Play | Charge |
| --- | --- |
| Layup or other regular two | +1 |
| Dunk, alley-oop or regular three | +2 |
| Three released within two seconds of a crossover, spin, step-through or burst past a planted defender | +3 |
| Assist, steal, interception, block or defensive rebound | +1 each |
| Score on the same possession as a steal or interception | +1 extra |

Bonuses stack. A steal, pass and assisted three earn 5 charge as a team. Supers cannot refill the meter by scoring, stealing, blocking or rebounding directly. You can still earn charge for follow-up plays.

Press **Z** when the prompt shows an available move. On offense the ball handler activates their signature, including your teammate after a pass. On defense, Z uses the first eligible defender, starting with your player. Watch the prompt as the ball changes hands.

| Player | Super | When to use it |
| --- | --- | --- |
| Volt | Lightning | Move up from the baseline, then fire a long-range shot through normal blocks. |
| Blaze | Meteor Jam | Cross midcourt and fly to the hoop. A timed swat or Rim Lock can stop you. |
| Jet | Flash Swipe | Close in on a grounded dribbler to dash in and steal. Fakes, jumps and skill moves protect the ball. |
| Onyx | Rim Lock | Protect your hoop for four seconds. The next attempt to reach it bounces out, including super shots and dunks. |
| Sunny | Solar Link | Pass to a teammate in scoring range for an automatic attempt. The pass cannot be intercepted. In 1v1, cross midcourt and lob to yourself for a dunk. |
| Echo | Skywalk | From the attacking half, float past defenders for a two-point sky hook. |
| Frost | Blizzard | Slow defenders, protect your dribble and boost your shot accuracy for four seconds. |
| Ruby | Ruby Step | Step back from inside the arc for a three. A well-timed block can stop it. |
| Vex | Tempest | Snatch an ordinary shot or pass in flight. Dunks and opposing supers are immune. |
| Atlas | Gravity | Secure a loose ball. A close offensive rebound leads to a putback, otherwise you get two seconds of protection. Press Z during a shot to arm the move. A made basket costs no charge. |
| Silk | Ghost Step | Activate with the ball outside the paint. A triple crossover opens a lane. Chain moves without cooldown and resist swipes for 1.8 seconds. Time your own finish. |
| Nova | Supernova | Activate inside your shooting range. For five seconds your jumper clears every block and contest. A well-timed release cannot miss and scores one extra point. A mistimed one is an ordinary shot. |

## Skill moves

Open **Playbook → How to play** for a live demonstration, or choose **Skill moves** in the footer to jump directly to combinations. Select any action to replay it. The keycaps light up in sequence and follow your primary bindings. Use the arrows above the model to try another player. The preview runs separately from the match.

The **Dribble** rating sets how long you can wait between taps, how quickly you can sprint again and how long you stay protected after a move. It also helps resist a swipe while shielding. Atlas has 0.34 seconds between taps. Silk has 0.47 seconds, 99 Dribble and the highest overall rating at 86. A protected start adds 0.16 seconds. Swap A and D to mirror a combination.

- **D D A** — sprint forward, then cross back.
- **D D A S D** — cross back, fake, then step through the defense.
- **W + A or D** — spin past a guard in that direction.
- **A + Space, then L** — shoot while drifting away from the right basket for a fadeaway. Use D after halftime.

## Files

- **game.js** contains the roster, controls, match rules, movement, physics and scoring. An optional `tall` value on a roster entry scales that player's body on court. Nova uses 1.12. To add a player, append a new roster entry, add its source and head rectangle to **optimize.cjs**, and choose a power key or define a signature in **powers.js**. Give the player a Dribble rating and register their art in the encoder and **ui.js**, then run `node optimize.cjs`. The original sheets pair an even frame on the left with an odd frame on the right. Silk uses a single card. Players without their own card use the in-game portrait.
- **powers.js** handles the team meter, signature conditions, activations and AI timing. **icons.js** defines the inline SVG icons.
- **ai.js** handles adaptive coverage, defensive assignments, passing lanes, off-ball cuts, shot selection and rebound targets.
- **art.js** draws the court, player poses, ball, net and scoreboard. [ART.md](ART.md) documents the artwork. The game combines static portrait sheets with animated bodies drawn on the canvas.
- **assets/** contains the delivery images. Embedded previews appear while the first court, faceoff and roster load. Card sheets follow the carousel, and another full court loads only when selected. A match waits for the active court and portraits before starting its clock.
- **celebration.js** draws the winning lineup, podium and confetti, ranks highlights and keeps medal counts in browser storage.
- **controls.js** stores physical key bindings and translates them into match actions.
- **showcase.js** plays the interactive move guide using the same player and ball renderer as the court. **challenge.js** runs the Dribble Rush waves, guard formations, life pools and court effects. **drills.js** runs Heat Check, Lockdown and Lob City on top of the match simulation. Each mode is one entry in its `drills` table.
- **wire.js** handles WebSocket signaling, invitation verification and native WebRTC channels. **online.js** coordinates room membership, ready states and pauses. **sync.js** sends snapshots from the host and smooths player and ball positions for the guest.
- **ui.js**, **index.html** and **style.css** handle the menus, tournament draw, settings and browser interaction.

## Local checks

For online performance troubleshooting, play for at least two seconds and run `await rimRushNetworkStats()` in each player's browser console. FPS and max frame gap measure local rendering; snapshot rate and packet gap measure guest update arrival, skipped sends indicate host channel backpressure, and RTT/candidate types show the connection (a `relay` candidate means TURN). Samples cover the last two seconds of play and contain no addresses or player inputs. Low FPS even with steady snapshots suggests a local rendering/device issue; healthy FPS with large packet gaps or RTT suggests network jitter or latency. Read these together, not as definitive packet-loss measurements.

The game itself needs only a browser. For development, run these optional checks from this folder with Node available.

| Command | Coverage |
| --- | --- |
| `node check.cjs` | Controls, move previews, screens, jump recovery, settings, matches, the cup bracket, medals, Dribble Rush, the three practice modes, release grading and rendering. Updates preview.png. Add a scene name such as `heat`, `lock`, `lob`, `cup`, `cupSemi` or `supernova` to write `review-<scene>.png` for a visual check. |
| `node check.cjs test --review` | Runs the same browser checks and saves a local review image without updating preview.png. |
| `node gameplay.cjs` | Steal timing, recovery, interceptions, screen routes, CPU decisions, legal blocks and buzzer-beating rim bounces at both baskets. |
| `node speed.cjs` | Measures cold startup, court changes, card loading and frame pacing. Simulates delayed and failed assets on a loopback server. Add `--live` for the public load and menu checks. |
| `node optimize.cjs` | Rebuilds local delivery images and previews from the original PNG files using Chrome or Edge. No install needed. `node optimize.cjs roster` repacks only the head sheet and a new single-player card. |
| `node rush-guide.cjs` | Captures the four illustrated tutorial steps from the running game. |
| `node gestures.cjs` | Native mouse drag, emulated touchscreen swipe, keyboard swap, saved controls, Tab switching, card flips, selection, practice and pause in a clean local browser. |
| `node network.cjs` | Deterministic snapshot burst, out-of-order, interpolation, phase-reset and backpressure checks. |
| `node online.cjs` | Two separate Chrome profiles using real signaling and WebRTC. Covers both team sizes, guest inputs, pauses, halftime, controlled end scores, rematches and exit. Requires internet access. |
| `node online.cjs --local --series` | Two local browser profiles exchange invite signals offline and play over WebRTC. Checks host changes after copying a link, usernames, matching jerseys, custom switching, independent lineup changes, series results and room cleanup. Omit `--local` to use public signaling. |
| `node online.cjs --full` | Plays both online formats through two real 15-second halves using keyboard events. Compares both box scores. Add `--live` to use the published game. Add `--lag` to simulate 65 ms of extra delay each way, or `--jitter` to simulate reordered, delayed and dropped court snapshots (usable with `--local`). |
| `node powers.cjs` | Both halves and team sizes, twelve signature moves, charge rules, counters and steal recovery. |
| `node balance.cjs 2` | Seeded round robins with and without supers. Reports relative performance and how often each player uses a super. |
| `node spacing.cjs` | Off-ball spacing drills across the roster. |
| `node scrimmage.cjs 144` | Repeatable mixed 1v1 and 2v2 games with movement, steals, passes, blocks and rebounds. |
| `node difficulty.cjs 32` | Compares Rookie through Legend on identical rosters and clocks. Reports pressure, passing and ball-handler time across 32 games per team size and level. |

The browser checks use Chrome or Edge at the standard Windows paths and remove their temporary profile from this folder afterward. On another system, set the `CHROME_PATH` environment variable to a Chrome, Chromium or Edge binary. The cup progression checks control the end scores to cover wins, elimination and overtime. The difficulty and balance simulations use AI on both sides. The balance comparison counts each draw as half a win and runs a second game from the same starting seed with both teams’ supers disabled.
