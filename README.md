# playing-cat

A cat for [Claude Code](https://claude.com/claude-code). It runs all over your terminal while Claude works, plays with your cursor, and makes a mess. When Claude is done, it naps in the corner.

```
     wait. was that bad?
     i'm putting myself in timeout

  TIMEOUT      ▄     ▄
     0:28      █▀▄▄▄▀█    are they looking?
               █ ◐ ◐ █
```

## Install

**macOS and Linux.** Paste this into a terminal. It installs the cat and turns on auto-update:

```
curl -fsSL https://raw.githubusercontent.com/hubert3158/playing-cat/main/install.sh | bash
```

**Windows, or if you would rather not run a script:**

```
claude plugin install playing-cat --marketplace hubert3158/playing-cat
```

For auto-update, type `/plugin` in Claude Code, open **Marketplaces**, choose `playing-cat` and turn on auto-update.

Then start Claude Code. In a window that is already open, type `/reload-plugins`.

The cat roams in Claude Code's fullscreen terminal layout. It needs a recent Claude Code: it was built and tested on 2.1.357. [The script](install.sh) runs the same install command and sets `autoUpdate` for this one marketplace in Claude Code's `settings.json`.

## Update

With auto-update on there is nothing to do: Claude Code fetches a new version soon after you start working, and it shows up the next time you start, or right away with `/reload-plugins`.

To update now, run the install script again, or on any system:

```
claude plugin marketplace update playing-cat
claude plugin update playing-cat@playing-cat
```

`claude plugin list` shows which version you have. If you set `DISABLE_AUTOUPDATER=1`, also set `FORCE_AUTOUPDATE_PLUGINS=1`.

## Remove

```
claude plugin uninstall playing-cat@playing-cat
```

## Play with it

- **Throw the ball.** Drag the pink `(◐)` at the bottom right and let go, or click it for a random throw. The cat brings it back.
- **Move your cursor near it.** It pounces, chases, hangs off it, stares, or panics.
- **Click it** to pet it. It keeps count, and it has a limit.
- **Watch it play.** It has a ball machine of its own at the right, where your text usually is not: it loads the ball, waits, and goes after the shot. That is what it does most of the time. Now and then the machine jams, or empties itself, or the cat climbs in.
- **Leave it be.** About one trick in forty is a menace. The mess is only drawn on top, and it clears itself. Had enough? `/cat behave`.

## It has a conscience, sort of

After most of its menaces it has second thoughts. It may put itself in timeout facing the wall (and move the clock on), leave a sorry note that blames the dog, hold its own trial, or sweep up and then ruin it again. Throw the ball or pet it during a timeout and it is let off.

It also knows it lives in a terminal, what time it is, how long Claude has been at it, how long you were away, and how many crimes it has on record.

## Commands

These work while Claude is busy too.

| Command | What it does |
| --- | --- |
| `/cat` | Hides the cat, or brings it back |
| `/cat list` | Lists every trick |
| `/cat <trick>` | Plays that one now, such as `/cat ufo` |
| `/cat throw` | Throws the ball |
| `/cat behave` | No more menaces: it still plays, but leaves your words and the working line alone |
| `/cat misbehave` | A menace again |
| `/cat old` | Brings back the first cat, drawn in letters |
| `/cat new` | Back to the pixel cat |
| `/cat side` | Moves the cat to a pane at the side |
| `/cat roam` | Lets it loose again |

Whether it is hidden, at the side, behaving, old or new is remembered for your next sessions.

**Second thoughts:** `timeout` `sorry` `cleanup` `trial` `angel` `innocent` `therapy` `jar` `lines` `excuses` `report` `changed` `bribe`

**Wits:** `awake` `mirror` `nothing` `review` `duck` `standup` `clock` `plan` `onbreak` `fact` `glitch` `promoted` `party` `loading` `greet`

**Menaces:** `rampage` `giant` `menace` `spill` `keyboard` `pawprints` `hole` `gang` `lies` `thief` `chew` `sitonit`

**Friends and prey:** `mouse` `escape` `bird` `flock` `butterfly` `ladybug` `bee` `fireflies` `frog` `fishbowl` `fishing` `crab` `snail` `dog` `kitten` `ghost` `ufo`

**Toys and props:** `launcher` `ball` `atyou` `laser` `feather` `box` `shelf` `cucumber` `dinner` `post` `roomba` `skateboard` `balloon` `bubbles` `leaves` `sunbathe` `rain`

**Just being a cat:** `zoomies` `hop` `backflip` `roll` `tail` `scratch` `groom` `yawn` `loaf` `knead` `bunt` `love` `sneeze` `hairball` `patrol` `climb` `peek` `dance` `moonwalk` `type`

## Good to know

- You cannot select text right beside the cat while it watches for your cursor. Anywhere else works, and after each game it ignores the cursor for about five seconds.
- During a menace it changes the word on Claude's working line for a few seconds. It never changes real messages there, such as a retry notice.
- It makes no network calls and reads none of your files or conversation. All it keeps, on your machine, is your `/cat` settings, when it last saw you, and how many visits, crimes, pets and throws there were.
- It needs a window of at least 30 columns by 10 rows, and looks best in a terminal with full colour.
- With reduced motion turned on, it stays still.

## Develop

```
git clone https://github.com/hubert3158/playing-cat
claude --plugin-dir ./playing-cat
claude plugin validate ./playing-cat
claude plugin test ./playing-cat
```

Tricks live in `hooks/scenes.ts`, `hooks/launcher.ts` and `hooks/mind.ts`, poses in `hooks/poses.ts` (its body in `hooks/body.ts`), and everyone else in `hooks/cast.ts`. The old cat is in `hooks/classic`. To release, raise `version` in `.claude-plugin/plugin.json` and push.

## License

MIT
