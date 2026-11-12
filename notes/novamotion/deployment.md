# Live deployment verification

Live site: https://heyharoon.io/
Admin: https://heyharoon.io/terminal
Release: `20261112T024452Z-design`

- TypeScript validation and ESLint for the new components passed.
- Production build passed; the existing large 3D chunks still produce Vite size warnings.
- Layout/interaction checks passed at 320, 390, 768 and 1440 pixels, including keyboard navigation, Escape/focus, privacy controls, reduced motion and a single saved desk note.
- Public HTTPS homepage, terminal and lab returned 200. All 15 built JavaScript/CSS/worker assets matched their build checksums.
- Real admin login, authenticated summary, logout and anonymous 401 rejection passed.
- Live desktop and phone renders passed, with no JavaScript errors or horizontal overflow.
- Application updated inside the existing unprivileged LXC 101 on local-lvm. Password hash, backend, studio data, nginx/systemd/tunnel configuration and tunnel process were preserved.
- Previous release remains available for rollback: `20261111T210512Z-desk-fix`.

![Live desktop](live-desktop.png)

![Live mobile footer](live-mobile.png)
