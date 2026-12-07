#!/usr/bin/env bash
set -euo pipefail

for name in SSH_HOST SSH_USER SSH_PRIVATE_KEY SSH_KNOWN_HOSTS DEPLOY_PATH; do
  if [[ -z "${!name:-}" ]]; then
    printf 'Missing deployment setting: %s\n' "$name" >&2
    exit 1
  fi
done

SSH_PORT="${SSH_PORT:-22}"
[[ "$SSH_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]] || { echo 'Invalid SSH_HOST (use DNS or IPv4).' >&2; exit 1; }
[[ "$SSH_USER" =~ ^[a-zA-Z_][a-zA-Z0-9_-]*$ ]] || { echo 'Invalid SSH_USER.' >&2; exit 1; }
[[ "$SSH_PORT" =~ ^[0-9]{1,5}$ ]] && (( 10#$SSH_PORT >= 1 && 10#$SSH_PORT <= 65535 )) || { echo 'Invalid SSH_PORT.' >&2; exit 1; }
[[ "$DEPLOY_PATH" =~ ^/[a-zA-Z0-9_./-]+$ && "$DEPLOY_PATH" != / && "$DEPLOY_PATH" != *..* ]] || { echo 'DEPLOY_PATH must be an absolute dedicated directory without spaces or parent traversal.' >&2; exit 1; }
[[ -s dist/index.html && -d dist/assets ]] || { echo 'Build dist/ before deploying.' >&2; exit 1; }

command -v ssh >/dev/null
command -v rsync >/dev/null
command -v ssh-agent >/dev/null
command -v ssh-add >/dev/null

umask 077
ssh_dir="$(mktemp -d "${RUNNER_TEMP:-/tmp}/agronex-ssh.XXXXXX")"
agent_started=false
cleanup() {
  if [[ "$agent_started" == true ]]; then
    ssh-agent -k >/dev/null 2>&1 || true
  fi
  rm -rf -- "$ssh_dir"
}
trap cleanup EXIT
printf '%s\n' "$SSH_PRIVATE_KEY" | tr -d '\r' > "$ssh_dir/key"
printf '%s\n' "$SSH_KNOWN_HOSTS" > "$ssh_dir/known_hosts"

# Unlock the key in a dedicated agent; never write the passphrase to disk.
cat > "$ssh_dir/askpass" <<'ASKPASS'
#!/usr/bin/env sh
printf '%s\n' "${SSH_PASSPHRASE:-}"
ASKPASS
chmod 700 "$ssh_dir/askpass"
eval "$(ssh-agent -s)" >/dev/null
agent_started=true
export SSH_ASKPASS="$ssh_dir/askpass"
export SSH_ASKPASS_REQUIRE=force
export DISPLAY=agronex-deploy:0
export SSH_PASSPHRASE="${SSH_PASSPHRASE:-}"
if ! ssh-add "$ssh_dir/key" </dev/null >/dev/null 2>&1; then
  echo 'Unable to load SSH_PRIVATE_KEY. Check the key and SSH_PASSPHRASE.' >&2
  exit 1
fi
unset SSH_PASSPHRASE SSH_ASKPASS SSH_ASKPASS_REQUIRE

cat > "$ssh_dir/config" <<EOF
Host agronex-deploy
  HostName $SSH_HOST
  User $SSH_USER
  Port $SSH_PORT
  IdentityFile "$ssh_dir/key"
  UserKnownHostsFile "$ssh_dir/known_hosts"
  StrictHostKeyChecking yes
  IdentitiesOnly yes
  BatchMode yes
  ConnectTimeout 15
  ServerAliveInterval 15
  ServerAliveCountMax 3
EOF

# The directory must already exist and belong to the deployment user.
ssh -F "$ssh_dir/config" agronex-deploy "test -d '$DEPLOY_PATH' && test -w '$DEPLOY_PATH' && command -v rsync >/dev/null"

export RSYNC_RSH="ssh -F '$ssh_dir/config'"
# Upload assets first; publish the new entry point only after they are available.
# Keep old hashed assets for browsers still using the previous version.
rsync -rz --delay-updates --chmod=D755,F644 --exclude=index.html dist/ "agronex-deploy:$DEPLOY_PATH/"
rsync -rz --delay-updates --chmod=F644 dist/index.html "agronex-deploy:$DEPLOY_PATH/index.html"
echo 'Deployment completed.'
