// Everything said on the radio. It is only ever read, so lines are short.
// One entry = one conversation: "who: text | who: text". Everyone in it has to be out there for it to be picked.
// Ours:   O Captain Sorrel   J Moth   B Kettle   R Vane   w, v two different wingmen, whoever is free   H the bridge of the Hearth   L pilots of our other squadrons   T the Marigold   Q Jessamy Rake, once she is on our side
// Theirs: E, F two different Dominion pilots   D, G two different raiders   C Dominion Control   A Admiral Crane   S the big ship in front of you   K crews of depots and sentry guns   X the courier   M Vesper
// {E} {F} {D} {G} {w} {v} = call sign, {jet} = your ship, {n} = how many you have shot down, {foe} = the kind of fighter, {ship} = the kind of big ship
const T = {
  // ---------------------------------------------------------------- the start of a battle
  open_dogfight: `
O: Candle flight, Sorrel. Dominion fighters ahead. You are clear to engage. | J: Finally. My feet were getting cold.
O: Fighters, all of them for us. Clear the sky, Candle. | R: Vane copies. | B: Kettle copies. Moth's already gone, isn't she? | J: Moth copies.
C: All squadrons, four Lantern fighters inbound. | E: Only four? | C: Do not say it like that. You always say it like that.
O: A patrol, and it's between us and the way home. | w: Then it's in the wrong place.
O: They want this patch of nothing. They can't have it. | B: I'm rather fond of this patch of nothing.
E: Lantern ships. I see their little lights. | F: Then put them out. | O: Weapons free, Candle.`,
  open_raiders: `
O: Raiders, and they've brought their living room. | B: Is that a ship or a pile? | O: Both.
D: Look at that! Shiny ships! I want the shiny one! | G: You had the last shiny one! | D: I crashed the last shiny one!
O: Clan fighters around an old hulk. Half of it still works. | R: Which half? | O: The half with the guns.
G: Who brought lantern folk to our door? | D: They followed the smell of your cooking, Nan.
O: These raiders don't answer to the Rake. They don't answer to anyone. | w: They'll answer to us.
D: Everybody up! We've got guests! | G: Did we invite guests? | D: We never invite guests!`,
  open_frigate: `
O: Dominion frigate, dead ahead. Shield, engines, reactor. In that order. | J: Every time you say it like it's a recipe.
O: One frigate, very sure of itself. Fix that. | R: Shield first, Spark. Nothing gets through until it's down.
S: Four small contacts. | C: Lantern Fleet. Treat them as large ones.
O: That frigate has shut this road for a week. | B: Then it's had a nice long rest.
S: Gun crews to your stations. | S: For four fighters? | S: To your stations!
O: Its dome is up and it's awake. Go in low along the hull. | w: Close enough to read the serial numbers.`,
  open_blockade: `
O: Corvettes, parked right across the road. Tow them. | B: With what? | O: With torpedoes, Kettle.
S: This lane is closed by order of the Dominion. | J: Do they take complaints? | S: They do not.
O: Two of them. They cover each other, so pick one and finish it. | R: Understood. One at a time.
O: There are grain ships waiting behind you. They'd like to go home. | w: Then let's open the gate.
S: Unknown fighters, turn back. | B: Unknown? I'm wounded. | S: Turn back, please. | J: They said please!`,
  open_carrier: `
O: Carrier. The front door's open, and so is the back. | J: I still can't believe we do this on purpose.
O: Every fighter you've met this week came out of that ship. | R: Then we stop meeting them.
S: Deck crew, prepare to launch. | S: The deck is a little busy, sir. | S: Busy with what?
O: Domes first, then through the front door. Don't scratch the paint. | B: Theirs or ours? | O: Ours.
C: Protect the carrier at all costs. | E: All costs? Who's paying? | C: You are, {E}.`,
  open_raid: `
O: They're asleep. Burn the depots before somebody makes coffee. | B: Criminal. Waking people before coffee.
K: Quiet night. | K: You always say that right before something happens.
O: Fuel depots, all between the docks. Go in fast, go in low. | w: There's no low in space, Captain. | O: Go in lower.
O: Once the first one burns, they'll scramble everything. | R: Then the first one had better be quick.
K: Dock control, I have lights. Little ones. Coming fast. | K: Shooting stars? | K: Shooting, yes.`,
  open_escort: `
T: Marigold here! Slow, old and full of sunshine. | O: Stay with her, Candle. She's worth ten of us.
T: I've got lamp cores, soup and a cat. Protect them in that order. | J: The cat should be first. | T: The cat agrees.
O: The Marigold needs one clean minute to jump. | B: We'll get her a dirty one.
C: The freighter is the only target. Ignore the rest. | E: The rest are shooting at us! | C: Ignore them harder.
T: My jump drive is warming up. It's not a morning person. | R: Take your time. We'll be here.`,
  open_defend: `
H: Hearth bridge. Torpedoes away, theirs, all pointed at us. | O: You heard them, Candle. I live here.
O: Shoot down the torpedoes. The fighters can wait. | J: Do the fighters know that?
C: First salvo is running. | S: Range is good. Let's see if she floats. | H: Ships don't float out here! | S: Then we shall see less.
O: Fly out and meet them. If you see one from my window, it's too late. | w: We'll keep your window clear.
H: Point defence is ready, but it's older than I am. | B: So is my ship. We'll manage.`,
  open_hold: `
O: Help is coming. Until it does, you are the help. | R: How long? | O: Longer than I'd like.
C: Send the first group. Then the next one. | E: And if they win? | C: Then the next one.
O: They're sending everything. Hold here, Candle. | J: We hold. | B: We hold. Can we also complain?
O: You don't have to win this. You have to still be here at the end. | w: That's my favourite way to win.
L: Candle, Torch squadron. We're two minutes out. | J: Two real minutes, or two Torch minutes? | L: Hold on, all right?`,
  open_chase: `
O: Courier, running for the jump point with the Admiral's letters. | J: I love reading other people's letters.
X: Control, someone is behind me. | C: Your escort is behind you. | X: Someone behind my escort!
O: If it jumps, they know every light we have left. | R: It won't jump.
O: It's fast and it won't turn to fight. Full throttle. | w: Say no more.
X: I'm carrying the Admiral's mail and nobody is stopping me. | B: That's my favourite kind of nobody.`,
  open_ace: `
O: One of those ships flies better than the rest. | R: Vesper's old squadron. Don't give them a straight line.
M: I heard you were good, Spark. I came to check. | J: She came all this way for you. That's almost sweet.
O: An ace, with escorts. Clear the escorts, or you'll never get a clean shot. | w: On it.
C: The Admiral has sent someone special. | E: So we can go home? | C: No.`,
  open_final: `
O: This is it. Everything they have left, in one place. | B: That's very tidy of them. | O: Go make a mess, Candle.
O: Seven jumps, and here we are. Whatever happens, I'm proud of you. | J: Don't say it like that! | O: Then win, and I'll say it better.
A: Captain Sorrel. You brought four fighters to a war. | O: I brought these four fighters, Admiral.
H: Hearth to all ships. Leave the lights on tonight. | L: Torch is with you. | L: Flare is with you.
C: They came. They actually came. | A: Of course they came. Burn them.`,
  // ---------------------------------------------------------------- the next stage
  stage_air: `
O: More fighters. Same as before, only angrier.
C: Second group, go. | E: What happened to the first group? | C: Go!
w: Here comes the next lot.
O: They're not done. Neither are we.
R: New contacts. Spread out, and don't let them pair up.`,
  stage_ship: `
O: Now the big one. Shield, engines, reactor.
O: All right, the road's clear. Take that ship apart.
S: Where is our escort? | C: That was your escort.
B: So we just fly at the enormous thing? | R: Along it. Never at it.
J: It gets bigger every time I look. | R: That's called getting closer.`,
  stage_ace: `
O: There's the ace. Everyone else is noise.
M: Enough practice. Let's fly.
R: Watch how they turn, Spark. They always break the same way.`,
  // ---------------------------------------------------------------- shooting things down
  kill: `
O: That's a kill. Next.
O: Good shooting, Spark.
O: That's {n}. Keep going.
O: One less light on my map. The bad kind.
w: Nice shot, Spark!
w: Got them! Clean hit!
w: That's how you do it.
J: Save some for me!
J: Okay, that was pretty. | B: You never say that about mine. | J: Yours aren't pretty.
J: I had that one lined up! | R: No, you didn't.
B: And down they go. Up? Which way is down?
B: Somebody's having a bad day.
B: That one's going to leave a stain on the stars.
R: Good. Next one.
R: Clean. Don't stop to admire it.
R: You saw the gap before they did. Keep doing that.
E: I'm hit! I'm hit!
E: Fire, fire! I'm getting out!
E: Controls are gone! Ejecting!
E: Not like this...
E: Write that it was engine trouble!
E: Where did that come from?
E: It's behind me! Get it off! Get it...
E: I just had this one cleaned...
F: {E} is down! | C: Say again? | F: {E} is gone!
F: They got {E}! | C: Close the gap. Keep fighting.
F: Did {E} get out? | C: I see a pod. Keep flying.
C: {E}, respond. {E}? | F: Stop calling. I watched it happen.
E: That {jet}... who is flying that thing?
F: Watch the {jet}! It just took {E}!
C: We have lost another {foe}. | F: We noticed!
C: {E} is off the board. | F: They're people, Control. | C: They're forms, {F}. So many forms.
L: Saw that from here. Lovely.
L: Candle's putting on a show again.`,
  killclan: `
D: Oh, that's not fixable. That is NOT fixable!
D: My ship! I stole that fair and square!
D: Bailing out! Somebody catch me!
D: Tell Nan I died rich! | G: You didn't, though!
G: They got {D}! | G: Good. {D} owed me money. | G: Wait. Now who pays me?
G: {D}'s out! | G: Dibs on their boots!
D: I'm not crying, my eyes are on fire!
G: Bits of {D} just went past my window! | D: I'm fine! That was mostly ship!
B: That one was held together with tape. | J: It was MOSTLY tape.
w: One raider less.
O: Good. The next cargo ship gets home.
R: They fly like they've nothing to lose. Use that.`,
  streak: `
O: That's {n} now. Spark is on a roll. | J: Somebody take away their keys!
F: They're picking us off! | C: Stay calm. | F: You come out here and stay calm!
J: How are you doing that? | R: Practice. You should try it.
F: It's one ship! How is it one ship?
B: Did anyone see that? Tell me someone saw that!
C: Who is that pilot? | F: Candle lead. They call them Spark.
F: Break off, break off! That thing is a monster!
O: I'm running out of dots to track, Spark. Don't stop.
F: I want to go home. | C: Hold your position. | F: I want to go home!
w: I've stopped counting. | J: I haven't. I'm furious.
L: Is that one pilot doing all that? | O: That's my newest one. | L: Your NEWEST?
G: New plan! | G: What's the plan? | G: Not this!`,
  part: `
O: Turret down. That side's a little quieter.
O: Good hit. Keep taking pieces off it.
S: We've lost a gun! | S: Which one? | S: The one that isn't there any more!
S: Hull breach, port side! Seal it!
S: Damage teams to... everywhere. Damage teams to everywhere.
B: Something important just fell off it.
B: Can I keep that piece? | R: No.
J: It's coming apart! Keep going!
R: One less gun looking at us.
R: Stay close to the hull. They can't aim at their own feet.
w: Good hit! Again!
S: They're too close to shoot at! | S: Shoot at them anyway!
L: You're making holes, Candle. We'll make them bigger.`,
  killtorp: `
O: Torpedo down.
O: One less. Keep at them.
H: That one had our name on it. Thank you.
H: Splash one! Do we say splash out here? | O: We do today.
J: Got it! Did I get it? | R: Spark got it. | J: We got it!
S: Torpedo lost. | S: Lost where? | S: In small pieces, sir.
B: That's a very expensive firework.`,
  killpod: `
O: Depot burning. That'll wake them up.
B: Oh, that's a big one. I felt that in my teeth.
K: The depot! The whole depot! | K: Which one? | K: Pick one!
K: Fire on dock four! | K: What's on dock five? | K: More fire!
J: Beautiful. Horrible. Beautiful.
K: Who parked the fuel next to the fuel?
R: Next one. Don't fly through the flames.
w: That lit up half the yard.`,
  killsite: `
O: That gun's quiet.
R: Good. Now we can breathe on that side.
K: Sentry is down! We're blind over here!
w: One gun less.
B: It was looking right at me. Rude.
K: That gun cost more than my house!
J: Mine! It was going to be mine.
K: Bring the spare gun! | K: That WAS the spare gun!`,
  killace: `
O: You did it. Spark, you actually did it.
R: I've seen three people beat a pilot like that. Two of them were lucky.
J: You beat an ace! An ACE! | B: Moth, breathe.
F: They got the ace! | C: Impossible. | F: I'm looking at it, Control!
M: Well flown. I mean it. | R: She does mean it.
L: Torch to Candle. We all saw that. We're all telling people.`,
  longshot: `
R: From that far? All right. I'm impressed.
J: You can't even SEE it from there!
B: I need glasses. And your targeting computer.
O: Hit, from the other end of the battle. Remarkable.
F: Where's it coming from? | C: Far away. | F: How far? | C: Very.
w: That shot had time to have a birthday.`,
  closekill: `
J: I could see the paint on it! | B: You've got the paint on YOU.
R: Close. A little too close.
O: Next time, leave room for a sheet of paper between you.
E: They're right on top of m...
B: Did you shoot it or bite it?
w: You flew right through the fireball!`,
  wing: `
w: Got one! Did you see? Somebody say they saw!
w: That's one for me.
w: Target down. Back to you, Spark.
J: Mine! That was mine! Write it down! | O: Written down, Moth.
B: I hit something! | R: You hit the right something. Well done.
R: One down. No fuss.
J: That's two today. | B: The first one was a rock. | J: It was a hostile rock.
E: It's the other one that got me! Not even the good o...
w: I owe that one a drink. It turned right into my guns.
B: They ran into my lasers. I'm counting it.
F: The wingmen can shoot too?! | C: All of them can shoot, {F}. That is the problem.`,
  // ---------------------------------------------------------------- big ships
  shielddown: `
O: Its shield is down! Now everything hurts it!
S: Shield's gone! | S: Get it back! | S: With what?
R: Shield's gone. Engines and bridge next.
J: The bubble popped!
H: Hearth sees it. Her shield is down. Go, Candle!
w: Shield down! All yours!
L: No more shield! All squadrons, that {ship} is open!`,
  core: `
O: The reactor is open! Hit it with everything!
R: There's the reactor. One good run, Spark.
S: The reactor shutters won't close! | S: Close them by hand! | S: You close them by hand!
J: Glowing bit! Shoot the glowing bit!
H: Heat's pouring out of that {ship}. That's the reactor!
B: It's showing us its belly. Go on, tickle it.
S: Keep them away from the reactor! Every gun! Every gun!`,
  dying: `
O: She's breaking up! Get clear, all of you!
S: All hands, this is the bridge. Abandon ship. Thank you all.
S: Get to the pods! Leave the paperwork!
R: It's going. Give it room.
J: It's coming apart! It's actually coming apart!
B: Big bang in three, two... I'm guessing. Just fly!
H: Her reactor's going critical. Turn away, Candle!`,
  getout: `
O: The carrier's going! If you're inside, GET OUT!
R: Straight through the far door, Spark. Don't slow down.
J: Out, out, out! It's burning behind you!
S: Fire on the flight deck! | S: Which part? | S: The deck part!
B: Now would be a wonderful time to leave.`,
  shipdown: `
O: {ship} destroyed. I repeat, {ship} destroyed.
H: The whole bridge is cheering. Even the cook.
J: It broke in half! It broke IN HALF!
B: And that's why you don't park here.
A: Report. | C: We lost the {ship}, Admiral. | A: To what? | C: To four fighters.
R: That was a crew of hundreds. Let the pods go.
L: Did Candle just do that? | L: Candle just did that.
w: Look at it burn. You can see it from Halden.
O: One less shadow in the sky. Thank you, Spark.`,
  // ---------------------------------------------------------------- how it is going
  more: `
O: More fighters coming in from {side}!
C: Reinforcements, go. | E: On our way.
w: New ones, from {side}!
O: Contacts from {side}. They're not giving up.
D: Did you start without us? | G: You were late! | D: We were parking!
J: More of them! From {side}! | B: Tell them we're full.
F: Coming to help! | E: You might not want to.`,
  scramble: `
K: Alarm! Everyone up! Get those fighters out!
O: They're awake. Fighters launching from the docks.
B: Good morning, everyone!
K: Where are my boots? | K: Fly without boots!
R: They're scrambling. Finish the depots, quickly.`,
  nearly: `
O: Almost there. A few more seconds.
T: Drive's nearly hot. Nearly... nearly...
H: Ten seconds, Candle. You can do ten seconds.
L: Torch squadron, on final approach. Hold on!
C: Finish it now! They're about to get away with it!
J: Come on, come on, come on...`,
  torps: `
O: Torpedoes! New group, coming in!
H: Launch detected. They're coming for us again.
S: Torpedoes away.
O: Next salvo. Go and meet them, Candle.
C: Second wave, fire. | S: Firing. Give my regards to the Captain.
w: I see their trails. Follow me. No, wait, I'll follow you.`,
  homehit: `
H: We're hit! Hull's holding, but don't let that happen again!
O: That one got through. I'm still here. Somebody pour me a new coffee.
H: Fire on deck six! We have it, we have it. Go!
S: Hit on the cruiser. | A: Again.`,
  hunter: `
M: There you are, Spark. I've been looking for you.
O: New contact, very fast. Spark, it's coming for you and nobody else.
C: The Admiral's hunter is here. Stay out of its way. | E: Gladly.
R: That's Vesper's ship. Don't chase it. Make it come to you.`,
  friend_70: `
T: Something just fell off me. I think it was a spare something.
T: They're scratching my paint! That paint is older than you are!
O: The Marigold is taking hits. Get those fighters off her.
T: Ow! I felt that, and so did the cat!`,
  friend_40: `
T: I'm on fire a bit. Just a bit. | O: Candle, get back to her!
T: Two engines left. I only need one. I'd rather have two.
O: She can't take much more! Hit the ones that are chasing her!
T: Soup's everywhere! And I don't mean the soup!`,
  friend_20: `
T: I don't want to be a bother, but I'm falling apart!
O: The Marigold's nearly gone! Everyone, on her, now!
T: Tell my cat... no, never mind, she's right here. HELP!`,
  // ---------------------------------------------------------------- you
  missile: `
O: Missile! Break, Spark, break!
w: Missile on you! Decoys!
E: Missile away. Goodbye, little light.
E: Locked. Launching.
R: It's on your tail. Turn hard, and turn late.
J: Missile, missile, missile! Yours! Not mine! Yours!
F: Good lock. It's gone.
O: Missile behind you. Don't fly straight!`,
  low: `
O: You're badly hit. Keep moving until the shield comes back.
R: You're burning, Spark. Get out of the fight for a moment.
C: Candle lead is hurt. Finish it.
E: It's on fire! One more hit! One more!
J: Spark, I can see INSIDE your ship!
H: Your hull's going. Please don't make me write that letter.
B: That looks bad. I mean, it looks great, keep going, but bad.`,
  hit: `
O: You're taking fire. Move!
E: Hit! I hit the {jet}!
w: You've got one shooting at you, Spark!
F: That one felt that.
R: Don't fly straight for more than a breath.
J: Hey! Only I get to shoot at Spark! | R: What?
E: Got a piece of it!`,
  bump: `
O: That was solid, Spark. Things out here are solid.
J: Rule one! What's rule one?
B: You're meant to fly NEXT to it.
R: Slower, near big things. They don't move.
O: The repair crew just sat down and sighed.
w: Did you just hit that? On purpose?`,
  again: `
O: You should be dead. Don't waste it.
E: It's down! | F: It's not. | E: But I saw it! | F: It's NOT!
H: Emergency power's on. That only works once, Spark!
J: I thought... never mind what I thought. Keep flying.`,
  time: `
O: We're almost out of time. Finish it!
O: Thirty seconds, Spark. Then we have to jump.
H: Jump window's closing. Hurry!
C: Just hold them a little longer. | E: That's the hard part, Control.`,
  smoking: `
E: I'm hit! I'm hit! Breaking off!
E: There goes my wing. I liked that wing.
E: Losing power! Somebody get this one off me!
E: Half my ship just flew past the window! | F: Then fly the other half home!
F: {E}, you're on fire. | E: I noticed!
E: Turning for home. | C: Hold your position. | E: My position is falling apart!
D: Bits are coming off! The good bits!
D: I'm not running! I'm leaving quickly!
D: Nan, I broke the ship again! | G: Bring back what's left of it!
w: It's burning and it's running. Finish it, Spark.
O: That one's trailing fire. Don't let it get home.
R: It's hurt. It can't turn like it did.
J: Its wing came off! Did you see its wing come off?`,
  evade: `
E: Missed me!
E: It went past! It went right past!
D: Ha! Slippery, that's me!
J: Oh, come on! It dodged!
R: They broke late. Get closer before you fire.
F: Nice turn, {E}. | E: I had my eyes closed.`,
  miss: `
O: That one missed. Wait for a better angle.
B: You nearly hit a very innocent asteroid.
J: Where was THAT one going?
R: Too steep. Get behind them first.`,
  dodge: `
w: Nice break! It flew right past you!
O: Missile's lost you. Good flying.
E: How did it miss? | F: It didn't miss. They moved.
J: Did you feel the wind from that? | B: There's no wind, Moth.
R: That's how it's done.
E: That was my last good one!`,
  flared: `
O: It went for the decoy. Good.
E: It chased a FIREWORK?
w: Lovely fireworks. Useful, too.
J: Ooh, pretty. Do it again. No, don't. Save them.
E: My missile's in love with a flare.`,
  drew: `
w: I've got it! It's following me! Why did I want that?
w: Come here, you ugly thing. Over here. | O: Thank you, {w}.
B: Took one for you, Spark. You owe me a lunch.`,
  special: `
B: Oh, I want one of those.
O: That should get their attention.
C: What was that? | F: Bad. It was bad.
J: How come I don't have those? | O: You know why, Moth.
F: They've got more than lasers! Watch it!
w: That's a lot of pretty lights, and none of them are friendly.`,
  far: `
F: Who's shooting? I don't see anyone! | C: Neither do we.
R: Good range. They won't know until it's there.
O: That's a long way to throw a thing.
w: See you when you get there, little missile.`,
  rocket: `
B: Rockets! The honest weapon. Point, pray, bang.
E: It's just throwing rockets at us!
J: Subtle. | B: Who needs subtle?
D: Hey! That's OUR trick!`,
  laser: `
J: You drew a line with it. A line of FIRE.
F: It cut {E} in half! In HALF!
R: Steady. Hold it on them.
O: The whole battle just turned that colour.`,
  rail: `
F: Something went through me! Something went THROUGH me!
R: One shot. Straight as a ruler.
B: That went through three of them and it's still going.
O: Somewhere, in a thousand years, that's going to hit something.`,
  hole: `
F: What IS that? I'm being pulled in! I'm being...
J: You made a HOLE? In SPACE?
O: Spark, please don't put those near my ship.
E: Engines at full and I'm going backwards!
B: Everybody hold on to something. Not that. That's going in.`,
  // ---------------------------------------------------------------- orders and tricks
  order_attack: `
w: On your target, Spark.
R: Your target is our target.
J: That one? That one right there? Oh, it's done for.
w: All of us on one. That hardly seems fair. | v: Good.`,
  order_split: `
w: Hunting on our own. Copy.
J: Free fire! My two favourite words!
R: Spreading out. Shout if you need us.
B: I'll take the slow ones.`,
  order_cover: `
w: On your wing. Nobody touches you.
R: Covering. Fly your line.
B: I'll be the thing between you and the bad things.
J: I'm your bodyguard now. I always wanted to say that.`,
  order_form: `
w: Forming up.
R: Tight formation. Moth, that means you.
J: I'm close! Any closer and I'm in your seat!
B: Look at us. Almost like a real squadron.`,
  skill_overcharge: `
J: Your guns are glowing! Is that allowed?
B: Overcharge! Smell that? That's the smell of winning.
F: It's shooting twice as fast! How is it shooting twice as fast?`,
  skill_burst: `
J: And Spark's gone.
F: Where did it go? | C: Everywhere.
O: That ship isn't built to go that fast. Lovely, isn't it?`,
  skill_gunner: `
B: Tail gun's awake! Say hello, tail gun!
E: It shoots BACKWARDS?
R: Don't sit behind that ship. Good lesson for them.`,
  skill_crossfire: `
B: Both gunners are awake! Everybody duck!
E: It's shooting at me AND at you! How many people are in there?
J: Front, back, front, back! It's like a drum!`,
  skill_focus: `
F: It's all one beam! Get off that line, get off that line!
J: Point it away from me, please!
O: All power to the guns. Two seconds. Make them count.`,
  skill_repair: `
O: Your hull reads better. Good drone.
B: I want one. Mine just beeps at me.
E: It was burning! Why isn't it burning?`,
  skill_ghost: `
F: Lost it! It was right there!
C: Find it. | E: Find what?
R: They can't see you. Take the good shot, not the first one.`,
  skill_ram: `
J: You're going to HIT things? With your SHIP?
E: It's flying straight at me. Why is it flying straight at me?
B: Now that's my kind of steering.`,
  skill_wildfire: `
J: You set space on FIRE!
E: Hot! Hot! Hot! Get away from it!
B: Lovely and warm. Do it again when they come back.`,
  skill_shells: `
R: Heavy shells in. Pick something that can't move.
F: It's not shooting lasers any more! It's shooting BOMBS!
B: That's not a gun, that's an argument.`,
  skill_swallow: `
J: How did you turn like that? Nobody turns like that!
F: My missile went the other way! | C: So did its target.
O: Swallows did that over my mother's roof every spring.`,
  skill_colours: `
E: Who's shooting at me? {F}? {F}! | F: It's not me! It's... oh, it is me!
C: Stop shooting each other! | E: Tell {F} to stop first!
Q: Ha! I taught them that one.`,
  // ---------------------------------------------------------------- the end
  win: `
O: That's all of them. Come home, Candle. There's soup.
O: Well flown, all of you. Hearth out.
J: We're alive! | B: Don't sound so surprised.
H: Hangar doors are open and the lights are on. Come home.
R: Good flying, Spark. I don't say that often. | J: He's never said it to me!
C: All squadrons, pull back. Pull back! | O: And don't come again.
B: I'd like to report a win. And a strange noise. | O: The noise can wait.
L: Nice work, Candle. We'll sweep up.`,
  win_raiders: `
D: You broke our house! | O: You shot at us. | D: That's how we say hello!
O: The hulk's finished. Kesh will sleep better.
G: Well, I never liked that hulk. | D: You BUILT that hulk!`,
  win_frigate: `
O: Frigate destroyed. The road's open again.
A: Another frigate. | C: Yes, Admiral. | A: Do they grow on trees, Control? | C: No, Admiral.
H: Three grain ships just flashed their lights at us. I think that's for you.`,
  win_blockade: `
O: The road is open. The grain ships say thank you.
B: Move along, nothing to see. Just bits of corvette.
H: Forty ships waiting, and they're all hooting. In space. It's the thought.`,
  win_carrier: `
J: We flew through a ship AGAIN.
O: A hundred fighters that won't fly tomorrow. Good.
E: Where do I land now? | C: ... | E: Control? Where do I LAND?`,
  win_raid: `
O: Every depot's burning. I can see it from here.
K: So. Who's going to tell the Admiral? | K: Not me. | K: Not me!
B: Coffee time, I think.`,
  win_escort: `
T: Jumping now! Thank you, Candle! The cat says thank you too!
O: She's away. Somewhere, a sun is about to get a second chance.
T: That was awful. Same time next week?`,
  win_defend: `
H: No more torpedoes. We're still here. We're all still here.
O: Not a bad day to be a cruiser. Thank you, Candle.
A: The Hearth is still there. Why is the Hearth still there?`,
  win_hold: `
L: Torch squadron, arriving! Did we miss it? | B: You're joking. | L: We brought cake?
O: You held. I knew you would. I didn't know how, but I knew.
C: Break off. All of you, break off. | E: Gladly!`,
  win_chase: `
O: Courier's down. Let's see what the Admiral writes about.
X: The mail... I dropped the mail...
J: Dear Admiral, it's me, the pilot who read your letter.`,
  win_ace: `
O: That ace had never lost before. Never.
M: I'll remember you, Spark. | J: Is that good? | R: I haven't decided.
R: You've passed her, you know. I don't think you noticed.`,
  win_final: `
O: It's over. Look around you. Every light you can see is still on.
H: Seven jumps. Nobody's done seven jumps. | J: WE did seven jumps!
A: This changes nothing. | O: Admiral, you're talking from an escape pod.
L: To Candle flight. | L: To Candle flight!`,
  late: `
O: We're out of time. Jump, Candle. We'll come back for it.
C: They're leaving. | E: Did we win? | C: Write down that we won.`,
  late_chase: `
X: Jumping! Ha! Tell your captain I said goodbye!
O: It's gone. Pack up, everyone. They know where we are now.`,
  late_escort: `
O: She's gone. We lost her. Come home, Candle.
C: The freighter is destroyed. | A: Good. Leave the sun to me.`,
  late_defend: `
H: We can't take another one. Abandon ship. Everyone, abandon ship.
O: The Hearth's done. Get the crew out. We'll build another.`,
  down: `
O: Spark? Spark, answer me!
J: Spark's hit! Spark's going down!
R: I see a pod. Going in to get them.
C: Candle lead is down. | E: Say that again. Slowly. | C: Candle lead is down.
B: No no no no. Tell me there's a pod. Tell me there's a pod!
E: I got it! I got Candle lead! | F: Every one of us just said that.
O: Pod's away. Somebody bring my pilot home.`,
  // ---------------------------------------------------------------- nothing special going on: they talk anyway
  idle: `
J: Do you ever look at the stars out here? | R: I look between them.
B: I packed sandwiches. | R: You packed sandwiches for a battle? | B: Long battle.
J: Kettle, why Kettle? | B: I make a noise when I get hot.
J: Vane, how many years have you done this? | R: Enough. | J: That's not a number.
B: My left engine is singing again. | R: Is it in tune? | B: That's what worries me.
O: Moth, you're drifting. | J: I'm exploring!
J: If I name my ship, will it fly better? | R: No. | J: Shh. It can hear you.
O: You're all doing well. That's all. Carry on.
B: Moth, are you humming? | J: No. | B: It was nice. | J: Then yes.
R: Check your fuel. | J: You're not my mother. | R: Your mother asked me to.
J: What's the first thing you'll do when this is over? | B: Sit in a chair that doesn't shake.
J: Do lasers have weight? | R: Fly, Moth. | J: But do they?
w: Spark, you've got scorch marks on your tail. | v: That's the good kind of dirty.
J: I counted eleven shooting stars. | R: Those were fighters. | J: I made eleven wishes!
B: Why are they always green? | J: Their lasers? | B: Their everything.
O: The cook wants to know who's coming home for dinner. | B: ALL of us, tell the cook.
R: Moth. Good work today. | J: Did everyone hear that? Is this recording?
H: Hearth here. No news. Just nice to hear your voices.
J: I had a dream I was a planet. | B: How was it? | J: Slow.
B: Do you think they have a cook over there? | R: Who? | B: The bad ones.
L: Candle, Torch. How's your side? | w: Busy. How's yours? | L: On fire. Ours, not us.
J: Vane, did you really fly with Vesper? | R: Fly now. Ask later.
R: Spark, you hold the stick like someone I used to know.
J: What colour are your lasers called? | B: Red. | J: Mine are called sunset.
O: The suns you can see from here are all still lit. That's because of you lot.
B: I can hear my own heartbeat. | R: That's your engine. | B: Oh. That's worse.
J: Spark never talks. | B: Spark's busy. | J: I'm busy AND I talk.
H: Weather report: none. It's space.
w: I love this job. | v: You say that when nobody's shooting. | w: I love that part of this job.
Q: You lantern folk fly so politely. | J: Is that an insult? | Q: Oh, yes.
Q: I had a sun once. Small one. Yellow. | O: We'll light it again. | Q: I'll hold you to that.`,
  alone: `
O: You're on your own out there, Spark. But you're not alone. I'm right here.
H: The whole bridge is watching you. No pressure. All the pressure.
O: No wingmen today. I'm sorry. Come back anyway.
H: Moth wants to say hello. We're not letting Moth say hello. | H: Hello from Moth.
O: Quiet on the radio without the others, isn't it?
C: It is one ship. ONE ship.`,
  foe: `
E: Did you get my letter? | F: You sit next to me in the mess. | E: Did you, though?
E: Control, permission to go home. | C: Denied. | E: Permission to ask again later. | C: Denied.
F: Why do we put out suns? | C: That is above your rank. | F: Everything is above my rank.
E: These seats are awful. | F: You have a seat?
C: Keep formation. | E: We ARE the formation. There are two of us.
E: My cockpit window's round. I can see everything except behind me. | F: What's behind you? | E: I don't know!
F: Does this ship have a shield? | E: No. | F: Does yours? | E: No.
E: They have shields. Why do they have shields? | C: Budget.
F: Do you ever feel like a number? | C: Focus, {F}. | F: See?
E: Once we've put out the last sun, how will we find our way home? | C: ... Focus, {E}.
C: Admiral wants a report. | E: It's going badly. | C: The Admiral wants a different report.
E: The Lantern pilots have names on their ships. | F: I'd like a name on my ship.
F: I heard they get soup. | E: Hot soup? | F: HOT soup.
E: Is it green because it's stronger? | F: The laser? It's green because it's cheaper.
A: Control, why is this taking so long? | C: They are quite good, Admiral. | A: Then be better.
E: Stay behind me. | F: You stay behind ME. | C: Somebody be in front!`,
  foeclan: `
D: Is that my engine making that noise? | G: That's your engine LEAVING.
G: Who took my good helmet? | D: What good helmet? | G: The one on your head!
D: If we win, I get the red one. | G: You said that about the last four!
G: Nan says be home by supper. | D: Tell Nan we're robbing people! | G: She says be home by supper.
D: I put a second engine on my engine. | G: Does it work? | D: One of them does.
G: Those lantern ships are so CLEAN. | D: I know. It's disgusting. I want one.
D: Blue lasers are the best lasers. | G: They're the ones we stole. | D: That's why they're the best!
G: Left! Go left! | D: I only have right! | G: What do you mean, only right?
D: Do we have a plan? | G: Yell and shoot! | D: Same plan as always, then!`,
  foesolo: `
E: Control? Anyone? I'm the last one here.
E: Requesting backup. | C: You are the backup.
E: If I land on a rock and stay very quiet...
D: Can we talk about this? Over tea? I have tea! It's your tea!
E: Four against one. That's not fair. | C: It was twelve against four, {E}.`,
  foesite: `
K: Guns loaded. | K: Did you load them the right way round this time?
K: I transferred here because it was quiet.
K: Something's moving out there. | K: Everything's moving out there. It's space.
K: Is it my turn to watch the fuel? | K: It's always your turn.`,
  fleet: `
Y: Our port guns are gone. | O: Can you still fight? | Y: Turning her round now. She has another side.
Y: Hull open on four decks. Everybody is out of there. | Y: Keep firing. We are only colder.
Y: We are a grain ship with two guns! Where do you want us? | O: Beside something bigger.
Y: All batteries, on my word. | Y: Word.
Y: Their big one has turned to us. | O: Then it has turned its back on somebody else.
Y: Bridge to gun deck, what was that? | Y: That was the other half of the gun deck, sir.
Y: Somebody's fighters just went between our masts! | w: Sorry! Short cut!
Y: We are drifting into the line. | O: Good. Drift with your guns on.
Y: The cook is on the forward gun. | O: Is the cook any good? | Y: The cook is terrifying.
Y: Third broadside. She is still there. | Y: Fourth broadside. She is less there.
Y: Medical to every ship that has room: we have none left. | Y: Send them over. We have a ballroom.
Y: Who is flying through our salvo? | O: That's Spark. Shoot round them.
Y: To the starfighters off our bow: thank you. We counted eleven torpedoes. We only met two.
Z: Line ships, hold your stations. | Z: Our station is on fire. | Z: Then hold it carefully.
Z: Gunnery, you are hitting the wrong ship. | Z: It was in front of the right one.
Z: Why are there so many of them? | Z: Intelligence said forty. | Z: Forty what?
Z: All batteries, cross your fire over the middle. | w: That's where we are!
J: How many ships is that? | B: All of them, I think.
B: I lost count at sixty. | J: Sixty what? | B: Explosions.
R: Watch the heavy bolts. They aren't meant for you, and they won't care.
J: The sky is just... guns. | B: There's some sky up there. Behind the guns.
O: Every captain out there is watching the little lights go by. That's us. Fly well.
L: Second wing going in under the big one. | L: Mind her chin. There's a gun on it.
L: We've got forty fighters up here and nobody knows who's chasing who! | O: Chase the ones with green lasers.
`,
  lostfoe: `
Y: She's breaking! Their cruiser is breaking up! | O: Clear the wreck, everyone. She'll go all at once.
L: Big one going down on their side! | J: Look at her burn!
Z: This is the bridge. All hands to the pods. All hands to the pods. | O: Let the pods go.
Y: That was ours! That was our salvo! | Y: It was OUR salvo. | O: It was everybody's salvo.
R: One of theirs is folding. | B: Can ships fold? | R: Once.
Z: We are losing the line! | Z: Then move the line!
`,
  lostally: `
Y: We're done for. Crew is away. Point her at them and lock the wheel.
O: One of ours is going. Pods first, everybody. Keep the fighters off the pods.
Y: It was a good ship. | O: It was a very good ship.
L: We're losing one over here! | O: I see her. I see her.
R: They held the line for an hour. | R: So will we.
Y: All hands are off. Somebody shoot the thing that did this.
`,
  newally: `
Y: Sorry we're late. Where do you want us? | O: In the gap. Quickly.
Y: Just jumped in. Oh. Oh, that is a lot of ships. | O: Welcome. Pick one.
O: Fresh guns on our side. Make room in the line.
Y: We heard there was a fight. | O: You heard right.
`,
  newfoe: `
R: Another one just dropped in on their side. | B: Do they grow these?
Z: Reinforcements on station. Resume firing.
O: They have filled the gap. Then we make another gap.
J: They've got MORE? | B: They've always got more. That's their whole idea.
`,
  foeship: `
S: Turret crews, lead your targets. | S: They won't hold still! | S: That's what lead means!
S: Bridge, we have a small fire. | S: How small? | S: It was small when I called.
S: This ship took nine years to build. | S: Let us make it last until lunch.
S: Who left the hangar lights on? | S: That's the sun, sir.
S: All batteries, fill that space with green.
S: They're flying under the guns! | S: Then who designed the guns? | S: You did, sir.
C: {ship}, report. | S: Holding. Mostly holding. Holding in places.
H: Hearth's guns are on that {ship} too. Every little helps.`,
  courier: `
X: Come on, come on, come on, jump...
X: I am not paid enough for this. I am not paid at all for this!
X: They're still there. Why are they still there?
C: Courier, how long? | X: Longer than I'd like and shorter than they would!`,
  escort: `
T: The cat's asleep. How is the cat ASLEEP?
T: You're all doing so well. I've got biscuits in the hold for later.
T: In forty years I've been shot at nine times. Today's all of them.
T: If I hum, will it bother anyone? | J: Hum louder!
T: She doesn't turn, she doesn't climb, but she gets there. Usually.`,
  vesper: `
M: You fly like someone who still thinks this ends well.
M: Who taught you that turn? | R: I did. | M: Thought so. It was always your worst one.
M: Come on, Spark. Surprise me.
M: Leave the others out of it. This is you and me.
R: Why, Vesper? | M: Because they were going to win, Vane. | R: They're not.
M: Good. Again.
M: You're using the rocks. Clever. I do that too.
J: She talks a lot for someone in a fight. | B: Says Moth.`,
  rake: `
Q: Oh, you're FUN. Why did nobody tell me you were fun?
Q: Missed! And I wasn't even trying to dodge!
Q: That's a lovely ship. It's going to look lovely in my hangar.
Q: You shoot like my mother! And she was TERRIFYING!
J: Is she flirting or fighting? | R: With raiders? Both.`,
  nightfall: `
A: This ship has never been touched. It will not be touched today.
S: Horn guns, ready. | S: They're INSIDE the horns, sir!
O: That's the ship that put out Halden's second sun. Take your time with it.
A: Burn the fighters. Then burn the fleet. Then we shall have some quiet.
J: How many people does it take to fly that? | R: One less than it did a minute ago.`,
  snuffer: `
O: Look at the star. It's going grey at the edges.
Q: Hear that hum? That's what it sounded like over my home.
C: Firing sequence continues. | O: No, it doesn't.
B: Who builds a thing like that? | R: Someone who never felt cold.`,
  // ---------------------------------------------------------------- places
  at_open: `
J: There's nothing out here. | R: That's the point of space.
B: No rocks! Nothing to hit! | J: You'll find something.
O: Nowhere to hide out here. For anyone.`,
  at_belt: `
J: Rock! Rock! Big rock! | R: Yes, Moth. It's a belt.
R: Use the rocks. Missiles are stupid, and rocks are patient.
E: I hate this belt. Everything in it wants to hit me.
B: My window has a chip in it. It has a chip in it!`,
  at_rings: `
B: Dust and ice, all the way round. It sounds like rain on the hull.
J: I want a ring. | B: You want a planet with a ring? | J: I want to BE a planet with a ring.
R: Stay above the ring if you want to see. Go into it if you don't want to be seen.`,
  at_wrecks: `
O: That was the third fleet. Keep the radio respectful, please.
J: How old are these ships? | R: Younger than me.
B: I keep seeing lights in the wrecks. | R: Reflections. | B: You're sure? | R: No.
R: I knew the name on that hull.`,
  at_cloud: `
J: It's like flying inside a bruise. | B: That's lovely and horrible.
O: My screens are all fog. You'll see them before I do.
E: Control, I can't see anything. | C: Neither can they. | E: They can see ME!`,
  at_moons: `
R: That moon was whole once. The Dominion tested something on it.
J: Which way is up? | B: Away from the moon. | J: Which moon? | B: Oh dear.
O: Low gravity, long shadows. Watch the dark side of those rocks.`,
  at_orbit: `
J: Look down! There's weather! | R: Look FORWARD. There's fighters.
O: People down there can see your engines. You look like shooting stars.
B: I can see a whole ocean from here. I'd like to be in it. | J: Not at this speed.
H: Schools down there have let the children out to watch. So, no pressure.`,
  at_yard: `
K: Watch the cranes! Mind the CRANES!
J: Half-built ships look like skeletons. | B: Now I can't unsee that.
R: Fly between the ribs. The guns won't dare.`,
  at_cluster: `
J: It's so sparkly! | R: It's so sharp.
B: Everything here glows. Even my hands glow. Should my hands glow?
E: My sensors say there are nine hundred of them. | C: Those are crystals, {E}.`,
  at_forge: `
B: I'm sweating. In space. | O: You're very near a sun, Kettle.
R: The rocks are burning. Don't add to them.
J: Can we do the next one somewhere cold?`,
  at_hole: `
O: Keep your distance from the dark circle. I mean it.
J: What happens if you fall in? | R: Nobody's come back to say.
B: My clock's running slow. | R: Everything's running slow. Fly.
E: Control, is it getting bigger? | C: No. You are getting closer.`,
  // ---------------------------------------------------------------- your ship and how you fly it
  ship_lodestar: `
B: Good old Lodestar. Four guns and no manners.
J: The sails swung out! I love it when the sails swing out!
E: It has four guns. Why does it have FOUR guns?`,
  ship_quill: `
J: That Quill turns like it's angry at corners.
F: The small one! Watch the small one! | E: They're ALL small!
R: Light ship. Don't trade shots. Never be where they aim.`,
  ship_firebrand: `
J: The Firebrand's wings opened like a hand of cards! What are you holding?
B: Smell that? Those engines are cooking the paint off.
E: It's all engine! Where do you even aim?`,
  ship_longjaw: `
F: It opened its MOUTH. Ships don't have mouths!
R: Long guns, slow turns. Let them come to you.
B: I'd follow that thing anywhere. Behind it, for preference.`,
  ship_martlet: `
O: A Martlet. They used to fly those just for the joy of it.
J: Look at its tail! It steers with its tail!
E: Hold still, little bird. | F: It is not going to hold still.`,
  ship_anvil: `
B: The Anvil. She's not pretty, she's not fast. She's perfect.
E: I'm hitting it! It doesn't care!
J: You could park a smaller ship on that ship.`,
  ship_halberd: `
R: Long nose, long guns. Shoot from further than feels right.
F: The pilot sits NEXT to the ship. Is it supposed to do that?`,
  ship_heron: `
B: Your repair drone just beeped something rude at mine.
E: It shoots forwards AND backwards? Who allowed that?
J: Three seats, one pilot. Who's in the other two? | B: Snacks.`,
  ship_stormcrow: `
B: Three seats, four guns and a glass ball. I want one.
E: Don't follow the big one. The big one shoots back.
J: Your gunner just waved at me! With the guns!
O: Stormcrows flew home from places that aren't on my charts.`,
  ship_mirador: `
Q: I know that ship. I tried to steal that ship.
J: It's so shiny! I can see myself waving!
F: I can't get a lock on it. It's like shooting at a mirror.
O: That ship was a queen's. Bring it back without holes, please.`,
  ship_turncoat: `
E: Is that one of ours? | F: It's ORANGE. | E: Is it one of our orange ones?
C: That fighter was reported lost. | E: I found it. It's shooting at me.
B: Every time you fly past in that thing, my heart stops.
J: Is it true you sit in the middle of the wing in that thing?`,
  ship_sickle: `
Q: That's one of mine! Look at it fly! Mind the left wing, it sulks.
D: Hey! That's a clan ship! Whose side are you on?
G: Is that Rake? | D: Rake's got better manners.`,
  hurt: `
H: Your shield comes back if nobody hits you for a while. Hint.
R: You're leaking light, Spark. Let us take a few.
E: It's smoking. Stay on it.
B: Go hide behind a rock for a moment. I do it all the time.`,
  many: `
H: The deck crew has a chalkboard with your number on it. They're out of chalk.
C: Candle lead alone has taken {n}. | A: I can count, Control.
J: {n}! That's {n}! I'm not jealous. I'm so jealous.`,
  fast: `
J: Wait for me! | B: Wait for US!
R: That's quick. Remember you have to stop, too.
F: How does it go that FAST?`,
  inside: `
J: You're INSIDE it! You're flying INSIDE it!
S: There is a fighter in the hangar! | S: One of ours? | S: NO!
B: Mind the light fittings!
S: Close the doors! | S: They're forty metres of steel, sir! It takes an hour!
R: Don't look around. Look at the far door.`,
  hug: `
R: Low and straight. The guns can't look down.
S: It's too low! We can't hit it! | S: Then hit it when it leaves!
J: You could touch it! Don't touch it!
B: I can see people in the windows. One of them waved.`,
  getout_wheel: `
O: It is right behind you. Do not slow down!
J: Faster! Faster faster faster!
R: Full speed, Spark. It does not get tired.
B: Do not look back. I did. I am sorry I did.`,
  getout_wave: `
O: The pipe is closing behind you. Faster!
P: Foot down, love! She is catching you up!
J: Water! Water water water!
R: Full speed, Spark. The sea does not get tired.
P: A bit quicker, dear. You will get the seats wet.`,
  getout_loom: `
O: The hall is folding up behind you. Faster!
N: Run! It comes down like a sock being pulled off!
J: It is eating the lamps! It is eating the LAMPS!
R: Full speed, Spark. Do not count the walls.
I: Not the good beams! Those were level!
B: Everything behind you is now much smaller. Keep going.`,
  killknot: `
TB: Crack! One less. The whole wall is humming.
O: Knot broken. Keep going.
J: It popped! It popped like a lamp!
R: Good. The next one.
W: That light has been stuck in there longer than my town has been a town.`,
  killleech: `
TB: She got some of it back! I heard it!
W: One tin less. That is what you get for drinking on the ice.
V: That was a full tin! FULL!
J: Spit it OUT!
O: Leech down. Next one, Spark.
B: It leaks. Good. It should.`,
  town_70: `
W: They are hitting the boats! The ones we LIVE in!
O: Skerry is taking hits. Get the bombers off the town.
W: That was the bakery. There goes breakfast.`,
  town_40: `
W: Two houses burning! We are throwing snow on it!
O: The town cannot take much more. Bombers first, Spark!
TB: The bell fell off. It landed on the right note, though.`,
  town_20: `
W: One more like that and there is no Skerry!
O: Everyone, on the bombers, now!`,
  getout_press: `
O: It is going in. Everyone off the ice, get clear!
W: Boats away! Boats away! Leave the pots!
R: Pull up, Spark. That is a lot of machine and a very big splash.
B: There it goes. Chimneys last.`,
  killpot: `
W: One pot down. The ice felt that.
TB: Crack! That was a good one!
B: I never thought I would be paid to spill soup.
W: Good shot. Now the next one.
TB: It is getting thinner. I can hear the water knocking.
J: Pots! I love pots! | B: You broke all of ours. | J: I LOVE pots.
V: Who is leaving fires on my nice clean ice?
R: Pot down.
W: That is good lamp oil you are shooting. Worth it.`,
  killsiphon: `
TB: She felt that. She is moving.
V: That is company property!
W: One pipe less in our sea.
O: Siphon down. Keep going, Spark.
V: That was a full tin! Do you know what a full tin COSTS?
J: Drink THAT! | B: That is what it was doing, Moth.`,
  hooked: `
P: Got it! Mind it does not swing.
O: Buoy on the cable. Now find a crown to throw it at.
J: You are towing lightning! On a STRING!
R: Line up, wait for green, throw.
B: Keep that thing away from me, please.`,
  gleanopen: `
O: It is open! Shoot the heart!
R: The heart, Spark. Quick, before it shuts.
J: It opened like a flower! A horrible flower!
P: There is its heart. Go on, love!
U: Close the petals! Somebody close the petals!`,
  gleandown: `
O: Gleaner down. The lanterns are going home.
J: Got it! Look at all the lights!
P: Off you go, my dears. Home.
B: That is a lot of soup.
U: That is coming out of somebody's wages.`,
  torn: `
O: The plate is off!
J: You pulled its roof off!
R: Good pull. Next one.
P: Ooh, that will leave a mark.
U: Do you know what those cost?`,
  killcage: `
P: That is right. Out you come, little ones.
O: Cage open. They know the way home.
J: Bye, lanterns!
U: Those were counted! I had them all counted!`,
  killeye: `
R: One eye lamp out. It cannot shoot from there now.
O: Good. Fewer guns on you.
U: She will need that to see with!`,
};
// How much a line matters: a higher one cuts in on a lower one. Everything not named here is a 2.
export const PRIO = { missile: 3, low: 3, again: 3, time: 3, shielddown: 3, core: 3, homehit: 3, scramble: 3, hunter: 4, dying: 4, getout: 4, gleanopen: 4, gleandown: 4, torn: 3, shipdown: 4, down: 5, win: 5, late: 5, open: 4, stage: 4 };
// Seconds before the same subject comes up again, and how often it is mentioned at all.
export const REST = { smoking: 11, kill: 4, killclan: 4, part: 7, wing: 9, streak: 10, missile: 10, dodge: 8, flared: 8, hit: 10, low: 15, bump: 15, evade: 9, miss: 14, special: 14, far: 14, rail: 12, longshot: 8, closekill: 9, rocket: 18, laser: 18, hole: 12, friend: 6, more: 9, torps: 9, killtorp: 5, killpod: 5, killsite: 8, killcage: 10, killpot: 9, killsiphon: 7, killeye: 16, hooked: 15, torn: 5, gleanopen: 8, skill: 18, lostfoe: 20, lostally: 20, newfoe: 30, newally: 30 };
export const ODDS = { smoking: .6, kill: .75, killclan: .8, part: .55, wing: .6, dodge: .8, hit: .6, evade: .7, miss: .5, special: .5, far: .5, rail: .5, longshot: .8, closekill: .7, rocket: .4, laser: .6, more: .7, killsite: .6, killeye: .5, killpot: .5, hooked: .7, skill: .7 };

const parse = (s) => s.split(' | ').map((l) => { const i = l.indexOf(': '); return [l.slice(0, i), l.slice(i + 2).trim()]; });
export const TALK = Object.fromEntries(Object.entries(T).map(([k, s]) => [k, s.trim().split('\n').map(parse)]));
// The Dominion names its pilots after what is left when a light goes out. Raiders name themselves.
export const ASHES = ['Cinder', 'Soot', 'Umber', 'Slate', 'Pitch', 'Murk', 'Gloom', 'Ash', 'Tar', 'Flint', 'Smoke', 'Clinker'];
export const RAIDERS = ['Two-Teeth', 'Barnacle', 'Old Nan', 'Crowbar', 'Thimble', 'Gristle', 'Spoons', 'Lucky Pat', 'Dent', 'Weevil', 'Patches', 'Uncle Bolt', 'Mudlark', 'Ratchet'];
export const NAMES = { O: 'Sorrel', J: 'Moth', B: 'Kettle', R: 'Vane', T: 'Marigold', C: 'Dominion Control', A: 'Admiral Crane', M: 'Vesper', Q: 'Jessamy Rake', X: 'Courier', P: 'Auntie Pim', U: 'Harbourmaster', I: 'Thrum', N: 'Pell', W: 'Hesk', V: 'Grist', TB: 'Tobb' };
export const POOLS = { H: ['Hearth bridge', 'Hearth deck'], L: ['Torch Two', 'Flare Six', 'Ember One', 'Taper Four'], S: ['Dominion bridge', 'Dominion gunnery'], K: ['Depot crew', 'Dock crew'], Y: ['Quiet Harvest', 'Second Lantern', 'Tin Whistle', 'Old Promise', 'Kind Regards', 'Long Table'] };
export const OURS = new Set(['Y', 'P', 'O', 'J', 'B', 'R', 'w', 'v', 'H', 'L', 'T', 'Q', 'W', 'TB']);
