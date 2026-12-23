#!/bin/sh
# Shows that a browser script exits as soon as its work is done. Run from the repo root.
#   exits.sh <exit code> <last line> <command...>
# Every Chrome the command launches leaves behind a `sleep` that holds the browser's
# stderr pipe, as Chrome's crash handler and updater can. The output is piped to a
# file. Passes if, 10s after a line starting with <last line>, the command has exited
# with <exit code>, that line is still the file's last, and a holder was left behind.
# See features/component-docs.md, "A passing run exits at once".
#   exits.sh all      every drive on the pages: features/eva-ui.md
if [ "$1" = all ]; then
  set -eu
  for page in logic-flow packages pages; do
    echo "== $page.md"
    # the page's own commands, so this cannot drift from them
    awk '/^## (The check|The browser checks) exits? at once/ { on = 1; next }
         on && /^```sh$/ { code = 1; next }
         code && /^```$/ { exit }
         code' ".claude/skills/verify-eva-ui/features/$page.md" | sh
  done
  echo 'exits: ok'
  exit 0
fi
want=$1 line=$2
shift 2
T=$(mktemp -d)
cat >"$T/chrome" <<WRAPPER
#!/bin/sh
perl -MPOSIX -e 'fork and exit; POSIX::setsid(); exec "sh", "-c", q(echo \$\$ >>$T/holders; exec sleep 120)'
exec "${CHROME_PATH:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" "\$@"
WRAPPER
chmod +x "$T/chrome"
: >"$T/log" >"$T/holders"
{ CHROME_PATH="$T/chrome" "$@"; echo $? >"$T/code"; } 2>&1 | cat >"$T/log" &
until grep -q "^$line" "$T/log" || test -f "$T/code"; do sleep 1; done
sleep 10
exited=$(cat "$T/code" 2>/dev/null || echo 'still running')
last=$(tail -n 1 "$T/log")
holders=$(grep -c . "$T/holders")
cat "$T/log"
echo "== $*: 10s after the last line: $exited; $holders pipe holder(s); $last"
kill $(cat "$T/holders") 2>/dev/null
wait
rm -rf "$T"
test "$exited" = "$want" && test "$holders" -gt 0 &&
  case $last in "$line"*) true ;; *) false ;; esac
