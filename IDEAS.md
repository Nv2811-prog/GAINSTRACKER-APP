# IDEAS.md: the idea bank

Nothing gets lost here. Status: **chosen** (user picked it 2026-12-26), **new** (added in the second brainstorm), **later** (good, not now), **no** (user did not pick it, do not build unasked).
Confidence labels used in the app: *Measured* (a real number), *Estimate* (right direction, uncertain number), *Hint* (a pattern, never proof).

## Principle (user, 2026-12-26)
A feature you have to look for does not get used. Every idea needs (1) a live visual tile, (2) a moment where it shows up by itself, (3) a NEW mark until opened.

## 1 · Chosen from the first 48 (all built 2026-12-26, on branch `feat/lab`, not published yet)
| # | Idea | Where it shows up |
|---|---|---|
| 1 | Rest panel: one question in the rest, only when the answer is used | Workout dock |
| 3 | Hold the check mark: half reps, help, cheat, pain | Workout, every set |
| 4 | Start set: length of the set, true rest | Workout dock |
| 6 | Live cockpit: the body fills up set by set, time left | Top of the workout |
| 8 | Smart rest: what short rest costs you, the timer sets itself | Workout dock, Lab |
| 9 | Truth set: is your RIR honest | Workout suggestion, Lab |
| 11 | Pain map | Rest panel, Suit layer, Lab |
| 13 | Pulse per set (Garmin activity file) | Lab report, Lab |
| 15 | Lab report after a workout | Finish, Home after training, workout log |
| 16 | Timeline of the workout | Lab report |
| 17 | Why did it go like that | Lab report |
| 18 | Replay: the body lights up set by set | Lab report |
| 19 | Morning answer: soreness, own recovery time | Home in the morning, Lab |
| 20 | Your volume curve per muscle | Lab |
| 24 | How often is the app right | Lab |
| 25 | How well does the app know you | Lab hero, Home |
| 26 | Connections map | Lab |
| 27 | Body composition as a range | Lab, Suit |
| 28 | Photo template (ghost of last photo) | Suit photos |
| 29 | Fast food: barcode and fixed meals | Fuel |
| 30 | Your real calorie need | Fuel, Lab |
| 35 | Self-adjusting plan | Finish, Mission |
| 36 | Blocks with a final test, no deload | Mission |
| 37 | Weekly meeting with Alfred | Home Sunday, Mission |
| 38 | "Why?" on every piece of advice | Everywhere |
| 40 | Instrument look | Lab, reports |
| 41 | The body as the way in, with layers | Suit |
| 42 | Home follows the day | Home |
| 43 | New this month | Home, NEW marks |
| 44 | Your month in five pages | Home first week, Review |
| 46 | Digital body | Lab, Suit |
| 47 | Race yourself | Workout cockpit |

## 2 · New ideas, built in this wave
| Idea | What it gives |
|---|---|
| **Strength forecast** | A seven day outlook like the weather: when is each muscle ready, which day is your strongest |
| **Lift against lift** | Any two lifts side by side: joints, muscle parts, stretch, load, your own results. Born from "full range rows or Kelso shrugs?" |
| **Set odds** | "72% for 8 reps" on the next set, from your own history, and it is checked afterwards |
| **Big clock** | Rest timer readable from two metres, with the next set under it |
| **Discovery of the day** | One true, surprising thing found in your own numbers, only when the difference is clear |
| **Iron print** | Your whole year as one picture: every workout is a spoke. Save it as a wallpaper |

## 3 · List two: ideas 49 to 75 (the user picked 2026-12-26)
**Chosen and built (wave 14):** 54, 55, 56, 57, 58, 60, 61, 62, 63, 66, 67, 68, 69, 70, 71, 72, 73 (he wrote 72 twice; 71 is my reading of it). The wild ones (69-73) also come every month, with his own progress photos in them.
**Not chosen (do not build unasked):** 49, 50, 51, 52, 53, 59, 64, 65, 74, 75.

Measured = straight from the log. Estimate = calculated. Hint = a pattern, not proof.

**Faster in the gym**
- **49 Whole screen is the button**: tap anywhere = Start set / Done, swipe up or down = one rep more or less.
- **50 Starting weight on a new machine** (Estimate): weight and range from related lifts, corrected after the first set. Today: "Your first time here".
- **51 Taken** (Estimate): one tap gives the best replacement with the weight set. "Do later tonight" and Swap exist without a weight. Needs 50.
- **52 Machine passport**: photo of the machine with seat, pads and grip drawn on it. Setup per gym exists as text.
- **53 Quiet hour** (Hint): learns from rests and "do later" taps when the gym is slow.

**When life gets in the way**
- **54 Busy week** (Estimate): tick the days you can train, the app picks the workouts that matter most and shows the sets each muscle misses. Never a lighter week.
- **55 Travel mode**: tonight's plan rebuilt for a hotel gym or no equipment, records kept apart.
- **56 What does a break cost?** (Estimate): before a holiday, a range for the loss and the way back.
- **57 Partner night**: two phones, one shared rest clock, alternating sets.

**The Lab**
- **58 Road to a goal** (Estimate): a weight and a date become a path, every workout shows ahead or behind. Oracle only forecasts, Contracts only track.
- **59 Plan against plan** (Estimate): two splits through your own volume curve and recovery times.
- **60 The recipe** (Hint): the weeks a lift or muscle grew most, and what was different in them.
- **61 Weak link finder** (Hint): which small muscle holds the big lift back.
- **62 The price of the order** (Hint): what a lift loses by coming late in the workout.

**Body and recovery**
- **63 Body forecast** (Estimate): slide a finger through the next 7 days and see each muscle become ready.
- **64 Joint odometer** (Estimate): kilos through each joint this month against your normal.
- **65 Calm between sets** (Measured, needs a pulse source): how far the pulse drops in the rest, with a breathing circle.
- **66 Meal memory** (Hint): what you ate before your ten best workouts.

**Alfred**
- **67 Alfred remembers**: facts you tell him, in a list you can see and delete. Today he only keeps the conversation.
- **68 Question of the week**: one question about the thing the app is least sure of.

**The wild ones**
- **69 Your body in six months** (Estimate): the Digital body forward in time, always a range, never a promise.
- **70 The year as a film**: 30 seconds with body, photos and records.
- **71 Season map** (Measured): twelve months as a landscape.
- **72 Sound compass**: a soft tone at the pace of your best reps.
- **73 Yearbook**: a PDF of the year, ready to print.

**Needs a one-time setup (the relay in `bridge/`)**
- **74 Message when the body is ready**: at most one a day. Push on iPhone needs a server, the Home Screen app and a yes from a tap.
- **75 A copy that looks after itself**: encrypted backup outside the phone. Safety copies today sit in IndexedDB on the same phone.

Left out because they repeat ideas he did not choose: doctor and coach page (39), sleep experiment (21), two-minute check (22). Ghost of a year ago is covered by Race yourself.

## 4 · Not chosen (do not build unasked)
2 focus lift · 5 say it out loud · 7 form of the day · 10 exercise score · 12 phone on the weight stack · 14 technique camera · 21 experiments on yourself · 22 test day · 23 left against right · 31 blood tests · 32 health board · 33 something is coming · 34 injury course · 39 report for professionals · 45 yearly lab visit · 48 a real iPhone app

## Hard limits
- Needs a doctor or a lab: hormones, blood values, diagnoses, exact muscle growth.
- A web app cannot: show a lock screen timer, read Apple Health, talk to Bluetooth sensors.
