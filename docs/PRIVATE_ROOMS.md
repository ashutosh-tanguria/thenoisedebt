# Private rooms in Midnight Library

## Two browsers on the same computer

1. Run `npm ci` from the pack root. Run `npm run dev:rooms` to start the client and room server.
2. Open [the game](http://127.0.0.1:5174/), choose **Private Rooms**, enter a name and choose an avatar, then select **Create room**.
3. Open the invitation in an independent browser profile, a private window, or a second browser. Enter a different name and join. You can also type the six-character code from the title screen. The invite carries the room code.
4. Pick Classic Escape or Pure Hide & Seek, and a one-round, three-round or full-rotation match. Both players choose **Ready**, then the host chooses **Start match**. The game assigns one Collector. Nobody needs to turn on the microphone.
5. In Classic Escape, Debtors hold noise and charge at the stations, then power and enter the service exit. In Pure Hide & Seek they survive the clock. Collectors briefly hold noise for one sonar sweep, go quiet to rearm, and press the action key within tagging range. A tagged Debtor can drop decoys while the hunt continues. Two-player games have no eligible pass partner.
6. After a round, choose **Ready for next round** or wait for the intermission. At match end the host opens the rematch lobby. Collector rotation carries over. To test recovery, refresh one browser during the hunt and compare the role and position before and after. The returning browser uses button input until you enable the microphone again.

Keyboard defaults are WASD or arrow keys, Q for noise, Space for charge/tag/decoy, Shift for Whisper and E for bill passing. Touch players can use the joystick and the on-screen buttons. Settings opened during a private match leave its clock running.

For the production bundle, run `npm run build` and then `npm run start:rooms`. The Vite dev and preview servers forward `/api` and `/ws` to loopback port 3001. The separate legacy `npm run health` command must be stopped if it already occupies that port.

## Two devices on a trusted local network

Replace `192.168.1.42` with the laptop’s LAN address. On the laptop, leave the game server bound to loopback and expose the frontend on the LAN:

```sh
# Terminal 1
ALLOWED_ORIGINS=http://192.168.1.42:5174,http://127.0.0.1:5174 PUBLIC_BASE_URL=http://192.168.1.42:5174 npm run rooms

# Terminal 2
NOISE_DEBT_CLIENT_HOST=0.0.0.0 npm run dev
```

Open `http://192.168.1.42:5174/` on both devices and join the same room. Use the noise button in this setup. Plain LAN HTTP exposes traffic to the network, including room credentials. Only use the HTTP example on a trusted private network. Keep the ports out of router forwarding and check for Wi-Fi client isolation if the devices cannot reach each other.

For microphone access on a phone, put a trusted HTTPS origin in front of the built client. Serve `apps/game/dist` at its root and reverse proxy `/api` and WebSocket upgrades on `/ws` to the loopback room server on port 3001. Set `ALLOWED_ORIGINS` and `PUBLIC_BASE_URL` to the exact HTTPS origin, including a nonstandard port if used. Both devices need to trust its certificate. The browser opens WSS automatically on HTTPS. A same-device localhost origin is normally treated as secure by the browser. [MDN microphone secure-context requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia#security).

Rooms and tokens live in memory. Explicitly leaving revokes your seat. The server stops an away player’s input and gives them 15 seconds to return. Losing the Collector beyond grace ends the round without a score. An unlocked room accepts late arrivals into a waiting lobby. They can ready between rounds for the next round. A room code lets people request entry to an unlocked room. The server issues an independent per-player credential for gameplay and recovery. Lock the room when the invited players have joined. Client-derived loudness is subject to bounds and freshness checks, and remains suitable for casual play.
