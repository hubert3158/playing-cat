#!/usr/bin/env bash
# Installs playing-cat for Claude Code, or updates it, and turns on its auto-update.
# Safe to run again. It changes one setting: "autoUpdate" for this marketplace,
# in Claude Code's own settings.json.
set -eu

main() {
  local plugin=playing-cat repo=hubert3158/playing-cat
  local id="$plugin@$plugin"
  local settings="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/settings.json"

  if ! command -v claude >/dev/null 2>&1; then
    echo "Claude Code is not installed: https://claude.com/claude-code" >&2
    exit 1
  fi

  if claude plugin list </dev/null 2>/dev/null | grep -q "$id"; then
    claude plugin marketplace update "$plugin" </dev/null
    claude plugin update "$id" </dev/null
  else
    claude plugin install "$plugin" --marketplace "$repo" </dev/null
  fi

  echo
  if auto_update "$settings" "$plugin" "$repo"; then
    echo "Auto-update is on."
  else
    echo "Could not turn on auto-update. In Claude Code: /plugin, Marketplaces, $plugin, Enable auto-update."
  fi
  echo "Done. Start Claude Code, or type /reload-plugins in a window that is open."
}

# Written next to the file first, so a failure leaves the settings as they were.
auto_update() {
  local file=$1 name=$2 repo=$3 new="$1.playing-cat.$$"
  [ -f "$file" ] && [ -w "$file" ] || return 1
  if ! edit "$file" "$name" "$repo" >"$new" 2>/dev/null || [ ! -s "$new" ]; then
    rm -f "$new"
    return 1
  fi
  # Into the same file, which may be a link and has its own permissions.
  cat "$new" >"$file"
  rm -f "$new"
}

edit() {
  if command -v jq >/dev/null 2>&1; then
    jq --arg name "$2" --arg repo "$3" '.extraKnownMarketplaces[$name] =
      ({source: {source: "github", repo: $repo}} + (.extraKnownMarketplaces[$name] // {}) + {autoUpdate: true})' "$1"
  elif command -v node >/dev/null 2>&1; then
    node -e 'const [file, name, repo] = process.argv.slice(1)
      const all = JSON.parse(require("fs").readFileSync(file, "utf8"))
      const known = (all.extraKnownMarketplaces ??= {})
      known[name] = { source: { source: "github", repo }, ...known[name], autoUpdate: true }
      console.log(JSON.stringify(all, null, 2))' "$1" "$2" "$3"
  elif command -v perl >/dev/null 2>&1; then
    perl -MJSON::PP -e 'my ($file, $name, $repo) = @ARGV; local $/; open(my $in, "<", $file) or die;
      my $all = decode_json(<$in>); my $was = $all->{extraKnownMarketplaces}{$name} // {};
      $all->{extraKnownMarketplaces}{$name} =
        { source => { source => "github", repo => $repo }, %$was, autoUpdate => JSON::PP::true };
      print JSON::PP->new->utf8->pretty->canonical->encode($all)' "$1" "$2" "$3"
  else
    return 1
  fi
}

main
