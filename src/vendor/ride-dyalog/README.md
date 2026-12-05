Runtime modules from [abrudz/ride-dyalog](https://github.com/abrudz/ride-dyalog),
revision `0794f088a660cf2416c39321f21f6c376bc987b8`, under the included MIT licence.

ArrayBox uses the VM boot, guest, snapshot, Brotli and RIDE transport modules;
it does not embed the RIDE editor. Local changes add VM cleanup and handle RIDE
dialogs and input requests so evaluations cannot leave a hidden prompt waiting.

The matching unkernel SDK is pinned in package.json. The published guest disks,
snapshot, and interpreter/runtime licences are pinned by SHA-256 in
scripts/apl-runtime-lock.json and installed with `npm run setup:apl`.
