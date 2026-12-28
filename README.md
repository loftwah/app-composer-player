# Player

[Open your arcade card](https://app-composer-player.loftwah.workers.dev/). Pick one of four fictional names. Your browser makes an ID for that card. Return in the same browser profile to manage it. Anyone using that browser profile can manage it too.

## Use a card

In [Guess the Year](https://composer.loftwah.com/play/guess-year) or [Arcade Wars](https://composer.loftwah.com/play/arcade-wars), choose **Link player card**. Check the game, name and ID in the new window. Choose **Share card** for that game only. Switch back to play and leave the card window open. Arcade Wars shows the name for player one only. You can stay a guest or disconnect during play. Linking never imports answers, changes a score or copies progress.

Each game needs its own confirmation. Approval replaces an earlier connection to the same game. **Disconnect** ends one session. **Sign out of both games** keeps the card and revokes both sessions. Closing the card window ends its connection. A closed or suspended window may leave an inactive entry visible until expiry. No connection lasts longer than 15 minutes. A new connection always needs fresh approval.

## What stays here

The card and two temporary connection records live in this origin’s local storage, under `arcade.card.1`. The site has no signup form, database, tracking script or gameplay API. A name change keeps the ID and ends active sessions. Export saves JSON with the format version, name and ID only. You cannot sign in with that file. Delete removes the local record and ends both sessions. The next card gets a new ID. Clearing site storage or leaving private browsing can also lose the card. There is no recovery service.

This demo verifies a live display session with the card window. It establishes neither a real person’s identity nor ownership of a device. Someone who controls the browser can change its storage. The profile grants no authority over games, assistant memory or administration. Games may display the two approved fields during a session. They must keep them out of saves, challenge links, analytics and shared images.

## Integration

The [manifest](app.manifest.json) declares a static, display-only interaction. Both games share a trusted HTTPS origin. The browser authenticates the origin and window, not the path. A game label identifies the scope the user approves. It cannot isolate hostile scripts on the same origin. Never extend this interaction to private data or gameplay permissions.

1. Open this site at `/#guess-year` or `/#arcade-wars` from a user gesture. Listen for a fresh ready message from that exact origin and window.
2. Echo its proof, protocol and game with a fresh random challenge and one new MessagePort. Accept messages on that port alone after the handshake. The pending request times out after two minutes.
3. Wait for approval, then send a read with the same challenge, increasing sequence starting at one and a fresh random nonce. Match the entire response and check expiry. The card window checks the live local grant on each read. Its session secret stays here. Leave or return to guest mode on denial, closure, mismatch, expiry or loss of contact.

See [release and cost checks](RELEASE.md). Run `pnpm dev` to try profile management on loopback. Cross-origin approval requires the exact game origin. Blocked popups or unavailable storage leave play in guest mode.
