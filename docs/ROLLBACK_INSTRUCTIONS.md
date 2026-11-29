# Local Rollback and Restore Instructions

No commit, push, merge, or deployment was made. The current development worktree remains intact and uncommitted. Do not run `git reset --hard`, `git checkout --`, or any command that discards its changes.

Package directory:

```text
C:\Users\karti\AppData\Local\AIClinicalSimulatorDeliverables\20261129-162418
```

## Restore the pinned original source safely

Create a separate linked worktree at the pinned base commit. This does not replace or alter the current development worktree:

```powershell
$repo = 'C:\Users\karti\OneDrive\Desktop\Ai clinicalpatient enhanced'
$baseline = 'C:\Users\karti\OneDrive\Desktop\ai-patient-simulator-baseline'
git -C $repo worktree add --detach $baseline 8f7befee219c93409287ee3c2d053f05bf1ec6b8
```

The new directory is the original baseline. Keep the current worktree and package untouched while reviewing it.

## Restore the packaged current source in a separate directory

Extract the ZIP to a new, empty directory; do not extract over the active repository:

```powershell
$package = 'C:\Users\karti\AppData\Local\AIClinicalSimulatorDeliverables\20261129-162418\ai-patient-simulator-source.zip'
$restore = 'C:\Users\karti\OneDrive\Desktop\ai-patient-simulator-restored'
Expand-Archive -LiteralPath $package -DestinationPath $restore
```

The archive intentionally does not contain `.git`, `node_modules`, environment files, build output, or caches. Reinstall dependencies from the included lockfile with `npm ci` before running checks.

## Recreate current source from the pinned commit and patch

Use a separate worktree based on the pinned commit, then apply the patch:

```powershell
$repo = 'C:\Users\karti\OneDrive\Desktop\Ai clinicalpatient enhanced'
$recreated = 'C:\Users\karti\OneDrive\Desktop\ai-patient-simulator-recreated'
$patch = 'C:\Users\karti\AppData\Local\AIClinicalSimulatorDeliverables\20261129-162418\ai-patient-simulator-original-base.patch'
git -C $repo worktree add --detach $recreated 8f7befee219c93409287ee3c2d053f05bf1ec6b8
git -C $recreated apply --binary $patch
```

The ZIP and patch are intended to recreate the same packaged source. Verify file hashes against `source-files-sha256.json` before relying on a restored copy.

## Production rollback

There is no production rollback to perform: Netlify settings and deployments were not changed. The actual production source commit/runtime remain unknown; do not deploy or change hosting configuration without explicit approval.
