# playing-cat

A cat for [Claude Code](https://claude.com/claude-code). It runs all over your terminal while Claude works, plays with your cursor, and makes a mess. When Claude is done, it naps in the corner.

```
          RAAAA
  \  \  \        /\_/\     |        /  /  /
   \  \  \      ( >w< )___/        /  /  /
    \  \  \        (      )       /  /  /
     \  \  \       /|  /|        /  /  /

  * =^.^= was here… (12s)
```

## Install

In a Claude Code terminal session:

```
/plugin install playing-cat --marketplace hubert3158/playing-cat
```

Answer `y` to add the marketplace, then pick a scope. The cat turns up right away.

Or from a shell:

```
claude plugin install playing-cat --marketplace hubert3158/playing-cat
```

The cat roams in Claude Code's fullscreen terminal layout. It needs a recent Claude Code: it was built and tested on 2.1.357.

## Update

```
claude plugin marketplace update playing-cat
claude plugin update playing-cat@playing-cat
```

Then restart Claude Code, or run `/reload-plugins`. Each release raises the version, so `claude plugin list` shows which one you have.

## Remove

```
claude plugin uninstall playing-cat@playing-cat
```

## Play with it

- **Throw the ball.** Drag the pink `(◐)` at the bottom right and let go, or click it for a random throw. The cat brings it back.
- **Move your cursor near it.** It pounces, chases, hangs off it, stares, or panics.
- **Click it** to pet it.
- **Do nothing.** Every other thing it does while Claude works is a menace. The mess is only drawn on top, and it clears itself. Had enough? `/cat behave`.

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
| `/cat side` | Moves the cat to a pane at the side |
| `/cat roam` | Lets it loose again |

Whether it is hidden, at the side or behaving is remembered for your next sessions.

**Menaces:** `rampage` `giant` `menace` `spill` `keyboard` `toiletpaper` `pawprints` `hole` `gang` `lies` `thief` `chew` `sitonit`

**Friends and prey:** `mouse` `escape` `bird` `flock` `butterfly` `ladybug` `bee` `fireflies` `frog` `fishbowl` `fishing` `crab` `snail` `dog` `kitten` `ghost` `ufo`

**Toys and props:** `ball` `atyou` `laser` `feather` `box` `shelf` `cucumber` `dinner` `post` `roomba` `skateboard` `balloon` `bubbles` `leaves` `sunbathe` `rain`

**Just being a cat:** `zoomies` `hop` `backflip` `roll` `tail` `scratch` `groom` `yawn` `loaf` `knead` `bunt` `love` `sneeze` `hairball` `patrol` `climb` `peek` `dance` `moonwalk` `type`

## Good to know

- You cannot select text right beside the cat while it watches for your cursor. Anywhere else works, and after each game it ignores the cursor for about five seconds.
- During a menace it changes the word on Claude's working line for a few seconds. It never changes real messages there, such as a retry notice.
- It makes no network calls and reads none of your files or conversation.
- With reduced motion turned on, it stays still.

## Develop

```
git clone https://github.com/hubert3158/playing-cat
claude --plugin-dir ./playing-cat
claude plugin validate ./playing-cat
claude plugin test ./playing-cat
```

Tricks live in `hooks/scenes.ts`, poses in `hooks/poses.ts`, and everyone else in `hooks/cast.ts`. To release, raise `version` in `.claude-plugin/plugin.json` and push.

## License

MIT
