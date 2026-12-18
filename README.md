# South Zone Championship – Multi-Game Results & vMix L3

A lightweight Node.js app for entering multi-sport match scores and displaying a transparent South Zone Championship match-result lower third in vMix.

## Requirements
- Node.js 18+ (tested design target: Node.js 24)
- Git (optional, for source control)

## Run in VS Code
1. Open this repository folder in VS Code.
2. Open Terminal → New Terminal.
3. Run:
   ```powershell
   node start-server.js
   ```
4. Admin dashboard: http://localhost:8080
5. vMix Web Browser input: http://localhost:8080/vmix-overlay.html
6. Set browser input dimensions to 1920 × 1080.

## LAN / second PC
If vMix is on another PC, replace localhost with the server PC's LAN IPv4 address, for example `http://192.168.1.20:8080/vmix-overlay.html`. Allow Node.js through Windows Firewall on a private network.

## Workflow
- Add or edit fixtures in the dashboard.
- Select a match.
- Click SHOW L3 or HIDE L3.
- Scores and result text are read from the shared Node server, so Chrome and vMix do not depend on sharing browser localStorage.
- Data is stored in `matches.json` beside the server script.

## Notes
- Keep the Node server terminal open during the event.
- The lower third has a transparent page background and uses a navy, gold and Indian tricolour visual theme.
