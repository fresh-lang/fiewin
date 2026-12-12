import { createHmac } from "node:crypto";

// FieWin Real Server-Side Game Engine + Rupayex Gateway Integration (Cloudflare Workers + D1)
const APP_BUILD_ID = "2026-12-13-kraken-3d-2";

// Player/admin HTML is embedded so a Worker deployment can keep the existing static asset bucket intact.
const PLAYER_HTML = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no\" />\n  <title>FieWin — Rupayex Wallet, Card, Casino, Slots & Parity</title>\n  <style>\n    :root {\n      --bg: #090d16; --card: #121929; --card-2: #192238; --text: #f8fafc; --muted: #94a3b8;\n      --green: #10b981; --red: #ef4444; --violet: #a855f7; --gold: #f59e0b; --accent: #38bdf8;\n      --big: #f97316; --small: #3b82f6; --border: rgba(255,255,255,0.08);\n    }\n    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }\n    body { background: var(--bg); color: var(--text); min-height: 100vh; padding-bottom: 86px; }\n    .container { max-width: 500px; margin: 0 auto; padding: 12px; }\n    .topbar {\n      display: flex; justify-content: space-between; align-items: center;\n      background: var(--card); padding: 11px 14px; border-radius: 14px; border: 1px solid var(--border);\n      position: sticky; top: 8px; z-index: 30;\n    }\n    .brand { font-weight: 900; font-size: 18px; letter-spacing: 0.5px; color: var(--accent); }\n    .wallet-box { display: flex; align-items: center; gap: 6px; }\n    .bal { background: var(--card-2); padding: 6px 10px; border-radius: 10px; font-weight: 800; font-size: 13px; color: #34d399; }\n    .btn { border: none; border-radius: 10px; padding: 8px 11px; font-weight: 700; font-size: 12px; cursor: pointer; color: #fff; background: var(--accent); }\n    .btn:active { transform: scale(0.97); }\n    .btn-green { background: var(--green); }\n    .btn-red { background: var(--red); }\n    .btn-violet { background: var(--violet); }\n    .btn-gold { background: var(--gold); color: #090d16; }\n    .btn-big { background: var(--big); }\n    .btn-small { background: var(--small); }\n    .btn-ghost { background: var(--card-2); color: var(--text); border: 1px solid var(--border); }\n    .card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 14px; margin-top: 12px; }\n    .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }\n    .mt-2 { margin-top: 8px; } .mt-3 { margin-top: 12px; }\n    .muted { color: var(--muted); font-size: 12px; }\n    .section-title { font-size: 14px; font-weight: 800; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }\n    .mode-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }\n    .mode-pill { padding: 8px; border-radius: 10px; background: var(--card-2); border: 1px solid var(--border); color: var(--muted); font-weight: 800; font-size: 12px; cursor: pointer; }\n    .mode-pill.active { background: var(--accent); color: #06101d; border-color: transparent; }\n    .timer-banner { display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #0f172a, #1e3a8a); padding: 12px 14px; border-radius: 12px; }\n    .countdown { font-size: 24px; font-weight: 900; color: #fde047; font-variant-numeric: tabular-nums; }\n    .lock-pill { font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 99px; background: rgba(239,68,68,0.2); color: #fca5a5; display: none; }\n    .colour-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }\n    .colour-btn { padding: 11px 6px; border-radius: 12px; font-weight: 800; font-size: 13px; border: none; color: #fff; cursor: pointer; }\n    .size-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }\n    .size-btn { padding: 11px; border-radius: 12px; font-weight: 800; font-size: 14px; border: none; color: #fff; cursor: pointer; }\n    .num-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 10px; }\n    .num-btn { padding: 10px; border-radius: 10px; font-weight: 800; font-size: 15px; border: 1px solid var(--border); background: var(--card-2); color: #fff; cursor: pointer; }\n    .chip { padding: 6px 10px; border-radius: 8px; background: var(--card-2); border: 1px solid var(--border); color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }\n    .chip.active { background: var(--gold); color: #090d16; }\n    input, select { width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border); background: var(--card-2); color: #fff; font-size: 14px; outline: none; }\n    .history-dot { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%; font-size: 11px; font-weight: 800; color: #fff; }\n    .dot-green { background: var(--green); } .dot-red { background: var(--red); } .dot-violet { background: var(--violet); }\n    .game-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }\n    .game-tile { background: var(--card-2); border: 1px solid var(--border); border-radius: 14px; padding: 12px; cursor: pointer; text-align: left; }\n    .game-badge { font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 99px; background: rgba(56,189,248,0.15); color: var(--accent); display: inline-block; }\n    .slot-stage { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; background: #070b14; border: 1px solid rgba(245,158,11,0.35); border-radius: 12px; padding: 12px; margin-top: 10px; }\n    .reel-box { background: var(--card); border-radius: 10px; padding: 14px 6px; text-align: center; font-size: 16px; font-weight: 900; color: #fde047; border: 1px solid var(--border); }\n    .kraken-tile { background:radial-gradient(circle at 80% 10%,rgba(18,180,190,.22),transparent 48%),linear-gradient(145deg,#082c43,#101a35 70%);border:1px solid rgba(52,211,230,.32); }\n    #casinoBox.game-page-active{position:fixed!important;inset:0!important;z-index:9999!important;margin:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;overflow-y:auto!important;overflow-x:hidden!important;border-radius:0!important;padding:14px!important;background:var(--bg,#080d18)!important;box-sizing:border-box!important;overscroll-behavior:contain!important}\n    #casinoBox.game-page-active .section-title,#casinoBox.game-page-active #krakenSoundControls,#casinoBox.game-page-active #casChoiceRow,#casinoBox.game-page-active #casinoDefaultControls,#casinoBox.game-page-active #casOutput{max-width:720px;margin-left:auto;margin-right:auto}\n    #casinoBox.game-page-active #casinoDefaultControls{position:sticky;bottom:0;padding:10px;background:rgba(3,12,25,.96);border:1px solid var(--border);border-radius:12px;z-index:2}\n    #casinoBox.kraken-fullscreen{position:fixed!important;inset:0!important;z-index:80!important;margin:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;overflow-y:auto!important;border-radius:0!important;padding:12px!important;background:radial-gradient(ellipse at 50% 0%,#12617a 0%,#071a31 48%,#030914 100%)!important}\n    #casinoBox.kraken-fullscreen #krakenStage{display:block!important;max-width:620px;margin:10px auto}\n    #casinoBox.kraken-fullscreen .section-title,#casinoBox.kraken-fullscreen #krakenSoundControls,#casinoBox.kraken-fullscreen #casChoiceRow,#casinoBox.kraken-fullscreen #casinoDefaultControls,#casinoBox.kraken-fullscreen #casOutput{max-width:620px;margin-left:auto;margin-right:auto}\n    #casinoBox.kraken-fullscreen #casinoDefaultControls{position:sticky;bottom:0;padding:10px;background:rgba(3,12,25,.96);border:1px solid rgba(103,232,249,.22);border-radius:14px;z-index:2}\n    .kraken-jackpots{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:0 0 9px}.kraken-jackpots div{padding:8px 3px;text-align:center;border-radius:9px;background:linear-gradient(145deg,#443a19,#171d2b);border:1px solid rgba(250,204,21,.35)}.kraken-jackpots small{display:block;font-size:9px;font-weight:950;color:#facc15}.kraken-jackpots b{display:block;font-size:15px;color:#fff1b8}\n    .kraken-grid{grid-template-rows:repeat(4,minmax(0,1fr));gap:4px;padding:6px}.kraken-cell{aspect-ratio:1.12/1;font-size:clamp(17px,5.3vw,28px)}\n    .kraken-stage { margin-top:12px;padding:12px;border-radius:16px;border:1px solid rgba(45,212,191,.35);background:radial-gradient(ellipse at 50% 0%,rgba(14,116,144,.38),transparent 65%),linear-gradient(180deg,#061a2b,#07101f 75%);box-shadow:inset 0 0 35px rgba(8,145,178,.12); }\n    .kraken-head { text-align:center;padding:5px 0 12px;color:#a5f3fc;font-weight:950;letter-spacing:1.2px;text-shadow:0 0 14px rgba(34,211,238,.35); }\n    .kraken-grid { display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;padding:8px;border-radius:12px;background:linear-gradient(180deg,#03101d,#102d42);border:1px solid rgba(103,232,249,.25); }\n    .kraken-cell { display:flex;align-items:center;justify-content:center;min-width:0;aspect-ratio:1/1;border-radius:9px;background:linear-gradient(145deg,#16445a,#0b2034);border:1px solid rgba(165,243,252,.15);font-size:clamp(19px,6vw,30px);box-shadow:inset 0 2px 8px #0008;transition:transform .18s,filter .18s,border-color .18s; }\n    .kraken-cell.spinning { animation:krakenRoll .16s linear infinite alternate;filter:brightness(1.5); }\n    .kraken-cell.win { border-color:#facc15;box-shadow:0 0 13px rgba(250,204,21,.75),inset 0 0 12px rgba(250,204,21,.2);transform:scale(1.04); }\n    @keyframes krakenRoll { from{transform:translateY(-3px);filter:blur(.4px) brightness(1.3)} to{transform:translateY(3px);filter:blur(1px) brightness(1.8)} }\n    .kraken-stage{position:relative;overflow:hidden;margin-top:12px;padding:12px;border-radius:20px;border:2px solid #d6a642;background:radial-gradient(ellipse at 50% 12%,rgba(19,169,198,.42),transparent 48%),radial-gradient(ellipse at 10% 85%,rgba(9,91,130,.55),transparent 48%),linear-gradient(180deg,#062b46 0%,#03172b 55%,#020d1c 100%);box-shadow:0 0 0 3px #402c14,0 12px 32px #000b,inset 0 0 40px #25c4df25}\n.kraken-stage:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.26;background:repeating-radial-gradient(ellipse at 50% 110%,transparent 0 17px,rgba(103,232,249,.16) 18px 19px,transparent 20px 34px);animation:krakenCurrent 9s linear infinite}\n.kraken-head{position:relative;padding:8px 0 14px;color:#fff0b4;font-size:clamp(20px,5vw,29px);font-weight:1000;letter-spacing:2px;text-shadow:0 2px 0 #70430b,0 0 8px #ffcf52,0 0 22px #16d8ef}\n.kraken-grid{position:relative;gap:5px;padding:8px;border-radius:15px;background:linear-gradient(145deg,#f8d77a,#81521c 10%,#24190e 17%,#07314b 22%,#031222 85%,#d39b3b 100%);border:2px solid #f4d27c;box-shadow:0 0 0 2px #5d3b16,0 8px 22px #000b,inset 0 0 18px #53d9ef40}\n.kraken-cell{position:relative;isolation:isolate;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-width:0;aspect-ratio:1/1;border-radius:10px;background:radial-gradient(ellipse at 50% 22%,#2e7894 0%,#123d59 48%,#071b31 100%);border:1px solid #8de8ef88;border-bottom:3px solid #07101d;font-size:clamp(23px,7vw,37px);box-shadow:inset 0 2px 8px #c8f7ff35,inset 0 -7px 12px #0009,0 3px 4px #0009;transition:transform .18s,filter .18s,border-color .18s}\n.kraken-cell:after{content:'';position:absolute;inset:3px;border-radius:7px;border:1px solid #e3faff20;pointer-events:none}\n.kraken-symbol{position:relative;z-index:1;line-height:1.12;filter:drop-shadow(0 3px 2px #000b) drop-shadow(0 0 5px #7eeeff55);transform:translateY(-1px)}\n.kraken-symbol-label{position:relative;z-index:1;margin-top:2px;font-size:clamp(7px,1.8vw,9px);font-weight:1000;letter-spacing:.6px;color:#e9faff;text-shadow:0 2px 2px #000;line-height:1}\n.kraken-cell[data-symbol='KRAKEN']{background:radial-gradient(circle at 50% 35%,#a34bc5,#48216d 62%,#1a1037);border-color:#e8a4ff}\n.kraken-cell[data-symbol='TRIDENT']{background:radial-gradient(circle at 50% 30%,#ffe68a,#a86a16 60%,#45240d);border-color:#ffe08a}\n.kraken-cell[data-symbol='SHIP']{background:radial-gradient(circle at 50% 30%,#f2bd70,#8b4d25 60%,#352016);border-color:#f6c77b}\n.kraken-cell[data-symbol='PEARL']{background:radial-gradient(circle at 50% 30%,#fff,#82d5ed 55%,#235b88);border-color:#d7fbff}\n.kraken-cell[data-symbol='ANCHOR']{background:radial-gradient(circle at 50% 30%,#9ac7d8,#3e647b 58%,#172e45);border-color:#b9e9f4}\n.kraken-cell[data-symbol='SHELL']{background:radial-gradient(circle at 50% 30%,#ffb2b5,#b34d72 58%,#51213c);border-color:#ffc4cf}\n.kraken-cell[data-symbol='SCATTER']{background:radial-gradient(circle at 50% 30%,#fff4a8,#d38b25 58%,#57310d);border-color:#fff0a1}\n.kraken-cell.win{z-index:2;border:2px solid #fff09b;box-shadow:0 0 8px #fff4a8,0 0 20px #ffca28,inset 0 0 16px #ffe58a66;transform:scale(1.055);animation:krakenWinPulse .65s ease-in-out infinite alternate}\n.kraken-jackpots{position:relative;gap:5px;margin:0 0 11px}.kraken-jackpots div{padding:8px 3px;border-radius:11px;background:linear-gradient(145deg,#fff0a6 0%,#b27b24 10%,#34200d 35%,#111c31 100%);border:1px solid #f5d67d;box-shadow:0 3px 8px #0009,inset 0 1px 3px #fff7}.kraken-jackpots small{color:#ffe48a;text-shadow:0 1px 2px #000}.kraken-jackpots b{font-size:clamp(12px,3.7vw,17px);color:#fff6ce;text-shadow:0 1px 3px #000}\n.kraken-result{position:relative;border:1px solid #e9c46c;border-radius:12px;background:linear-gradient(135deg,#173b50,#071729);box-shadow:inset 0 0 16px #42c7dc30,0 4px 12px #0008;color:#fff0b3;font-weight:1000;letter-spacing:.6px}\n.kraken-auto{position:relative}\n@keyframes krakenCurrent{to{background-position:0 80px}}@keyframes krakenWinPulse{to{filter:brightness(1.35);box-shadow:0 0 14px #fff4a8,0 0 26px #ffca28,inset 0 0 18px #ffe58a88}}\n@media(max-width:390px){.kraken-stage{padding:8px}.kraken-grid{gap:3px;padding:5px}.kraken-cell{border-radius:7px}.kraken-symbol-label{font-size:7px}}\n.kraken-auto { display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-top:8px; }\n    .kraken-auto select { background:#10283b;color:#e0f2fe;border:1px solid rgba(103,232,249,.25);border-radius:9px;padding:9px; }\n    .kraken-paytable { margin-top:10px;background:rgba(2,12,22,.65);border:1px solid rgba(103,232,249,.16);border-radius:10px;padding:9px;color:#cbd5e1;font-size:11px; }\n    .kraken-paytable summary { cursor:pointer;color:#a5f3fc;font-weight:800; }\n    .kraken-result { text-align:center;padding:10px;margin-top:9px;border-radius:10px;background:rgba(2,12,22,.6);font-weight:800; }
    /* Kraken HD ocean cabinet — visual-only upgrade; server outcomes and wallet settlement remain unchanged */
    #casinoBox.kraken-fullscreen{padding:0!important;background:#03152d!important;color:#fff}
    #casinoBox.kraken-fullscreen>.section-title{position:sticky;top:0;z-index:8;padding:12px 14px;margin:0 auto!important;max-width:none!important;background:linear-gradient(180deg,#062c54f5,#061a36ed);border-bottom:1px solid #58d8ff55}
    #casinoBox.kraken-fullscreen #casTitle{font-size:15px;letter-spacing:1.2px;color:#baf7ff;text-shadow:0 0 12px #19c9ff}
    #casinoBox.kraken-fullscreen #krakenStage{max-width:520px;width:100%;margin:0 auto;padding:0 10px 150px;background:radial-gradient(ellipse at 50% 12%,#19b9ec 0%,#0875b8 23%,#07355e 53%,#04172e 100%);position:relative;overflow:hidden}
    #casinoBox.kraken-fullscreen #krakenStage:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.48;background:radial-gradient(circle at 12% 22%,#b9faff99 0 2px,transparent 3px),radial-gradient(circle at 82% 31%,#b9faff88 0 3px,transparent 4px),radial-gradient(circle at 30% 60%,#b9faff66 0 2px,transparent 3px),radial-gradient(circle at 90% 76%,#b9faff66 0 2px,transparent 3px);background-size:130px 170px}
    #casinoBox.kraken-fullscreen .kraken-head{font-size:clamp(22px,6vw,32px);line-height:1.1;padding:15px 0 8px;color:#fff2a6;font-weight:1000;text-shadow:0 3px 0 #7a3100,0 0 16px #00cfff;letter-spacing:1px}
    #casinoBox.kraken-fullscreen .kraken-head .muted{color:#d1f7ff;font-size:10px;letter-spacing:2px;margin-top:7px}
    #casinoBox.kraken-fullscreen .kraken-jackpots{grid-template-columns:repeat(3,1fr);gap:5px;position:relative;z-index:1}
    #casinoBox.kraken-fullscreen .kraken-jackpots div{background:linear-gradient(180deg,#082f59,#07142b);border:2px solid #21caff;border-radius:10px;box-shadow:0 0 12px #00bfff55,inset 0 0 12px #00bfff22;padding:7px 2px}
    #casinoBox.kraken-fullscreen .kraken-jackpots div:first-child{grid-column:1/-1;max-width:76%;justify-self:center;width:100%;border-color:#ffc84d;background:linear-gradient(180deg,#8c260d,#3b0c12)}
    #casinoBox.kraken-fullscreen .kraken-jackpots small{font-size:9px;color:#ffe88d;letter-spacing:1px}
    #casinoBox.kraken-fullscreen .kraken-jackpots b{font-size:clamp(14px,4vw,20px);text-shadow:0 1px 4px #000}
    #casinoBox.kraken-fullscreen .kraken-grid{position:relative;z-index:1;gap:3px;padding:5px;border:3px solid #25cfff;border-radius:12px;background:linear-gradient(180deg,#06112c,#080d28);box-shadow:0 0 0 2px #063f79,0 0 24px #00cfff88,inset 0 0 20px #009ddd55}
    #casinoBox.kraken-fullscreen .kraken-cell{aspect-ratio:.91/1;border-radius:4px;background:linear-gradient(145deg,#142e65,#07152f);border:1px solid #3979c9;color:#e7f8ff;font-size:clamp(22px,7vw,36px);text-shadow:0 2px 5px #000;box-shadow:inset 0 0 12px #0009}
    #casinoBox.kraken-fullscreen .kraken-cell.win{background:linear-gradient(145deg,#fff4a5,#e6a72d);border:2px solid #fff2a6;box-shadow:0 0 22px #ffdf42;animation:krakenWinPulse .55s ease-in-out infinite alternate}
    @keyframes krakenWinPulse{to{filter:brightness(1.45);transform:scale(1.06)}}
    #casinoBox.kraken-fullscreen .kraken-result{position:relative;z-index:1;margin:10px 0;background:linear-gradient(90deg,#06264a,#0c5480,#06264a);border:1px solid #48dfff66;border-radius:10px;color:#e9fbff;font-size:14px;letter-spacing:.3px;box-shadow:inset 0 0 18px #00aaff22}
    #casinoBox.kraken-fullscreen .kraken-result.win{font-size:19px;color:#fff1a8;text-shadow:0 0 15px #ffcf33}
    #casinoBox.kraken-fullscreen .kraken-auto{position:relative;z-index:1;justify-content:center;padding:8px;background:#041a33bb;border:1px solid #3ccfff44;border-radius:10px}
    #casinoBox.kraken-fullscreen .kraken-paytable{position:relative;z-index:1;background:#04152bcc}
    #casinoBox.kraken-fullscreen #krakenSoundControls{max-width:520px!important;margin:0 auto 8px!important;padding:8px 12px!important;background:#06294be8!important;border-bottom:1px solid #4ddfff55;border-radius:0!important}
    #casinoBox.kraken-fullscreen #casChoiceRow{max-width:520px!important;margin:0 auto!important;padding:4px 12px 8px!important}
    #casinoBox.kraken-fullscreen #casinoDefaultControls{position:fixed;left:0;right:0;bottom:0;z-index:9;max-width:520px!important;margin:0 auto!important;padding:12px 12px calc(12px + env(safe-area-inset-bottom))!important;justify-content:center;flex-wrap:nowrap;background:linear-gradient(180deg,#06315bee,#03152dfc)!important;border:0;border-top:2px solid #29caff;border-radius:18px 18px 0 0!important;box-shadow:0 -8px 25px #0009}
    #casinoBox.kraken-fullscreen #casinoDefaultControls input{max-width:76px!important;text-align:center;font-weight:900;font-size:18px;color:#fff4b4;border:1px solid #47dfff;background:#061c36}
    #casinoBox.kraken-fullscreen #casinoDefaultControls button{min-height:43px;min-width:42px}
    #casinoBox.kraken-fullscreen #casinoPlayButton{min-width:105px;background:linear-gradient(180deg,#fff06a,#f5a900);color:#271600;font-size:16px;font-weight:1000;border:2px solid #fff0a1;border-radius:50px;text-shadow:0 1px #fff8;box-shadow:0 0 18px #ffc92888}
    #casinoBox.kraken-fullscreen #casOutput{position:relative;z-index:1;padding:8px;color:#d8f5ff;font-size:11px!important}
    @media(min-width:600px){#casinoBox.kraken-fullscreen #krakenStage{padding-left:18px;padding-right:18px}#casinoBox.kraken-fullscreen .kraken-cell{aspect-ratio:1.05/1}}
\n    .kraken-result.win { color:#fde68a;text-shadow:0 0 12px rgba(250,204,21,.4); }\n    .card-chip { display: inline-block; background: #fff; color: #090d16; font-weight: 900; padding: 4px 8px; border-radius: 6px; font-size: 12px; margin-right: 4px; }\n    .card-chip.red-suit { color: #dc2626; }\n    .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: var(--card); border-top: 1px solid var(--border); display: grid; grid-template-columns: repeat(5, 1fr); max-width: 500px; margin: 0 auto; z-index: 30; padding: 6px 4px; }\n    .nav-btn { background: none; border: none; color: var(--muted); font-size: 11px; font-weight: 700; padding: 6px 2px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 3px; }\n    .nav-btn.active { color: var(--accent); }\n    .modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.75); display: none; align-items: center; justify-content: center; padding: 14px; z-index: 50; }\n    .modal-backdrop.open { display: flex; }\n    .modal { background: var(--card); border: 1px solid var(--border); border-radius: 16px; width: 100%; max-width: 440px; padding: 16px; max-height: 90vh; overflow-y: auto; }\n    .list-item { padding: 9px 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 12px; }\n    .list-item:last-child { border-bottom: none; }\n    .toast { position: fixed; bottom: 72px; left: 50%; transform: translateX(-50%); background: #1e293b; color: #fff; padding: 10px 16px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.15); font-size: 13px; font-weight: 600; z-index: 99; display: none; }\n    .stat-box { background: var(--card-2); padding: 12px; border-radius: 12px; flex: 1; text-align: center; }\n  \n\n    /* Fast Parity refresh inspired by the supplied WinGo reference */\n    #tab-wingo{padding:12px;background:linear-gradient(160deg,#101b33,#0b1326 68%,#111b31);border-color:rgba(255,209,102,.2)}\n    .wingo-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}\n    .wingo-brand{font-size:17px;font-weight:950;letter-spacing:1px;color:#ffe08a}\n    .wingo-live{font-size:10px;font-weight:900;letter-spacing:.6px;color:#9fffd9;background:rgba(18,217,149,.12);border:1px solid rgba(18,217,149,.3);padding:5px 9px;border-radius:30px}\n    .mode-switch{background:#0b1428;padding:5px;border:1px solid rgba(255,255,255,.07);border-radius:14px}\n    .mode-pill{min-height:42px;font-size:12px}\n    .timer-banner{min-height:104px;border-radius:16px;padding:13px;background:linear-gradient(120deg,#182c52,#263d77 58%,#4b2d78);position:relative;overflow:hidden}\n    .timer-banner:after{content:\"\";position:absolute;width:130px;height:130px;border-radius:50%;right:-35px;top:-65px;background:rgba(255,255,255,.055)}\n    #periodId{font-size:13px!important;letter-spacing:.35px;overflow-wrap:anywhere;max-width:220px}\n    .countdown{font-size:30px;color:#ffe28b;line-height:1.15}\n    .wingo-recent{display:flex;align-items:center;gap:7px;overflow-x:auto;padding:12px 2px 3px;scrollbar-width:none}\n    .wingo-recent::-webkit-scrollbar{display:none}\n    .wingo-recent .history-dot{width:31px;height:31px;flex:0 0 31px;border:2px solid rgba(255,255,255,.17);box-shadow:0 3px 9px #0005}\n    .wingo-subhead{display:flex;align-items:center;justify-content:space-between;margin:13px 1px 8px;font-size:13px;font-weight:850}\n    .wingo-subhead small{font-size:10px;color:var(--muted);font-weight:600}\n    .colour-grid{gap:9px;margin-top:10px}\n    .colour-btn{min-height:46px;font-size:13px}\n    .size-grid{gap:9px;margin-top:9px}\n    .size-btn{min-height:45px}\n    .num-grid{gap:9px;padding:10px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);border-radius:15px}\n    .num-btn{aspect-ratio:1;border-radius:50%;font-size:18px;padding:0;border:3px solid transparent;box-shadow:0 4px 10px #0004,inset 0 1px 0 #ffffff18}\n    .num-btn:nth-child(3n+1){border-color:#ff657c}.num-btn:nth-child(3n+2){border-color:#15d99a}.num-btn:nth-child(3n){border-color:#ff657c}\n    .stake-panel{margin-top:13px;padding:11px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.07);border-radius:14px}\n    .stake-panel .chip{min-width:53px;text-align:center}\n    #stakeInput{max-width:86px;text-align:center;padding:8px}\n    .wingo-locked{opacity:.48;filter:grayscale(.45);pointer-events:none}\n    .wingo-lock-note{display:none;margin-top:9px;text-align:center;font-size:11px;font-weight:800;color:#ffb6c0;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.22);border-radius:9px;padding:8px}\n    .wingo-lock-note.show{display:block}\n    .wingo-option-selected{outline:3px solid #ffe18a!important;outline-offset:2px;filter:brightness(1.18)}\n    .wingo-confirm-btn{width:100%;margin-top:12px;min-height:48px;font-size:15px;letter-spacing:1px}\n    .wingo-confirm-btn:disabled{opacity:.45;filter:grayscale(1);cursor:not-allowed}\n    #myWingoBets .list-item{padding:11px 2px;font-size:11px}\n    @media(max-width:360px){.mode-pill{font-size:10px;padding:8px 4px}.countdown{font-size:26px}#periodId{max-width:175px;font-size:11px!important}.num-grid{gap:6px}}\n\n    /* FieWin HD visual refresh — presentation only */\n    :root {\n      --bg:#070b18; --card:#111a30; --card-2:#192744; --text:#f8fbff; --muted:#a8b7d2;\n      --green:#12d995; --red:#ff4d6d; --violet:#b56cff; --gold:#ffd166; --accent:#42d9ff;\n      --big:#ff8a3d; --small:#438cff; --border:rgba(150,190,255,.17);\n    }\n    body {\n      background:\n        radial-gradient(ellipse at 15% 0%,rgba(40,115,255,.22),transparent 38%),\n        radial-gradient(ellipse at 95% 25%,rgba(157,74,255,.16),transparent 34%),\n        linear-gradient(160deg,#060914 0%,#0a1226 55%,#080d1b 100%);\n      background-attachment:fixed;\n    }\n    .container{padding:14px 12px 22px}\n    .topbar,.card,.modal {\n      background:linear-gradient(145deg,rgba(23,37,67,.97),rgba(12,20,39,.98));\n      border:1px solid rgba(118,177,255,.2);\n      box-shadow:0 12px 34px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.045);\n      backdrop-filter:blur(14px);\n    }\n    .topbar{border-radius:18px;padding:13px 15px}\n    .brand{font-size:21px;letter-spacing:1.2px;text-shadow:0 0 18px rgba(66,217,255,.48)}\n    .bal{background:linear-gradient(135deg,#0e4b42,#126c58);border:1px solid rgba(18,217,149,.35);color:#b8ffe7}\n    .btn{border-radius:12px;padding:10px 13px;box-shadow:0 5px 14px rgba(0,0,0,.2);transition:transform .16s,filter .16s}\n    .btn:hover,.colour-btn:hover,.size-btn:hover,.game-tile:hover,.num-btn:hover{filter:brightness(1.13);transform:translateY(-1px)}\n    .btn-green{background:linear-gradient(135deg,#0fc98a,#079b70)}\n    .btn-red{background:linear-gradient(135deg,#ff5b72,#d92e59)}\n    .btn-violet{background:linear-gradient(135deg,#c16bff,#803ce0)}\n    .btn-gold{background:linear-gradient(135deg,#ffe18a,#f2a928);color:#1b1720}\n    .btn-big{background:linear-gradient(135deg,#ff9a52,#e95b28)}\n    .btn-small{background:linear-gradient(135deg,#55a7ff,#315de0)}\n    .section-title{font-size:15px;letter-spacing:.2px}\n    .timer-banner{background:linear-gradient(120deg,#12244b,#263f82 58%,#452c82);border:1px solid rgba(116,168,255,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.1)}\n    .countdown{font-size:29px;text-shadow:0 0 18px rgba(253,224,71,.45)}\n    .mode-pill{padding:10px;border-radius:12px}\n    .mode-pill.active{background:linear-gradient(135deg,#52e5ff,#3194ff);color:#061426;box-shadow:0 5px 18px rgba(66,217,255,.25)}\n    .colour-btn,.size-btn{border-radius:14px;padding:13px 7px;box-shadow:0 7px 18px rgba(0,0,0,.24);border:1px solid rgba(255,255,255,.13)}\n    .num-btn{border-radius:12px;padding:13px 8px;background:linear-gradient(145deg,#26385e,#172541);border-color:rgba(139,183,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}\n    .chip{border-radius:10px;padding:8px 12px}\n    .chip.active{background:linear-gradient(135deg,#ffe18a,#f2a928);box-shadow:0 4px 14px rgba(255,209,102,.2)}\n    input,select{background:#101d36;border-color:rgba(130,177,255,.25);border-radius:12px}\n    input:focus,select:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(66,217,255,.12)}\n    .game-tile{background:linear-gradient(145deg,#20345b,#121e37);border-color:rgba(132,179,255,.2);border-radius:16px;padding:15px;min-height:112px;box-shadow:0 8px 20px rgba(0,0,0,.2)}\n    .game-badge{background:rgba(66,217,255,.14);border:1px solid rgba(66,217,255,.2)}\n    .slot-stage{background:linear-gradient(145deg,#080d1c,#172548);border:1px solid rgba(255,209,102,.4);box-shadow:inset 0 0 24px rgba(255,190,60,.08)}\n    .reel-box{font-size:24px;min-height:66px;display:grid;place-items:center;background:linear-gradient(145deg,#24385f,#111b32);border:1px solid rgba(255,209,102,.25);text-shadow:0 0 14px rgba(255,209,102,.5)}\n    .card-chip{box-shadow:0 4px 10px rgba(0,0,0,.25);padding:7px 10px}\n    .bottom-nav{background:rgba(11,19,37,.96);border-top:1px solid rgba(119,171,255,.2);backdrop-filter:blur(18px);padding:8px 4px calc(8px + env(safe-area-inset-bottom));box-shadow:0 -8px 28px rgba(0,0,0,.3)}\n    .nav-btn{font-size:11px;gap:4px}\n    .nav-btn span{font-size:19px}\n    .nav-btn.active{color:#65e5ff;text-shadow:0 0 12px rgba(66,217,255,.35)}\n    .history-dot{box-shadow:0 3px 10px rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.18)}\n    .stat-box{background:linear-gradient(145deg,#21365e,#14213c);border:1px solid var(--border)}\n    .modal{border-radius:20px}\n    .toast{background:#172846;border-color:rgba(100,190,255,.3);box-shadow:0 8px 24px rgba(0,0,0,.35)}\n    @media(min-width:520px){.container{padding-top:20px}.topbar{margin-bottom:4px}.card{padding:17px}}\n    @media(prefers-reduced-motion:no-preference){.countdown{animation:fwPulse 2.2s ease-in-out infinite}@keyframes fwPulse{50%{opacity:.82}}}\n\n  \n    /* FieWin luxury visual polish — CSS only; existing features and logic unchanged */\n    :root{\n      --bg:#09090d;--card:#15151b;--card-2:#202027;--text:#fffaf0;--muted:#b8b2a6;\n      --green:#16b981;--red:#f0445e;--violet:#a855f7;--gold:#f5c451;--accent:#f5c451;\n      --big:#f28b36;--small:#477fe8;--border:rgba(245,196,81,.19);\n    }\n    body{\n      background:\n        radial-gradient(ellipse at 8% 0%,rgba(244,63,94,.16),transparent 36%),\n        radial-gradient(ellipse at 95% 20%,rgba(245,196,81,.12),transparent 34%),\n        linear-gradient(160deg,#09090d 0%,#111016 54%,#09090d 100%);\n      background-attachment:fixed;\n    }\n    .container{padding:14px 12px 24px}\n    .topbar,.card,.modal{\n      background:linear-gradient(145deg,rgba( thirty,30,37,.98),rgba(17,16,22,.98));\n      background:linear-gradient(145deg,rgba(35,32,37,.98),rgba(17,16,22,.98));\n      border:1px solid rgba(245,196,81,.2);\n      box-shadow:0 14px 36px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.055);\n      backdrop-filter:blur(16px);\n    }\n    .topbar{border-radius:19px;padding:13px 15px}\n    .brand{font-size:22px;letter-spacing:1.1px;color:#f5c451;text-shadow:0 0 18px rgba(245,196,81,.28)}\n    .bal{background:linear-gradient(135deg,#473416,#76551b);border:1px solid rgba(245,196,81,.34);color:#ffe7a3}\n    .btn{border-radius:12px;padding:10px 13px;box-shadow:0 5px 15px rgba(0,0,0,.24);transition:transform .18s,filter .18s,box-shadow .18s}\n    .btn:hover,.colour-btn:hover,.size-btn:hover,.game-tile:hover,.num-btn:hover{filter:brightness(1.12);transform:translateY(-2px)}\n    .btn-green{background:linear-gradient(135deg,#18c58c,#07875f)}\n    .btn-red{background:linear-gradient(135deg,#ff6278,#cf2448)}\n    .btn-violet{background:linear-gradient(135deg,#bd73ff,#7839d5)}\n    .btn-gold{background:linear-gradient(135deg,#ffe18a,#d49b2e);color:#211708}\n    .btn-big{background:linear-gradient(135deg,#ff9c50,#df5428)}\n    .btn-small{background:linear-gradient(135deg,#61adff,#315bd3)}\n    .btn-ghost{background:linear-gradient(135deg,#29262c,#1b1920);border:1px solid rgba(245,196,81,.2)}\n    .section-title{font-size:15px;letter-spacing:.25px}\n    .timer-banner{background:linear-gradient(120deg,#2a171c,#51202a 58%,#30200f);border:1px solid rgba(245,196,81,.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 8px 22px rgba(0,0,0,.2)}\n    .countdown{font-size:29px;color:#ffdf85;text-shadow:0 0 18px rgba(245,196,81,.42)}\n    .mode-pill{padding:10px;border-radius:12px;background:linear-gradient(145deg,#29252a,#1b1920)}\n    .mode-pill.active{background:linear-gradient(135deg,#ffe18a,#d49b2e);color:#211708;box-shadow:0 5px 18px rgba(245,196,81,.2)}\n    .colour-btn,.size-btn{border-radius:14px;padding:13px 7px;box-shadow:0 7px 18px rgba(0,0,0,.26);border:1px solid rgba(255,255,255,.12)}\n    .num-btn{border-radius:12px;padding:13px 8px;background:linear-gradient(145deg,#302b32,#1a1820);border-color:rgba(245,196,81,.17);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}\n    .chip{border-radius:10px;padding:8px 12px;background:linear-gradient(145deg,#29252b,#1b1920)}\n    .chip.active{background:linear-gradient(135deg,#ffe18a,#d49b2e);color:#211708;box-shadow:0 4px 14px rgba(245,196,81,.2)}\n    input,select{background:#19171e;border-color:rgba(245,196,81,.2);border-radius:12px}\n    input:focus,select:focus{border-color:#f5c451;box-shadow:0 0 0 3px rgba(245,196,81,.12)}\n    .game-tile{background:linear-gradient(145deg,#34252b,#19171e);border-color:rgba(245,196,81,.2);border-radius:17px;padding:15px;min-height:116px;box-shadow:0 9px 22px rgba(0,0,0,.25)}\n    .game-badge{background:rgba(245,196,81,.13);border:1px solid rgba(245,196,81,.22);color:#ffdc83}\n    .slot-stage{background:linear-gradient(145deg,#0d0c11,#2b2015);border:1px solid rgba(245,196,81,.4);box-shadow:inset 0 0 24px rgba(245,196,81,.08)}\n    .reel-box{font-size:24px;min-height:68px;display:grid;place-items:center;background:linear-gradient(145deg,#3a2c20,#1b1716);border:1px solid rgba(245,196,81,.27);color:#ffe18a;text-shadow:0 0 14px rgba(245,196,81,.4)}\n    .bottom-nav{background:rgba(17,15,20,.97);border-top:1px solid rgba(245,196,81,.2);backdrop-filter:blur(18px);padding:8px 4px calc(8px + env(safe-area-inset-bottom));box-shadow:0 -8px 28px rgba(0,0,0,.38)}\n    .nav-btn.active{color:#ffd36c;text-shadow:0 0 12px rgba(245,196,81,.28)}\n    .history-dot{box-shadow:0 3px 10px rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.18)}\n    .stat-box{background:linear-gradient(145deg,#342a23,#1b1920);border:1px solid var(--border);border-radius:14px}\n    .modal{border-radius:21px}\n    .toast{background:#282027;border-color:rgba(245,196,81,.3);box-shadow:0 8px 24px rgba(0,0,0,.4)}\n    a{color:#ffd36c}\n    button:focus-visible{outline:2px solid #f5c451;outline-offset:3px}\n    @media(min-width:520px){.container{padding-top:20px}.topbar{margin-bottom:4px}.card{padding:17px}}\n    @media(prefers-reduced-motion:no-preference){\n      .countdown{animation:fwGoldPulse 2.4s ease-in-out infinite}\n      @keyframes fwGoldPulse{50%{opacity:.82;text-shadow:0 0 24px rgba(245,196,81,.65)}}\n    }\n\n    .home-hero-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:13px}.home-crown{font-weight:950;letter-spacing:1.5px;color:#ffe08a;text-shadow:0 0 14px rgba(245,196,81,.4)}.home-trusted{font-size:10px;font-weight:900;letter-spacing:.7px;color:#b9f8d8;border:1px solid rgba(80,220,160,.35);background:rgba(20,160,110,.12);padding:6px 9px;border-radius:20px}.home-feature-tile{min-height:92px}\n    .home-hero{padding:20px 17px;border-radius:17px;background:radial-gradient(circle at 90% 0%,rgba(245,196,81,.2),transparent 45%),linear-gradient(135deg,#382127,#17151b 70%);border:1px solid rgba(245,196,81,.25)}\n    .home-kicker{font-size:10px;letter-spacing:2px;font-weight:900;color:#f5c451}.home-title{font-size:27px;font-weight:950;letter-spacing:-.7px;margin:8px 0 5px;color:#fff5df}\n    .home-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n    .home-tile{display:flex;flex-direction:column;align-items:flex-start;gap:6px;text-align:left;padding:14px;border-radius:15px;background:linear-gradient(145deg,#30242a,#1b191f);border:1px solid rgba(245,196,81,.2);color:var(--text);cursor:pointer;min-height:108px}\n    .home-tile span{font-size:23px}.home-tile strong{font-size:13px}.home-tile small{font-size:11px;color:var(--muted)}\n    .home-wallet,.home-account{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px;border:1px solid var(--border);border-radius:14px;background:var(--card-2)}\n    .home-balance{font-size:23px;font-weight:950;color:#ffe18a;margin-top:3px}\n    .profile-head{display:flex;align-items:center;gap:13px;padding:15px;border-radius:15px;background:linear-gradient(135deg,#382a25,#1d1920);border:1px solid rgba(245,196,81,.2)}\n    .profile-avatar{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#ffe18a,#b87922);color:#211708;font-size:24px;font-weight:950}\n    .profile-name{font-size:18px;font-weight:900}.profile-stat{font-size:17px;font-weight:900;color:#ffe18a;margin-top:5px}\n    .bottom-nav{grid-template-columns:repeat(6,minmax(0,1fr))}.nav-btn{font-size:10px;white-space:nowrap}\n    @media(max-width:370px){.nav-btn{font-size:9px}.nav-btn span{font-size:17px}.home-wallet{align-items:flex-start;flex-direction:column}}\n\n    /* Unified true-black + champagne-gold theme */\n    :root{--bg:#050505;--card:#101010;--card-2:#191919;--text:#fff;--muted:#aaa;--gold:#f2c45c;--accent:#f2c45c;--border:rgba(242,196,92,.22)}\n    html,body{background:#050505!important;color:#fff}\n    body{background:radial-gradient(ellipse at 50% -12%,rgba(242,196,92,.10),transparent 42%),#050505!important}\n    .topbar,.card,.modal,.home-wallet,.home-account,.home-tile,.game-tile,.stat-box,.profile-head,.profileHistoryPanel{\n      background:linear-gradient(145deg,#171717,#090909)!important;border-color:rgba(242,196,92,.22)!important;\n      box-shadow:0 10px 28px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.035)!important\n    }\n    .brand,.section-title,.profile-stat,.home-balance{color:#f2c45c}\n    .bal,.btn-gold,.mode-pill.active,.chip.active{background:linear-gradient(135deg,#ffe49a,#c89432)!important;color:#1b1406!important}\n    .btn,.colour-btn,.size-btn,.chip,.nav-btn,.home-tile,.game-tile{transition:all .18s ease}\n    .btn:active,.colour-btn:active,.size-btn:active,.chip:active,.nav-btn:active,.home-tile:active,.game-tile:active{transform:scale(.97)}\n    .btn-ghost,.mode-pill,.chip,.num-btn{background:linear-gradient(145deg,#222,#111)!important;color:#fff;border:1px solid rgba(242,196,92,.22)!important}\n    .btn-green{background:linear-gradient(135deg,#1b9d70,#086346)!important;color:#fff}\n    .btn-red{background:linear-gradient(135deg,#e94b5d,#a91e35)!important;color:#fff}\n    .btn-violet{background:linear-gradient(135deg,#8852c9,#4e267e)!important;color:#fff}\n    .btn-big{background:linear-gradient(135deg,#bd7330,#793b18)!important}\n    .btn-small{background:linear-gradient(135deg,#456eb9,#263f78)!important}\n    input,select{background:#111!important;color:#fff!important;border:1px solid rgba(242,196,92,.24)!important}\n    .bottom-nav{background:rgba(5,5,5,.98)!important;border-top:1px solid rgba(242,196,92,.24)!important}\n    .nav-btn.active{color:#f2c45c!important}\n    .timer-banner{background:linear-gradient(120deg,#15110a,#282014)!important;border:1px solid rgba(242,196,92,.3)}\n    .slot-stage{background:#080808!important}.reel-box{background:linear-gradient(145deg,#292116,#111)!important;color:#ffe49a}\n    .home-hero{background:radial-gradient(circle at 90% 0%,rgba(242,196,92,.14),transparent 45%),linear-gradient(135deg,#21180d,#090909 70%)!important}\n    button:focus-visible,a:focus-visible{outline:2px solid #f2c45c;outline-offset:3px}\n    .service-modal-copy{line-height:1.55;color:#ddd;font-size:13px;margin-top:8px}\n\n    /* Services: reliable tap targets and readable black/gold styling */\n    .service-tile{width:100%;min-height:58px;padding:15px 13px!important;text-align:left!important;display:flex;align-items:center;gap:9px;color:#fff!important;font-size:13px;font-weight:800;line-height:1.35;background:linear-gradient(145deg,#181818,#080808)!important;border:1px solid rgba(242,196,92,.32)!important;border-radius:14px;cursor:pointer;appearance:none;-webkit-appearance:none;}\n    .service-tile:hover,.service-tile:focus-visible{border-color:#f2c45c!important;color:#ffe49a!important;box-shadow:0 0 0 2px rgba(242,196,92,.12),0 8px 20px rgba(0,0,0,.35)!important;outline:none}\n    .service-tile:active{transform:scale(.98)}\n    #serviceModal .modal{background:linear-gradient(145deg,#171717,#080808)!important;color:#fff!important;border:1px solid rgba(242,196,92,.38)!important}\n    #serviceTitle{color:#f2c45c!important}\n    #serviceBody{color:#f1f1f1!important}\n    #serviceActions{display:flex;gap:9px;flex-wrap:wrap}\n\n    .vip-modal .modal{max-width:560px;background:linear-gradient(145deg,#171717,#080808)!important;color:#fff;border:1px solid rgba(242,196,92,.4)!important}\n    .vip-hero{padding:18px;border-radius:16px;background:linear-gradient(120deg,#3b2108,#17120a 60%,#292018);border:1px solid #8b6429}\n    .vip-level-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}\n    .vip-level{padding:12px;border-radius:12px;background:#151515;border:1px solid #51401f;text-align:left;color:#fff}\n    .vip-level.current{border-color:#f2c45c;box-shadow:inset 0 0 0 1px #f2c45c}\n    .vip-level strong{display:block;color:#f2c45c;font-size:15px}\n    .vip-level small{display:block;color:#ddd;margin-top:5px}\n    .vip-progress{height:9px;background:#39332a;border-radius:20px;overflow:hidden;margin-top:10px}\n    .vip-progress>span{display:block;height:100%;background:linear-gradient(90deg,#c18b32,#ffe39a);width:0}\n    .vip-tabs{display:flex;gap:8px;margin:12px 0}\n    .vip-tabs button{flex:1}\n    .vip-note{font-size:12px;color:#d6d0c4;line-height:1.5}\n\n  \n    /* Game Record: single source of truth */\n    .record-columns{display:grid;grid-template-columns:minmax(0,1.5fr) 48px 58px minmax(0,1fr);gap:5px;padding:9px 4px;background:rgba(255,255,255,.07);border-radius:9px;text-align:center;font-size:11px;font-weight:900;color:#dbeafe}\n    .record-columns span:first-child{text-align:left}\n    #resultHistory.record-grid{display:flex;flex-direction:column;gap:0;max-height:240px;min-height:36px;overflow-y:auto;overflow-x:hidden;width:100%;padding-bottom:3px}\n    #resultHistory.record-grid .result-feed-row{display:grid;grid-template-columns:minmax(0,1.5fr) 48px 58px minmax(0,1fr);gap:5px;min-height:40px;align-items:center;width:100%;box-sizing:border-box}\n    #resultHistory.record-grid .record-cell{min-width:0;min-height:36px;display:flex;align-items:center;justify-content:center;padding:5px 2px;box-sizing:border-box;border-bottom:1px solid rgba(255,255,255,.08);font-size:10px;font-weight:800;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n    #resultHistory.record-grid .period-cell{justify-content:flex-start;text-align:left;color:#a8b7d2;font-size:9px;font-variant-numeric:tabular-nums}\n    #resultHistory.record-grid .result-number{width:26px;height:26px}\n    #resultHistory.record-grid .result-size{font-size:10px;font-weight:900}\n    #resultHistory.record-grid .result-colour{font-size:9px;font-weight:900;overflow-wrap:anywhere;white-space:normal}\n    #resultHistory.record-grid .result-size.big{color:#ffbf69}\n    #resultHistory.record-grid .result-size.small{color:#81d9ff}\n    #resultHistory.record-grid .result-colour.green{color:#42d69b}\n    #resultHistory.record-grid .result-colour.red{color:#ff6c79}\n    #resultHistory.record-grid .result-colour.violet{color:#c39bff}\n    #resultHistory.record-grid .record-empty{padding:12px}\n    .stake-input-wrap{flex:1 1 100%;min-height:54px;margin-top:5px;padding:0 14px;border-radius:15px}\n    #stakeInput{font-size:21px!important;min-height:48px}\n    .my-bet-history{margin-top:16px;padding:13px;border:1px solid rgba(66,217,255,.22);border-radius:15px;background:linear-gradient(145deg,rgba(19,39,70,.78),rgba(10,18,36,.92))}\n    .record-history-tabs{display:flex;gap:8px;margin:14px 0 10px;padding:4px;border-radius:12px;background:#0b1426;border:1px solid rgba(66,217,255,.18)}\n    .record-history-tab{flex:1;min-height:40px;border:0;border-radius:9px;background:transparent;color:#9fb0ca;font-weight:900;font-size:12px}\n    .record-history-tab.active{background:linear-gradient(135deg,#0e7490,#2563eb);color:#fff;box-shadow:0 3px 12px #0005}\n    #recordTabPanel .result-feed-card{margin-top:0}\n    #betTabPanel.my-bet-history{margin-top:0}\n    #myWingoBets{max-height:230px;overflow-y:auto}\n    #myWingoBets .list-item{padding:11px 2px;font-size:11px}\n    .round-alert{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9999;display:none;align-items:center;justify-content:center;padding:0;background:transparent;backdrop-filter:none;pointer-events:none;width:min(280px,86vw)}\n    .round-alert.show{display:flex;animation:alertFade .18s ease-out}\n    .round-alert-card{width:100%;padding:22px 18px;text-align:center;border-radius:22px;background:radial-gradient(circle at 50% 0%,rgba(86,160,255,.28),transparent 48%),linear-gradient(145deg,#101a35,#171c43 62%,#281b49);border:1px solid rgba(120,190,255,.72);box-shadow:0 16px 48px #000c,0 0 28px rgba(75,155,255,.3),inset 0 1px 0 rgba(255,255,255,.14);animation:timerPulse .9s ease-in-out infinite alternate}\n    .round-alert-kicker{font-size:10px;font-weight:950;letter-spacing:2.5px;color:#80d7ff}\n    .round-alert-title{margin-top:9px;font-weight:800;color:#f0f6ff}\n    .round-alert-count{font-size:82px;line-height:1.15;font-weight:1000;color:#fff;text-shadow:0 0 12px rgba(95,190,255,.8),0 0 32px rgba(95,130,255,.65);font-variant-numeric:tabular-nums}\n    .round-alert-note{font-size:11px;color:#b8c9ed}\n    @keyframes timerPulse{from{box-shadow:0 16px 42px #000b,0 0 18px rgba(75,155,255,.22)}to{box-shadow:0 16px 50px #000d,0 0 34px rgba(75,155,255,.48)}}\n    @keyframes alertFade{from{opacity:0}to{opacity:1}}\n    /* Ocean Pick-inspired Kraken cabinet: original styling, same server-authoritative game */\n    #casinoBox.kraken-fullscreen #krakenStage{background:radial-gradient(ellipse at 50% 12%,#39d9e9 0%,#087eaf 26%,#06406c 58%,#03172f 100%)}\n    #casinoBox.kraken-fullscreen .ocean-pick-kicker{font-size:10px;letter-spacing:3px;color:#aaf8ff;font-weight:950;text-shadow:0 0 12px #00d9ff;margin-bottom:7px}\n    #casinoBox.kraken-fullscreen .ocean-pick-title{font-size:clamp(25px,7vw,38px);font-weight:1000;letter-spacing:1px;color:#ffe99a;text-shadow:0 3px 0 #71300c,0 0 18px #00dfff;line-height:1.05}\n    #casinoBox.kraken-fullscreen .ocean-pick-sub{font-size:9px;letter-spacing:1.25px;color:#e1fbff;font-weight:900;margin:8px 0 5px}\n    #casinoBox.kraken-fullscreen .kraken-stage:after{content:"🐠     🫧       🐟       🫧      🐠";display:block;text-align:center;letter-spacing:7px;font-size:20px;opacity:.82;padding:7px 0 2px;text-shadow:0 0 12px #2ceaff}\n    #casinoBox.kraken-fullscreen .kraken-jackpots div{background:linear-gradient(180deg,#07527a,#062443);border-color:#57eaff;box-shadow:0 0 14px #00cfff66,inset 0 0 14px #00cfff33}\n    #casinoBox.kraken-fullscreen .kraken-jackpots div:first-child{background:linear-gradient(180deg,#a84b12,#4a1b13);border-color:#ffe17a}\n    #casinoBox.kraken-fullscreen .kraken-cell{background:radial-gradient(circle at 35% 25%,#2a6e9a,#071d3a 72%);border-color:#59d8ed;box-shadow:inset 0 0 13px #00101f,0 2px 5px #0008}\n
    /* Original scalable underwater artwork for the existing Kraken game */
    #casinoBox.kraken-fullscreen #krakenStage.kraken-stage{
      background-image:linear-gradient(180deg,rgba(2,20,48,.18),rgba(2,16,42,.72)),url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%201600%201000%22%3E%0A%3Cdefs%3E%0A%20%3ClinearGradient%20id%3D%22sea%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%2318c8f5%22%2F%3E%3Cstop%20offset%3D%22.35%22%20stop-color%3D%22%23075b9d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2303152f%22%2F%3E%3C%2FlinearGradient%3E%0A%20%3CradialGradient%20id%3D%22glow%22%3E%3Cstop%20stop-color%3D%22%2375f5ff%22%20stop-opacity%3D%22.8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%230876c9%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%0A%20%3ClinearGradient%20id%3D%22gold%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23fff6a4%22%2F%3E%3Cstop%20offset%3D%22.45%22%20stop-color%3D%22%23f6a51d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%238a3b08%22%2F%3E%3C%2FlinearGradient%3E%0A%20%3ClinearGradient%20id%3D%22tent%22%20x2%3D%22.8%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23ff65dc%22%2F%3E%3Cstop%20offset%3D%22.45%22%20stop-color%3D%22%23a20d9d%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2334075e%22%2F%3E%3C%2FlinearGradient%3E%0A%20%3Cfilter%20id%3D%22shine%22%3E%3CfeGaussianBlur%20stdDeviation%3D%228%22%2F%3E%3C%2Ffilter%3E%0A%3C%2Fdefs%3E%0A%3Crect%20width%3D%221600%22%20height%3D%221000%22%20fill%3D%22url(%23sea)%22%2F%3E%0A%3Cellipse%20cx%3D%22800%22%20cy%3D%2270%22%20rx%3D%22800%22%20ry%3D%22300%22%20fill%3D%22url(%23glow)%22%2F%3E%0A%3Cg%20fill%3D%22%23b7f7ff%22%20opacity%3D%22.45%22%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%22160%22%20r%3D%2210%22%2F%3E%3Ccircle%20cx%3D%22145%22%20cy%3D%22260%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22320%22%20cy%3D%2290%22%20r%3D%228%22%2F%3E%3Ccircle%20cx%3D%221280%22%20cy%3D%22170%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%221450%22%20cy%3D%22300%22%20r%3D%226%22%2F%3E%3Ccircle%20cx%3D%221180%22%20cy%3D%2270%22%20r%3D%225%22%2F%3E%3Ccircle%20cx%3D%22540%22%20cy%3D%22210%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%221030%22%20cy%3D%22270%22%20r%3D%229%22%2F%3E%3C%2Fg%3E%0A%3Cg%20stroke%3D%22%23b8f9ff%22%20stroke-width%3D%224%22%20fill%3D%22none%22%20opacity%3D%22.5%22%3E%3Ccircle%20cx%3D%22150%22%20cy%3D%22400%22%20r%3D%2224%22%2F%3E%3Ccircle%20cx%3D%22190%22%20cy%3D%22350%22%20r%3D%2212%22%2F%3E%3Ccircle%20cx%3D%221390%22%20cy%3D%22430%22%20r%3D%2230%22%2F%3E%3Ccircle%20cx%3D%221320%22%20cy%3D%22360%22%20r%3D%2214%22%2F%3E%3Ccircle%20cx%3D%22410%22%20cy%3D%22440%22%20r%3D%2218%22%2F%3E%3Ccircle%20cx%3D%221120%22%20cy%3D%22390%22%20r%3D%2220%22%2F%3E%3C%2Fg%3E%0A%3C!--%20distant%20ship%20silhouette%20--%3E%0A%3Cg%20fill%3D%22%23071b39%22%20opacity%3D%22.7%22%3E%3Cpath%20d%3D%22M1290%20290h250l-34%2038h-185z%22%2F%3E%3Cpath%20d%3D%22M1350%20290V110h8v180M1430%20290V80h8v210M1500%20290V145h7v145%22%2F%3E%3Cpath%20d%3D%22M1360%20115l-90%20120h90zM1440%2085l-75%20135h75zM1510%20150l-65%20105h65z%22%2F%3E%3C%2Fg%3E%0A%3C!--%20coral%20reefs%20--%3E%0A%3Cg%20fill%3D%22%23ff5a91%22%3E%3Cpath%20d%3D%22M0%20920q40-120%2025-210q55%2045%2042%20150q20-90%2065-130q-5%20110-40%20190z%22%2F%3E%3Cpath%20d%3D%22M1450%201000q-20-150%2035-250q20%20100%2015%20160q40-130%2085-160v250z%22%2F%3E%3C%2Fg%3E%0A%3Cg%20fill%3D%22%2321e2d1%22%3E%3Cpath%20d%3D%22M70%201000q40-160%205-260q70%2060%2055%20180q40-120%2085-150q0%20130-65%20230z%22%2F%3E%3Cpath%20d%3D%22M1350%201000q50-170%2025-270q70%2070%2065%20190q45-120%20100-145q-5%20120-65%20225z%22%2F%3E%3C%2Fg%3E%0A%3Cg%20fill%3D%22%23f6bd37%22%3E%3Cpath%20d%3D%22M0%201000q80-100%20130-210q-10%20120-70%20210z%22%2F%3E%3Cpath%20d%3D%22M1500%201000q30-110%20100-220v220z%22%2F%3E%3C%2Fg%3E%0A%3C!--%20kraken%20body%20--%3E%0A%3Cellipse%20cx%3D%22800%22%20cy%3D%22250%22%20rx%3D%22220%22%20ry%3D%22155%22%20fill%3D%22%233b075b%22%20opacity%3D%22.5%22%20filter%3D%22url(%23shine)%22%2F%3E%0A%3Cg%20stroke%3D%22%235a087b%22%20stroke-width%3D%2222%22%20stroke-linecap%3D%22round%22%20fill%3D%22none%22%3E%0A%20%3Cpath%20d%3D%22M680%20250C520%2080%20470%20180%20550%20290S430%20390%20340%20300%22%2F%3E%0A%20%3Cpath%20d%3D%22M710%20280C570%20190%20540%20350%20620%20390S540%20480%20420%20430%22%2F%3E%0A%20%3Cpath%20d%3D%22M750%20300C690%20180%20680%20390%20760%20420S720%20510%20620%20500%22%2F%3E%0A%20%3Cpath%20d%3D%22M920%20250C1080%2080%201130%20180%201050%20290S1170%20390%201260%20300%22%2F%3E%0A%20%3Cpath%20d%3D%22M890%20280C1030%20190%201060%20350%20980%20390S1060%20480%201180%20430%22%2F%3E%0A%20%3Cpath%20d%3D%22M850%20300C910%20180%20920%20390%20840%20420S880%20510%20980%20500%22%2F%3E%0A%3C%2Fg%3E%0A%3Cg%20stroke%3D%22url(%23tent)%22%20stroke-width%3D%2215%22%20stroke-linecap%3D%22round%22%20fill%3D%22none%22%3E%0A%20%3Cpath%20d%3D%22M680%20250C520%2080%20470%20180%20550%20290S430%20390%20340%20300%22%2F%3E%0A%20%3Cpath%20d%3D%22M710%20280C570%20190%20540%20350%20620%20390S540%20480%20420%20430%22%2F%3E%0A%20%3Cpath%20d%3D%22M750%20300C690%20180%20680%20390%20760%20420S720%20510%20620%20500%22%2F%3E%0A%20%3Cpath%20d%3D%22M920%20250C1080%2080%201130%20180%201050%20290S1170%20390%201260%20300%22%2F%3E%0A%20%3Cpath%20d%3D%22M890%20280C1030%20190%201060%20350%20980%20390S1060%20480%201180%20430%22%2F%3E%0A%20%3Cpath%20d%3D%22M850%20300C910%20180%20920%20390%20840%20420S880%20510%20980%20500%22%2F%3E%0A%3C%2Fg%3E%0A%3Cg%20fill%3D%22%23ffd0fa%22%3E%3Ccircle%20cx%3D%22555%22%20cy%3D%22225%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%22590%22%20cy%3D%22315%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%22650%22%20cy%3D%22370%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%221045%22%20cy%3D%22225%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%221010%22%20cy%3D%22315%22%20r%3D%227%22%2F%3E%3Ccircle%20cx%3D%22950%22%20cy%3D%22370%22%20r%3D%227%22%2F%3E%3C%2Fg%3E%0A%3Cpath%20d%3D%22M650%20135q150-120%20300%200l-35%20170q-115%20100-230%200z%22%20fill%3D%22%238d0d8b%22%20stroke%3D%22%23ff5bd7%22%20stroke-width%3D%229%22%2F%3E%0A%3Cpath%20d%3D%22M685%20165q50-45%2095%200l-15%2050q-45%2025-80%200zM820%20165q50-45%2095%200l-15%2050q-45%2025-80%200z%22%20fill%3D%22%23ffdb45%22%2F%3E%0A%3Cellipse%20cx%3D%22735%22%20cy%3D%22188%22%20rx%3D%2222%22%20ry%3D%2230%22%20fill%3D%22%23ffea73%22%2F%3E%3Cellipse%20cx%3D%22865%22%20cy%3D%22188%22%20rx%3D%2222%22%20ry%3D%2230%22%20fill%3D%22%23ffea73%22%2F%3E%0A%3Cellipse%20cx%3D%22735%22%20cy%3D%22190%22%20rx%3D%229%22%20ry%3D%2220%22%20fill%3D%22%2311152d%22%2F%3E%3Cellipse%20cx%3D%22865%22%20cy%3D%22190%22%20rx%3D%229%22%20ry%3D%2220%22%20fill%3D%22%2311152d%22%2F%3E%0A%3Cpath%20d%3D%22M740%20270q60%2055%20120%200q-60%2080-120%200%22%20fill%3D%22%2331052f%22%20stroke%3D%22%23ff6bd9%22%20stroke-width%3D%227%22%2F%3E%0A%3C!--%20treasure%20chest%20--%3E%0A%3Cg%20transform%3D%22translate(95%20700)%22%3E%3Crect%20x%3D%220%22%20y%3D%2275%22%20width%3D%22210%22%20height%3D%22130%22%20rx%3D%2218%22%20fill%3D%22%237c350c%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%2215%22%2F%3E%3Cpath%20d%3D%22M-5%2080q5-105%20110-105t110%20105z%22%20fill%3D%22%23a54a10%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%2214%22%2F%3E%3Cpath%20d%3D%22M100%2015v180%22%20stroke%3D%22%23ffd45a%22%20stroke-width%3D%2214%22%2F%3E%3Crect%20x%3D%2275%22%20y%3D%22105%22%20width%3D%2260%22%20height%3D%2270%22%20rx%3D%2212%22%20fill%3D%22%23f5b62f%22%20stroke%3D%22%23fff0a0%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M20%20205l-20%2035h210l-20-35%22%20fill%3D%22%238b3a0c%22%20stroke%3D%22%23f9c84a%22%20stroke-width%3D%229%22%2F%3E%3C%2Fg%3E%0A%3C!--%20fish%20--%3E%0A%3Cg%20transform%3D%22translate(1280%20650)%22%20fill%3D%22%23ffd34e%22%20stroke%3D%22%23fff0a0%22%20stroke-width%3D%225%22%3E%3Cpath%20d%3D%22M0%200q75-70%20150%200q-75%2070-150%200l-45%2045v-90z%22%2F%3E%3Ccircle%20cx%3D%22112%22%20cy%3D%22-10%22%20r%3D%227%22%20fill%3D%22%2308264a%22%2F%3E%3C%2Fg%3E%0A%3Cg%20transform%3D%22translate(330%20570)%20scale(.65)%22%20fill%3D%22%2339dcff%22%20stroke%3D%22%23c7fbff%22%20stroke-width%3D%225%22%3E%3Cpath%20d%3D%22M0%200q75-70%20150%200q-75%2070-150%200l-45%2045v-90z%22%2F%3E%3Ccircle%20cx%3D%22112%22%20cy%3D%22-10%22%20r%3D%227%22%20fill%3D%22%2308264a%22%2F%3E%3C%2Fg%3E%0A%3C!--%20light%20rays%20--%3E%0A%3Cg%20fill%3D%22%23a7f8ff%22%20opacity%3D%22.1%22%3E%3Cpath%20d%3D%22M180%200h90l260%201000h-120z%22%2F%3E%3Cpath%20d%3D%22M600%200h70l80%201000h-100z%22%2F%3E%3Cpath%20d%3D%22M1150%200h80l-160%201000h-100z%22%2F%3E%3C%2Fg%3E%0A%3C%2Fsvg%3E')!important;
      background-size:cover!important;background-position:center top!important;background-repeat:no-repeat!important;
      border:2px solid rgba(91,226,255,.8)!important;box-shadow:0 0 24px rgba(0,209,255,.42),inset 0 0 35px rgba(0,14,38,.42)!important;
    }
    #casinoBox.kraken-fullscreen .kraken-grid{background:linear-gradient(180deg,rgba(1,20,48,.83),rgba(2,10,31,.9))!important;border:2px solid #f4bf48!important;box-shadow:0 0 18px rgba(255,191,57,.32),inset 0 0 16px #001!important}
    #casinoBox.kraken-fullscreen .kraken-cell{background:linear-gradient(145deg,rgba(11,72,115,.92),rgba(3,22,55,.96))!important;border:1px solid rgba(110,230,255,.72)!important}
    #casinoBox.kraken-fullscreen .kraken-head{padding-top:140px!important}
    @media(max-width:520px){#casinoBox.kraken-fullscreen .kraken-head{padding-top:110px!important}}
\n</style>\n</head>\n<body>\n  <div class=\"container\">\n    <div class=\"topbar\">\n      <div>\n        <div class=\"brand\">FieWin</div>\n        <div class=\"muted\" id=\"userLabel\">Guest</div>\n      </div>\n      <div class=\"wallet-box\" id=\"authActions\">\n        <button class=\"btn btn-ghost\" onclick=\"openAuthModal('login')\">Login</button>\n        <button class=\"btn btn-gold\" onclick=\"openAuthModal('register')\">Join</button>\n      </div>\n      <div class=\"wallet-box\" id=\"walletActions\" style=\"display:none;\">\n        <div class=\"bal\" id=\"walletBal\">₹0.00</div>\n        <button class=\"btn btn-green\" onclick=\"openModal('depositModal')\">Deposit</button>\n        <button class=\"btn btn-ghost\" onclick=\"openModal('withdrawModal')\">Withdraw</button>\n      </div>\n    </div>\n\n    <div id=\"tab-home\" class=\"card\">\n      <div class=\"home-hero\"><div class=\"home-hero-top\"><span class=\"home-crown\">♛ FIEWIN</span><span class=\"home-trusted\">🛡 TRUSTED</span></div><div class=\"home-kicker\">WELCOME BACK</div><div class=\"home-title\">Premium Experience</div><div class=\"muted\">Your games and account, all in one place.</div><div class=\"row mt-3\"><button class=\"btn btn-gold\" onclick=\"switchTab('wingo')\">Play Parity</button><button class=\"btn btn-ghost\" onclick=\"switchTab('wallet')\">My Wallet</button></div></div>\n      <div class=\"section-title mt-3\"><span>Quick Access</span><span class=\"muted\">Choose a section</span></div>\n      <div class=\"home-grid\">\n        <button class=\"home-tile\" onclick=\"switchTab('wingo')\"><span>🎯</span><strong>Fast Parity</strong><small>1 &amp; 3 minute rounds</small></button>\n        <button class=\"home-tile\" onclick=\"switchTab('casino')\"><span>🎰</span><strong>Casino</strong><small>Slots and tables</small></button>\n        <button class=\"home-tile\" onclick=\"switchTab('cards')\"><span>🃏</span><strong>Card Games</strong><small>Teen Patti and Rummy</small></button>\n        <button class=\"home-tile\" onclick=\"switchTab('promo')\"><span>🎁</span><strong>Invite &amp; Rewards</strong><small>Referral and daily check-in</small></button>\n      </div>\n      <div class=\"home-grid mt-3\"><button class=\"home-tile home-feature-tile\" onclick=\"switchTab('promo')\"><span>👑</span><strong>Refer &amp; Earn</strong><small>Invite friends and view rewards</small></button><button class=\"home-tile home-feature-tile\" onclick=\"switchTab('promo')\"><span>🎁</span><strong>Daily Bonus</strong><small>Open promotions and daily check-in</small></button></div>\n      <div class=\"home-wallet mt-3\"><div><div class=\"muted\">WALLET BALANCE</div><div class=\"home-balance\" id=\"homeBalance\">₹0.00</div></div><div class=\"row\"><button class=\"btn btn-green\" onclick=\"openModal('depositModal')\">Deposit</button><button class=\"btn btn-ghost\" onclick=\"openModal('withdrawModal')\">Withdraw</button></div></div>\n      <div class=\"home-account mt-3\"><div><div class=\"muted\">YOUR ACCOUNT</div><strong id=\"homeUserName\">Guest</strong><div class=\"muted\" id=\"homeUserPhone\">Login to see your account details</div></div><button class=\"btn btn-ghost\" onclick=\"switchTab('profile')\">View Profile</button></div>\n    </div>\n\n    <div id=\"tab-wingo\" class=\"card\">\n      <div class=\"wingo-head\"><div class=\"wingo-brand\">🎯 FAST PARITY</div><span class=\"wingo-live\">● LIVE ROUNDS</span></div>\n      <div class=\"mode-switch\">\n        <button class=\"mode-pill active\" id=\"mode1M\" onclick=\"setWingoMode('1M')\">⚡ 1 Minute</button>\n        <button class=\"mode-pill\" id=\"mode3M\" onclick=\"setWingoMode('3M')\">◷ 3 Minutes</button>\n      </div>\n      <div class=\"timer-banner\">\n        <div><div class=\"muted\">CURRENT PERIOD</div><div style=\"font-weight:900;font-size:15px;margin-top:5px\" id=\"periodId\">--</div><span class=\"lock-pill\" id=\"lockPill\">BETTING LOCKED</span></div>\n        <div style=\"text-align:right;z-index:1\"><div class=\"muted\">TIME LEFT</div><div class=\"countdown\" id=\"countdown\">--s</div><div class=\"muted\">Next result soon</div></div>\n      </div>\n      <div id=\"wingoBetBoard\">\n        <div class=\"wingo-subhead\"><span>Choose Colour</span><small>Select multiple options</small></div>\n        <div class=\"colour-grid\">\n          <button class=\"colour-btn btn-green\" onclick=\"selectWingoBet('COLOUR','GREEN',this)\">GREEN <small>1.96×</small></button>\n          <button class=\"colour-btn btn-violet\" onclick=\"selectWingoBet('COLOUR','VIOLET',this)\">VIOLET <small>4.5×</small></button>\n          <button class=\"colour-btn btn-red\" onclick=\"selectWingoBet('COLOUR','RED',this)\">RED <small>1.96×</small></button>\n        </div>\n        <div class=\"wingo-subhead\"><span>Choose Size</span><small>Select multiple options · Big: 5–9 · Small: 0–4</small></div>\n        <div class=\"size-grid\">\n          <button class=\"size-btn btn-big\" onclick=\"selectWingoBet('SIZE','BIG',this)\">BIG · 1.96×</button>\n          <button class=\"size-btn btn-small\" onclick=\"selectWingoBet('SIZE','SMALL',this)\">SMALL · 1.96×</button>\n        </div>\n        <div class=\"wingo-subhead\"><span>Choose Number</span><small>0 to 9</small></div>\n        <div class=\"num-grid\">\n          <button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','0',this)\">0</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','1',this)\">1</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','2',this)\">2</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','3',this)\">3</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','4',this)\">4</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','5',this)\">5</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','6',this)\">6</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','7',this)\">7</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','8',this)\">8</button><button class=\"num-btn\" onclick=\"selectWingoBet('NUMBER','9',this)\">9</button>\n        </div>\n        <div class=\"stake-panel\">\n          <div class=\"wingo-subhead\" style=\"margin-top:0\"><span>Bet Amount</span><small>Select stake</small></div>\n          <div class=\"row\">\n            <button class=\"chip active\" onclick=\"setStake(10, this)\">₹10</button><button class=\"chip\" onclick=\"setStake(50, this)\">₹50</button><button class=\"chip\" onclick=\"setStake(100, this)\">₹100</button><button class=\"chip\" onclick=\"setStake(500, this)\">₹500</button>\n            <label class=\"stake-input-wrap\"><span>₹</span><input type=\"number\" id=\"stakeInput\" value=\"10\" min=\"10\" step=\"1\" inputmode=\"numeric\" placeholder=\"Type bet amount\" aria-label=\"Type bet amount\" oninput=\"currentStake=Math.max(10,Number(this.value)||10);document.querySelectorAll('#wingoBetBoard .chip').forEach(c=>c.classList.remove('active'))\" onchange=\"currentStake=Math.max(10,Number(this.value)||10);this.value=currentStake\" /></label>\n          </div>\n          <div class=\"muted mt-2\">Select multiple numbers, colours and sizes in one round. Each selected option uses your selected stake.</div>\n        </div>\n        <button type=\"button\" class=\"btn btn-gold wingo-confirm-btn\" id=\"wingoConfirmBtn\" onclick=\"confirmWingoBet()\" disabled>BET NOW</button>\n        <div class=\"wingo-lock-note\" id=\"wingoLockNote\">🔒 Betting is closed for this round. Please wait for the next round.</div>\n      </div>\n      <div class=\"record-history-tabs\"><button type=\"button\" id=\"recordTabBtn\" class=\"record-history-tab active\" onclick=\"showWingoHistoryTab('record')\">Game Record</button><button type=\"button\" id=\"betTabBtn\" class=\"record-history-tab\" onclick=\"showWingoHistoryTab('bets')\">Bet History</button></div><div id=\"recordTabPanel\"><div class=\"result-feed-card\">\n        <div class=\"section-title\"><span>Game Record</span><small class=\"muted\">Latest result updates</small></div>\n        <div class=\"record-columns\"><span>Period</span><span>Number</span><span>Size</span><span>Colour</span></div>\n        <div id=\"resultHistory\" class=\"result-feed\"><div class=\"muted\">Loading results…</div></div>\n      </div>\n      </div><div id=\"betTabPanel\" class=\"my-bet-history\" style=\"display:none\"><div id=\"myWingoBets\"><div class=\"muted\">Login to view your bet history</div></div></div>\n    </div>\n\n    <div id=\"roundAlert\" class=\"round-alert\" aria-live=\"assertive\"><div class=\"round-alert-card\"><div class=\"round-alert-kicker\">ROUND CLOSING</div><div class=\"round-alert-title\">Betting closes in</div><div id=\"roundAlertCount\" class=\"round-alert-count\">5</div><div class=\"round-alert-note\">Please wait for the next round</div></div></div>\n    <div id=\"tab-casino\" class=\"card\" style=\"display:none;\">\n      <div class=\"section-title\"><span>Slots & Real Deck Casino Tables</span></div>\n      <div class=\"game-grid\">\n        <div class=\"game-tile\" onclick=\"openGame('SLOTS')\">\n          <span class=\"game-badge\">UP TO 10X</span>\n          <div style=\"font-weight:800;margin-top:6px;\">777 Royal Slots</div>\n          <div class=\"muted\">3-reel spin machine</div>\n        </div>\n        <div class=\"game-tile kraken-tile\" onclick=\"openGame('POWER_OF_KRAKEN_I')\">\n          <span class=\"game-badge\">5 REELS · 1,024 WAYS</span>\n          <div style=\"font-weight:900;margin-top:6px;\">🌊 POWER OF THE KRAKEN I</div>\n          <div class=\"muted\">Undersea 5×4 · 1,024 ways</div>\n        </div>\n        <div class=\"game-tile\" onclick=\"openGame('DRAGON_TIGER')\">\n          <span class=\"game-badge\">52-CARD DECK</span>\n          <div style=\"font-weight:800;margin-top:6px;\">Dragon vs Tiger</div>\n          <div class=\"muted\">High card wins (1.95x)</div>\n        </div>\n        <div class=\"game-tile\" onclick=\"openGame('ANDAR_BAHAR')\">\n          <span class=\"game-badge\">JOKER DRAW</span>\n          <div style=\"font-weight:800;margin-top:6px;\">Andar Bahar</div>\n          <div class=\"muted\">Joker rank match (1.9x)</div>\n        </div>\n      </div>\n      <div id=\"casinoBox\" class=\"card\" style=\"display:none;background:var(--card-2);\">\n        <div class=\"section-title\">\n          <span id=\"casTitle\">Game</span>\n          <button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"closeCasino()\">Close</button>\n        </div>\n        <div id=\"krakenSoundControls\" class=\"row mt-2\" style=\"justify-content:space-between;align-items:center;background:rgba(255,255,255,.04);padding:9px;border-radius:10px;\"><button id=\"krakenSoundToggle\" class=\"btn btn-ghost\" onclick=\"toggleKrakenSound()\">🔇 SOUND OFF</button><label class=\"muted\" style=\"display:flex;align-items:center;gap:8px;\">Volume <input aria-label=\"Slot sound volume\" type=\"range\" min=\"0\" max=\"100\" value=\"65\" style=\"width:105px;padding:0;\" oninput=\"setKrakenVolume(this.value)\" /></label></div>\n        <div id=\"casChoiceRow\" class=\"row mt-2\"></div>\n        <div id=\"slotStage\" class=\"slot-stage\" style=\"display:none;\">\n          <div class=\"reel-box\" id=\"reel0\">7</div>\n          <div class=\"reel-box\" id=\"reel1\">7</div>\n          <div class=\"reel-box\" id=\"reel2\">7</div>\n        </div>\n        <div id=\"krakenStage\" class=\"kraken-stage\" style=\"display:none;\">\n          <div class=\"kraken-head\"><div class=\"ocean-pick-kicker\">🌊 OCEAN PICK • TREASURE HUNT</div><div class=\"ocean-pick-title\">POWER OF THE KRAKEN</div><div class=\"ocean-pick-sub\">PICK YOUR LUCKY FISH · DISCOVER OCEAN TREASURE</div><div class=\"muted\">5 REELS · 4 ROWS · 1,024 WAYS</div></div>\n          <div class=\"kraken-jackpots\"><div><small>GRAND</small><b>—</b></div><div><small>MAJOR</small><b>—</b></div><div><small>MINOR</small><b>—</b></div><div><small>MINI</small><b>—</b></div></div>\n          <div class=\"kraken-grid\">\n          <div class=\"kraken-cell\" id=\"krakenCell0\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell1\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell2\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell3\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell4\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell5\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell6\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell7\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell8\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell9\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell10\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell11\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell12\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell13\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell14\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell15\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell16\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell17\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell18\">🫧</div>\n          <div class=\"kraken-cell\" id=\"krakenCell19\">🫧</div>\n          </div>\n          <div id=\"krakenResult\" class=\"kraken-result\">Choose your bet and press SPIN</div>\n          <div class=\"kraken-auto\"><select id=\"krakenAutoCount\" aria-label=\"Auto spin count\"><option value=\"10\">AUTO ×10</option><option value=\"25\">AUTO ×25</option><option value=\"50\">AUTO ×50</option></select><button class=\"btn btn-ghost\" onclick=\"startKrakenAuto()\">AUTO PLAY</button><button class=\"btn btn-ghost\" onclick=\"stopKrakenAuto()\">STOP</button><label class=\"muted\"><input id=\"krakenTurbo\" type=\"checkbox\" /> TURBO</label></div>\n          <details class=\"kraken-paytable\"><summary>PAYTABLE & GAME INFORMATION</summary><div style=\"margin-top:8px;line-height:1.65;\">Five reels, four rows and 1,024 ways layout. Kraken substitutes for regular symbols; Scatter is counted anywhere.<div class=\"muted\">Existing FieWin reconstructed payout table is retained; official paytable values are not verified.</div></div></details>\n        </div>\n        <div class=\"row mt-2\" id=\"casinoDefaultControls\">\n          <button class=\"btn btn-ghost\" onclick=\"changeKrakenBet(-10)\" aria-label=\"Decrease bet\">−</button><input type=\"number\" id=\"casAmount\" value=\"20\" min=\"10\" max=\"100000\" step=\"10\" style=\"max-width:120px;\" /><button class=\"btn btn-ghost\" onclick=\"changeKrakenBet(10)\" aria-label=\"Increase bet\">+</button>\n          <button id=\"casinoPlayButton\" class=\"btn btn-gold\" onclick=\"playCasino()\">Play Round</button>\n        </div>\n        <div id=\"casOutput\" class=\"mt-3\" style=\"font-size:13px;\"></div>\n      </div>\n    </div>\n\n    <div id=\"tab-cards\" class=\"card\" style=\"display:none;\">\n      <div class=\"section-title\"><span>Teen Patti & Rummy Card Tables</span></div>\n      <div class=\"game-grid\">\n        <div class=\"game-tile\" onclick=\"openGame('TEEN_PATTI')\">\n          <span class=\"game-badge\">3-CARD HAND</span>\n          <div style=\"font-weight:800;margin-top:6px;\">Teen Patti Showdown</div>\n          <div class=\"muted\">Trail &gt; Pure Seq &gt; Seq &gt; Color &gt; Pair</div>\n        </div>\n        <div class=\"game-tile\" onclick=\"openGame('RUMMY')\">\n          <span class=\"game-badge\">7-CARD RUMMY</span>\n          <div style=\"font-weight:800;margin-top:6px;\">Rummy Deadwood</div>\n          <div class=\"muted\">Melds &amp; runs reduce deadwood</div>\n        </div>\n      </div>\n      <div id=\"cardsBox\" class=\"card\" style=\"display:none;background:var(--card-2);\">\n        <div class=\"section-title\">\n          <span id=\"crdTitle\">Card Table</span>\n          <button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"document.getElementById('cardsBox').style.display='none'\">Close</button>\n        </div>\n        <div class=\"row mt-2\">\n          <input type=\"number\" id=\"crdAmount\" value=\"20\" min=\"10\" style=\"max-width:120px;\" />\n          <button class=\"btn btn-gold\" onclick=\"playCards()\">Deal Cards</button>\n        </div>\n        <div id=\"crdOutput\" class=\"mt-3\" style=\"font-size:13px;\"></div>\n      </div>\n    </div>\n\n    <div id=\"tab-promo\" class=\"card\" style=\"display:none;\">\n      <div class=\"section-title\"><span>FieWin Invite &amp; Daily Check-in</span></div>\n      <div class=\"card\" style=\"background:var(--card-2);\">\n        <div style=\"font-weight:800;\">Invite Friends & Earn</div>\n        <div class=\"muted mt-1\">Share your referral link on WhatsApp and invite friends to FieWin.</div>\n        <div class=\"mt-2\"><input id=\"myReferralLink\" readonly value=\"\" placeholder=\"Your referral link will appear here\" style=\"width:100%;\" /></div>\n        <div class=\"row mt-2\"><button class=\"btn btn-green\" style=\"flex:1;\" onclick=\"shareReferralWhatsApp()\">WhatsApp Share</button><button class=\"btn btn-gold\" style=\"flex:1;\" onclick=\"copyReferralLink()\">Copy Referral Link</button></div>\n      </div>\n      <div class=\"row\">\n        <div class=\"stat-box\">\n          <div class=\"muted\">My Invite Code</div>\n          <div style=\"font-weight:900;font-size:16px;color:var(--accent);margin-top:4px;\" id=\"myInviteCode\">--</div>\n        </div>\n        <div class=\"stat-box\">\n          <div class=\"muted\">Team Members</div>\n          <div style=\"font-weight:900;font-size:16px;margin-top:4px;\" id=\"myTeamCount\">0</div>\n        </div>\n      </div>\n      <div class=\"card\" style=\"background:var(--card-2);\">\n        <div class=\"row\" style=\"justify-content:space-between;\">\n          <div>\n            <div class=\"muted\">Unclaimed Commission</div>\n            <div style=\"font-weight:900;font-size:18px;color:#34d399;\" id=\"commBal\">₹0.00</div>\n          </div>\n          <button class=\"btn btn-green\" onclick=\"claimCommission()\">Transfer to Wallet</button>\n        </div>\n        <div class=\"muted mt-2\">Earn 5% on friend's deposit approval + 1% on every bet!</div>\n      </div>\n      <div class=\"card\" style=\"background:var(--card-2);\">\n        <div class=\"row\" style=\"justify-content:space-between;\">\n          <div>\n            <div style=\"font-weight:800;\">Daily Check-In Bonus</div>\n            <div class=\"muted\" id=\"streakText\">Streak: 0 days</div>\n          </div>\n          <button class=\"btn btn-gold\" id=\"checkinBtn\" onclick=\"doCheckin()\">Claim Daily</button>\n        </div>\n      </div>\n    </div>\n\n    <div id=\"tab-wallet\" class=\"card\" style=\"display:none;\">\n      <div id=\"walletGuestGate\" class=\"home-hero\" style=\"display:none;\">\n        <div class=\"home-kicker\">FIEWIN WALLET</div>\n        <div class=\"home-title\" style=\"font-size:22px;\">Login to view your wallet</div>\n        <div class=\"muted\">Sign in to see your balance and use wallet services.</div>\n        <div class=\"row mt-3\"><button class=\"btn btn-gold\" onclick=\"openAuthModal('login')\">Login</button><button class=\"btn btn-ghost\" onclick=\"openAuthModal('register')\">Create Account</button></div>\n      </div>\n      <div id=\"walletMemberContent\" style=\"display:none;\">\n        <div class=\"section-title\"><span>My Wallet</span><span class=\"game-badge\">FIEWIN</span></div>\n        <div class=\"card\" style=\"background:var(--card-2);text-align:center;padding:22px;\">\n          <div class=\"muted\">Total Balance</div>\n          <div id=\"walletPageBalance\" style=\"font-size:30px;font-weight:950;color:#facc15;margin:8px 0;\">₹0.00</div>\n          <div class=\"row mt-3\"><button class=\"btn btn-green\" onclick=\"openModal('depositModal')\">Deposit</button><button class=\"btn btn-ghost\" onclick=\"openModal('withdrawModal')\">Withdraw</button></div>\n        </div>\n        <div class=\"muted mt-3\">Transaction history is available in Account.</div>\n      </div>\n    </div>\n    <div id=\"tab-profile\" class=\"card\" style=\"display:none;\">\n      <div class=\"section-title\"><span>My Account</span><span class=\"game-badge\">PROFILE</span></div>\n      <div class=\"card\" style=\"background:linear-gradient(135deg,#32120d,#171717);border:1px solid #70411b;\">\n        <div class=\"profile-head\">\n          <div class=\"profile-avatar\" id=\"profileAvatar\">G</div>\n          <div style=\"min-width:0;flex:1;\">\n            <div class=\"profile-name\" id=\"profileName\">Guest</div>\n            <div class=\"muted\" id=\"profilePhone\">Login to view member details</div>\n            <div class=\"muted\" style=\"font-size:11px;margin-top:5px;\">VIP 0 · UID: <span id=\"profileUid\">—</span></div>\n          </div>\n        </div>\n        <div class=\"row mt-3\" style=\"justify-content:space-between;align-items:center;\">\n          <div><div class=\"muted\">Wallet</div><div class=\"profile-stat\" id=\"profileBalance\">₹0.00</div></div>\n          <button class=\"btn btn-gold\" onclick=\"switchTab('wallet')\">Enter Wallet</button>\n        </div>\n        <div class=\"row mt-3\"><button class=\"btn btn-green\" onclick=\"openModal('depositModal')\">Deposit</button><button class=\"btn btn-ghost\" onclick=\"openModal('withdrawModal')\">Withdraw</button><button class=\"btn btn-ghost\" onclick=\"openService('VIP')\">VIP</button></div>\n      </div>\n      <div class=\"section-title mt-3\"><span>History</span></div>\n      <div class=\"home-grid\">\n        <button class=\"card\" style=\"text-align:left;background:var(--card-2);\" onclick=\"showProfileHistory('game')\"><strong>🎮 Game History</strong><div class=\"muted\">My game history</div></button>\n        <button class=\"card\" style=\"text-align:left;background:var(--card-2);\" onclick=\"showProfileHistory('transaction')\"><strong>💳 Transaction</strong><div class=\"muted\">My transaction history</div></button>\n        <button class=\"card\" style=\"text-align:left;background:var(--card-2);\" onclick=\"showProfileHistory('deposit')\"><strong>⬇️ Deposit</strong><div class=\"muted\">My deposit history</div></button>\n        <button class=\"card\" style=\"text-align:left;background:var(--card-2);\" onclick=\"showProfileHistory('withdraw')\"><strong>⬆️ Withdraw</strong><div class=\"muted\">My withdraw history</div></button>\n      </div>\n      <div id=\"profileHistoryPanel\" class=\"card mt-3\" style=\"display:none;background:var(--card-2);\">\n        <div class=\"row\" style=\"justify-content:space-between;align-items:center;\"><strong id=\"profileHistoryTitle\">History</strong><button class=\"btn btn-ghost\" style=\"padding:4px 10px;\" onclick=\"document.getElementById('profileHistoryPanel').style.display='none'\">Close</button></div>\n        <div id=\"profileGameHistory\" style=\"display:none;\" class=\"mt-2\"><div id=\"gameHistoryList\" class=\"muted\">Open this section to load your recent game transactions.</div></div>\n        <div id=\"profileTransactionHistory\" style=\"display:none;\" class=\"mt-2\"><div id=\"txList\"><div class=\"muted\">Loading transactions…</div></div></div>\n        <div id=\"profileDepositHistory\" style=\"display:none;\" class=\"mt-2\"><div id=\"depositList\"><div class=\"muted\">Loading deposits…</div></div></div>\n        <div id=\"profileWithdrawHistory\" style=\"display:none;\" class=\"mt-2\"><div id=\"withdrawList\"><div class=\"muted\">Loading withdrawals…</div></div></div>\n      </div>\n      <div class=\"section-title mt-3\"><span>Services</span></div>\n      <div class=\"home-grid\">\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Notifications')\">🔔 Notification</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Gifts')\">🎁 Gifts</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Top-up Coupons')\">🎟️ My Top-Up Coupons</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Game Statistics')\">📊 Game statistics</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Language')\">🌐 Language (English)</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Settings')\">⚙️ Settings</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Feedback')\">💬 Feedback</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Announcements')\">📢 Announcement</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Customer Service')\">🎧 Customer Service</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Beginner Guide')\">📘 Beginner's Guide</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('Account Security')\">🔐 Account Security</button>\n        <button type=\"button\" class=\"card service-tile\" onclick=\"openService('About FieWin')\">ℹ️ About us</button>\n      </div>\n      <button class=\"btn btn-red mt-3\" id=\"profileLoginBtn\" style=\"width:100%;\" onclick=\"openAuthModal('login')\">Login / Join</button>\n      <button class=\"btn btn-ghost mt-3\" id=\"logoutBtn\" style=\"width:100%;display:none;\" onclick=\"logoutUser()\">Log Out</button>\n    </div>\n  </div>\n\n  <div class=\"bottom-nav\">\n    <button class=\"nav-btn active\" data-tab=\"home\" onclick=\"switchTab('home')\"><span>🏠</span>Home</button>\n    <button class=\"nav-btn\" data-tab=\"wingo\" onclick=\"switchTab('wingo')\"><span>🎯</span>Parity</button>\n    <button class=\"nav-btn\" data-tab=\"casino\" onclick=\"switchTab('casino')\"><span>🎰</span>Casino</button>\n    <button class=\"nav-btn\" data-tab=\"cards\" onclick=\"switchTab('cards')\"><span>🃏</span>Cards</button>\n    <button class=\"nav-btn\" data-tab=\"wallet\" onclick=\"switchTab('wallet')\"><span>💳</span>Wallet</button>\n    <button class=\"nav-btn\" data-tab=\"profile\" onclick=\"switchTab('profile')\"><span>👤</span>Profile</button>\n  </div>\n\n  <div class=\"modal-backdrop\" id=\"serviceModal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"serviceTitle\">\n    <div class=\"modal\">\n      <div class=\"section-title\">\n        <span id=\"serviceTitle\">Service</span>\n        <button type=\"button\" class=\"btn btn-ghost\" style=\"padding:5px 10px;\" onclick=\"closeModal('serviceModal')\">Close ✕</button>\n      </div>\n      <div id=\"serviceBody\" class=\"service-modal-copy\"></div>\n      <div id=\"serviceActions\" class=\"row mt-3\"></div>\n    </div>\n  </div>\n\n\n  <div class=\"modal-backdrop vip-modal\" id=\"vipModal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"vipTitle\">\n    <div class=\"modal\">\n      <div class=\"section-title\"><span id=\"vipTitle\">VIP PRIVILEGES</span><button class=\"btn btn-ghost\" style=\"padding:5px 10px\" onclick=\"closeModal('vipModal')\">Close ✕</button></div>\n      <div class=\"vip-hero\">\n        <div class=\"row\" style=\"justify-content:space-between;align-items:center\"><div><div class=\"muted\">CURRENT LEVEL</div><strong id=\"vipCurrent\" style=\"font-size:26px;color:#f2c45c\">VIP 0</strong></div><div style=\"text-align:right\"><div class=\"muted\">MY EXPERIENCE</div><strong id=\"vipExp\" style=\"font-size:22px\">0 EXP</strong></div></div>\n        <div class=\"row mt-3\" style=\"justify-content:space-between\"><span class=\"vip-note\" id=\"vipNextLabel\">0 / 3,000 EXP</span><strong id=\"vipNextText\" style=\"color:#f2c45c\">3,000 EXP to VIP1</strong></div>\n        <div class=\"vip-progress\"><span id=\"vipProgress\"></span></div>\n        <div class=\"vip-note mt-2\">Bet ₹1 = 1 EXP. EXP is calculated from eligible settled bets at a 1:1 rate.</div>\n      </div>\n      <div class=\"vip-tabs\"><button class=\"btn btn-gold\" id=\"vipLevelsTab\" onclick=\"showVipSection('levels')\">VIP Levels</button><button class=\"btn btn-ghost\" id=\"vipRulesTab\" onclick=\"showVipSection('rules')\">Rules</button><button class=\"btn btn-ghost\" id=\"vipHistoryTab\" onclick=\"showVipSection('history')\">History</button></div>\n      <div id=\"vipLevelsSection\"><div class=\"vip-note\">EXP required to reach each level</div><div id=\"vipMaintenanceNote\" class=\"vip-note\" style=\"margin:8px 0;color:#f2c45c\"></div><div class=\"vip-level-grid\" id=\"vipLevelGrid\"></div></div>\n      <div id=\"vipRulesSection\" style=\"display:none\" class=\"vip-note\"><strong>VIP Privileges — VIP Rule Description</strong><br><br>\n<strong>Upgrade standard:</strong> Experience is calculated from eligible valid bet amounts at 1:1 (₹1 valid bet = 1 EXP). VIP statistics are calculated from eligible settled bets recorded in the account. The VIP calculation is designed to refresh every 10 minutes.<br><br>\n<strong>Upgrade order:</strong> A member can advance by only one VIP level per day when the next level requirement is met. Levels cannot be skipped.<br><br>\n<strong>Level maintenance:</strong> Within 30 days after a VIP level change, the member must meet that level's maintenance requirement. If promoted during this period, maintenance is assessed at the new level.<br><br>\n<strong>Downgrade standard:</strong> If maintenance is not met within 30 days, the applicable EXP may be deducted and the member may be downgraded if remaining EXP is insufficient. Benefits then follow the lower level.<br><br>\n<strong>Upgrade bonus:</strong> Upgrade rewards may be claimed on the VIP page after reaching a level. Each level's upgrade reward is limited to once per member.<br><br>\n<strong>Monthly reward:</strong> The highest eligible VIP monthly reward may be claimed once per month. Rewards do not accumulate; unclaimed rewards refresh on the next settlement day. When a higher monthly reward is claimed, the lower monthly reward already earned that month is deducted from it.<br><br>\n<strong>Real-time rebate:</strong> Rebate rates are intended to vary by VIP level and eligible game activity.<br><br>\n<strong>Safe:</strong> Additional safe-deposit benefits may vary by VIP level.<br><br>\n<em>Maintenance and reward claims are processed by the server. Upgrade rewards are one-time per level. Monthly rewards pay only the increase over the highest amount already claimed in the same month. Rebate and safe benefits are not active yet.</em></div>\n      <div id=\"vipHistorySection\" style=\"display:none\" class=\"vip-note\">VIP reward and eligible bet history will appear here.</div>\n    </div>\n  </div>\n\n  <div class=\"modal-backdrop\" id=\"authModal\">\n    <div class=\"modal\">\n      <div class=\"section-title\">\n        <span id=\"authTitle\">Login to FieWin</span>\n        <button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"closeModal('authModal')\">X</button>\n      </div>\n      <div id=\"regExtras\" style=\"display:none;\">\n        <div class=\"mt-2\"><label class=\"muted\">Full Name</label><input type=\"text\" id=\"authName\" placeholder=\"Your Name\" /></div>\n        <div class=\"mt-2\"><label class=\"muted\">Invite Code (Optional)</label><input type=\"text\" id=\"authRef\" placeholder=\"e.g. FW12345\" /></div>\n      </div>\n      <div class=\"mt-2\"><label class=\"muted\">Mobile Number (10 digits)</label><input type=\"tel\" id=\"authPhone\" placeholder=\"9876543210\" maxlength=\"10\" /></div>\n      <div class=\"mt-2\"><label class=\"muted\">Password</label><input type=\"password\" id=\"authPass\" placeholder=\"Password\" /></div>\n      <button class=\"btn btn-gold mt-3\" style=\"width:100%;\" onclick=\"submitAuth()\">Continue</button>\n      <button class=\"btn btn-ghost mt-2\" style=\"width:100%;\" onclick=\"openSupportChat(true)\">Forgot Password? Contact Support</button>\n    </div>\n  </div>\n\n  <!-- Rupayex Deposit Modal -->\n  <div class=\"modal-backdrop\" id=\"depositModal\">\n    <div class=\"modal\">\n      <div class=\"section-title\">\n        <span>Deposit via Rupayex Gateway</span>\n        <button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"closeModal('depositModal')\">X</button>\n      </div>\n      <div class=\"mt-2\"><label class=\"muted\">Amount (₹100 - ₹1,00,000)</label><input type=\"number\" id=\"depAmount\" value=\"100\" min=\"100\" max=\"100000\" /></div>\n      <button class=\"btn btn-green mt-3\" style=\"width:100%;\" onclick=\"createRupayexDeposit()\">Pay via Rupayex</button>\n      <div id=\"depOrderBox\" class=\"mt-3\" style=\"display:none;background:var(--card-2);padding:10px;border-radius:10px;\">\n        <div class=\"muted\">Order ID: <strong id=\"activeOrderId\" style=\"color:#fff;\">--</strong></div>\n        <div class=\"row mt-2\">\n          <a id=\"payLinkBtn\" href=\"#\" target=\"_blank\" class=\"btn btn-gold\" style=\"text-decoration:none;\">Open Payment Page</a>\n          <button class=\"btn btn-ghost\" onclick=\"verifyRupayexOrder()\">Check Status</button>\n        </div>\n      </div>\n    </div>\n  </div>\n\n  <!-- Rupayex Payout Withdraw Modal -->\n  <div class=\"modal-backdrop\" id=\"withdrawModal\">\n    <div class=\"modal\">\n      <div class=\"section-title\">\n        <span>Withdraw via Rupayex Payout</span>\n        <button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"closeModal('withdrawModal')\">X</button>\n      </div>\n      <div class=\"mt-2\">\n        <label class=\"muted\">Payout Method</label>\n        <select id=\"wdMethod\" onchange=\"toggleWdMethod()\">\n          <option value=\"upi\">UPI Transfer</option>\n          <option value=\"bank\">Bank Transfer</option>\n        </select>\n      </div>\n      <div class=\"mt-2\"><label class=\"muted\">Amount (₹)</label><input type=\"number\" id=\"wdAmount\" value=\"200\" min=\"200\" /></div>\n      <div class=\"mt-2\"><label class=\"muted\">Account Holder Name</label><input type=\"text\" id=\"wdHolder\" placeholder=\"Full Name\" /></div>\n      <div id=\"wdUpiFields\" class=\"mt-2\">\n        <label class=\"muted\">UPI ID</label>\n        <input type=\"text\" id=\"wdUpi\" placeholder=\"yourname@okaxis\" />\n      </div>\n      <div id=\"wdBankFields\" style=\"display:none;\">\n        <div class=\"mt-2\"><label class=\"muted\">Account Number</label><input type=\"text\" id=\"wdAccNum\" placeholder=\"Bank Account Number\" /></div>\n        <div class=\"mt-2\"><label class=\"muted\">IFSC Code</label><input type=\"text\" id=\"wdIfsc\" placeholder=\"SBIN0001234\" /></div>\n        <div class=\"mt-2\"><label class=\"muted\">Bank Name</label><input type=\"text\" id=\"wdBankName\" placeholder=\"State Bank of India\" /></div>\n      </div>\n      <button class=\"btn btn-gold mt-3\" style=\"width:100%;\" onclick=\"submitWithdraw()\">Submit Payout Request</button>\n    </div>\n  </div>\n\n  <div class=\"toast\" id=\"toast\"></div>\n  <button class=\"btn btn-gold\" style=\"position:fixed;right:14px;bottom:92px;z-index:60;\" onclick=\"openSupportChat(false)\">Support Chat</button>\n  <div class=\"modal-backdrop\" id=\"supportModal\"><div class=\"modal\"><div class=\"section-title\"><span>FieWin Support Chat</span><button class=\"btn btn-ghost\" onclick=\"closeModal('supportModal')\">X</button></div><div class=\"muted\">Your UID (auto attached): <input id=\"supportUidInput\" type=\"text\" readonly style=\"width:100%;margin-top:6px;opacity:.85\"></div><div id=\"supportMessages\" style=\"max-height:260px;overflow:auto;margin-top:10px;background:var(--card-2);padding:10px;border-radius:10px;\">Messages will appear here.</div><div class=\"mt-2\"><label class=\"muted\">Message</label><textarea id=\"supportText\" rows=\"3\" style=\"width:100%;background:var(--card-2);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:10px;\"></textarea></div><button class=\"btn btn-gold mt-2\" style=\"width:100%;\" onclick=\"sendSupportMessage()\">Send Message</button><div class=\"muted mt-2\">Never share your password or OTP in chat.</div></div></div>\n\n  <script>\n    const API_BASE = window.API_BASE || \"\";\n    let token = localStorage.getItem(\"fiewin_token\") || \"\";\n    let user = JSON.parse(localStorage.getItem(\"fiewin_user\") || \"null\");\n    let config = { min_deposit: 100, min_withdraw: 200 };\n    let wingoMode = \"1M\", currentStake = 10, roundEndTime = 0, clockOffset = 0, lastWingoZeroRefresh = 0, lastFiveAlertRound = 0, lastFiveAlertTick = -1, roundAudioCtx = null;\n    let casGame = null, casChoice = \"\", crdGame = null, authMode = \"login\";\n    let lastCreatedOrderId = \"\";\n\n\n    // Original procedural slot audio; no third-party copyrighted audio files.\n    let krakenAudioCtx = null, krakenSoundEnabled = false, krakenVolume = 0.65;\n    let krakenAutoRunning = false, casinoSpinning = false;\n    let krakenAmbienceNodes = [];\n    function krakenEnsureAudio() {\n      const AudioCtx = window.AudioContext || window.webkitAudioContext;\n      if (!AudioCtx) return null;\n      if (!krakenAudioCtx) krakenAudioCtx = new AudioCtx();\n      if (krakenAudioCtx.state === \"suspended\") krakenAudioCtx.resume();\n      return krakenAudioCtx;\n    }\n    function krakenTone(freq, endFreq, duration, type, gainValue, delay = 0) {\n      if (!krakenSoundEnabled) return;\n      const ctx = krakenEnsureAudio(); if (!ctx) return;\n      const start = ctx.currentTime + delay;\n      const osc = ctx.createOscillator(), gain = ctx.createGain();\n      osc.type = type || \"sine\";\n      osc.frequency.setValueAtTime(Math.max(25, freq), start);\n      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq || freq), start + duration);\n      gain.gain.setValueAtTime(0.0001, start);\n      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue * krakenVolume), start + 0.025);\n      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);\n      osc.connect(gain); gain.connect(ctx.destination);\n      osc.start(start); osc.stop(start + duration + 0.03);\n    }\n    function krakenPlay(kind) {\n      if (!krakenSoundEnabled) return;\n      if (kind === \"spin\") {\n        krakenTone(170, 620, 0.42, \"sawtooth\", 0.12);\n        krakenTone(95, 210, 0.55, \"triangle\", 0.10, 0.04);\n      } else if (kind === \"stop\") {\n        krakenTone(520, 260, 0.16, \"triangle\", 0.16);\n        krakenTone(780, 620, 0.12, \"sine\", 0.08, 0.03);\n      } else if (kind === \"click\") {\n        krakenTone(720, 510, 0.07, \"sine\", 0.07);\n      } else if (kind === \"lose\") {\n        krakenTone(190, 75, 0.42, \"triangle\", 0.16);\n      } else if (kind === \"win\") {\n        [523, 659, 784].forEach((n, i) => krakenTone(n, n * 1.02, 0.42, \"sine\", 0.13, i * 0.11));\n      } else if (kind === \"bigwin\") {\n        [392, 494, 587, 784, 988].forEach((n, i) => krakenTone(n, n * 1.08, 0.72, \"triangle\", 0.16, i * 0.12));\n      }\n    }\n    function krakenStartAmbience() {\n      if (!krakenSoundEnabled || krakenAmbienceNodes.length) return;\n      const ctx = krakenEnsureAudio(); if (!ctx) return;\n      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);\n      const data = buffer.getChannelData(0);\n      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.22;\n      const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;\n      const filter = ctx.createBiquadFilter(); filter.type = \"lowpass\"; filter.frequency.value = 260;\n      const swell = ctx.createOscillator(); swell.frequency.value = 0.16;\n      const depth = ctx.createGain(); depth.gain.value = 0.012;\n      const base = ctx.createGain(); base.gain.value = 0.025 * krakenVolume;\n      swell.connect(depth); depth.connect(base.gain);\n      noise.connect(filter); filter.connect(base); base.connect(ctx.destination);\n      noise.start(); swell.start();\n      krakenAmbienceNodes = [noise, swell, filter, depth, base];\n    }\n    function krakenStopAmbience() {\n      krakenAmbienceNodes.forEach(node => { try { if (node.stop) node.stop(); } catch (e) {} try { node.disconnect(); } catch (e) {} });\n      krakenAmbienceNodes = [];\n    }\n    async function toggleKrakenSound() {\n      krakenEnsureAudio();\n      krakenSoundEnabled = !krakenSoundEnabled;\n      const btn = document.getElementById(\"krakenSoundToggle\");\n      if (btn) btn.textContent = krakenSoundEnabled ? \"🔊 SOUND ON\" : \"🔇 SOUND OFF\";\n      if (krakenSoundEnabled) { krakenPlay(\"click\"); if (casGame === \"SLOTS\" || casGame === \"POWER_OF_KRAKEN_I\") krakenStartAmbience(); }\n      else krakenStopAmbience();\n    }\n    function setKrakenVolume(value) {\n      krakenVolume = Math.max(0, Math.min(1, Number(value) / 100));\n      if (krakenAmbienceNodes.length) {\n        const base = krakenAmbienceNodes[4];\n        if (base && krakenAudioCtx) base.gain.setTargetAtTime(0.025 * krakenVolume, krakenAudioCtx.currentTime, 0.08);\n      }\n    }\n\n    let roundSoundEnabled = false;\n    function isWingoPageActive() {\n      const panel = document.getElementById(\"tab-wingo\");\n      return !!(panel && panel.style.display !== \"none\" && document.visibilityState === \"visible\");\n    }\n    window.enableRoundSound = async function() {\n      try {\n        const AudioCtx = window.AudioContext || window.webkitAudioContext;\n        if (!AudioCtx) return;\n        if (!roundAudioCtx) roundAudioCtx = new AudioCtx();\n        await roundAudioCtx.resume();\n        roundSoundEnabled = true;\n        if (isWingoPageActive()) playRoundBeep(true);\n      } catch (e) {}\n    };\n    function playRoundBeep(test = false) {\n      try {\n        if (!roundSoundEnabled && !test) return;\n        if (!isWingoPageActive()) return;\n        const AudioCtx = window.AudioContext || window.webkitAudioContext;\n        if (!AudioCtx) return;\n        if (!roundAudioCtx) roundAudioCtx = new AudioCtx();\n        if (roundAudioCtx.state === \"suspended\") roundAudioCtx.resume();\n        const now = roundAudioCtx.currentTime;\n        // Warm, polished digital chime: two quick rising bell-like notes.\n        [0, 0.17].forEach((offset, index) => {\n          const base = index === 0 ? 740 : 988;\n          const osc = roundAudioCtx.createOscillator(), overtone = roundAudioCtx.createOscillator();\n          const gain = roundAudioCtx.createGain(), tone = roundAudioCtx.createGain();\n          osc.type = \"sine\"; overtone.type = \"triangle\";\n          osc.frequency.setValueAtTime(base, now + offset);\n          overtone.frequency.setValueAtTime(base * 2.01, now + offset);\n          gain.gain.setValueAtTime(0.0001, now + offset);\n          gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.018);\n          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.34);\n          tone.gain.setValueAtTime(0.0001, now + offset);\n          tone.gain.exponentialRampToValueAtTime(0.055, now + offset + 0.012);\n          tone.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);\n          osc.connect(gain); overtone.connect(tone);\n          gain.connect(roundAudioCtx.destination); tone.connect(roundAudioCtx.destination);\n          osc.start(now + offset); overtone.start(now + offset);\n          osc.stop(now + offset + 0.36); overtone.stop(now + offset + 0.24);\n        });\n      } catch (e) {}\n    }\n    document.addEventListener(\"pointerdown\", () => {\n      if (!isWingoPageActive()) return;\n      try {\n        const C = window.AudioContext || window.webkitAudioContext;\n        if (C) {\n          roundAudioCtx = roundAudioCtx || new C();\n          if (roundAudioCtx.state === \"suspended\") roundAudioCtx.resume();\n          roundSoundEnabled = true;\n        }\n      } catch (e) {}\n    });\n    document.addEventListener(\"visibilitychange\", () => {\n      if (!isWingoPageActive()) {\n        const box = document.getElementById(\"roundAlert\");\n        if (box) box.classList.remove(\"show\");\n      }\n    });\n    function toast(msg) {\n      const el = document.getElementById(\"toast\");\n      el.textContent = msg; el.style.display = \"block\";\n      clearTimeout(window._t);\n      window._t = setTimeout(() => (el.style.display = \"none\"), 2800);\n    }\n    function openModal(id) {\n      if ((id === \"depositModal\" || id === \"withdrawModal\") && !(token && user)) {\n        openAuthModal(\"login\");\n        return;\n      }\n      if (id === \"withdrawModal\" && user?.name && !document.getElementById(\"wdHolder\").value) {\n        document.getElementById(\"wdHolder\").value = user.name;\n      }\n      document.getElementById(id).classList.add(\"open\");\n    }\n    function closeModal(id) { document.getElementById(id).classList.remove(\"open\"); }\n    function toggleWdMethod() {\n      const m = document.getElementById(\"wdMethod\").value;\n      document.getElementById(\"wdUpiFields\").style.display = m === \"upi\" ? \"block\" : \"none\";\n      document.getElementById(\"wdBankFields\").style.display = m === \"bank\" ? \"block\" : \"none\";\n    }\n    function openAuthModal(mode) {\n      authMode = mode;\n      document.getElementById(\"authTitle\").textContent = mode === \"login\" ? \"Login to FieWin\" : \"Join FieWin\";\n      document.getElementById(\"regExtras\").style.display = mode === \"register\" ? \"block\" : \"none\";\n      const urlRef = new URLSearchParams(location.search).get(\"ref\");\n      if (urlRef) document.getElementById(\"authRef\").value = urlRef;\n      openModal(\"authModal\");\n    }\n    function switchTab(tab) {\n      if (tab !== \"wingo\") { const alertBox = document.getElementById(\"roundAlert\"); if (alertBox) alertBox.classList.remove(\"show\"); }\n      document.querySelectorAll(\".nav-btn\").forEach(b => b.classList.toggle(\"active\", b.dataset.tab === tab));\n      [\"home\", \"wingo\", \"casino\", \"cards\", \"promo\", \"wallet\", \"profile\"].forEach(t => {\n        const panel = document.getElementById(\"tab-\" + t);\n        if (panel) panel.style.display = t === tab ? \"block\" : \"none\";\n      });\n      if (tab === \"wallet\") loadWallet();\n      if (tab === \"promo\") loadPromo();\n      if (tab === \"profile\") loadProfile();\n    }\n    function setWingoMode(mode) {\n      wingoMode = mode;\n      document.getElementById(\"mode1M\").classList.toggle(\"active\", mode === \"1M\");\n      document.getElementById(\"mode3M\").classList.toggle(\"active\", mode === \"3M\");\n      loadWingoState();\n    }\n    function setStake(val, btn) {\n      currentStake = val;\n      document.getElementById(\"stakeInput\").value = val;\n      document.querySelectorAll(\".chip\").forEach(c => c.classList.remove(\"active\"));\n      if (btn) btn.classList.add(\"active\");\n    }\n    function renderCardChips(list) {\n      if (!Array.isArray(list)) return \"\";\n      return list.map(code => {\n        const isRed = code.includes(\"♥\") || code.includes(\"♦\");\n        return `<span class=\"card-chip ${isRed ? \"red-suit\" : \"\"}\">${code}</span>`;\n      }).join(\"\");\n    }\n    function renderAuthUI() {\n      const loggedIn = !!(token && user);\n      const walletGate = document.getElementById(\"walletGuestGate\");\n      const walletContent = document.getElementById(\"walletMemberContent\");\n      if (walletGate) walletGate.style.display = loggedIn ? \"none\" : \"block\";\n      if (walletContent) walletContent.style.display = loggedIn ? \"block\" : \"none\";\n      document.getElementById(\"authActions\").style.display = loggedIn ? \"none\" : \"flex\";\n      document.getElementById(\"walletActions\").style.display = loggedIn ? \"flex\" : \"none\";\n      const name = loggedIn ? (user.name || \"FieWin Member\") : \"Guest\";\n      const phone = loggedIn ? (user.phone || \"\") : \"Login to see your account details\";\n      const balance = loggedIn ? Number(user.wallet_balance || 0).toFixed(2) : \"0.00\";\n      document.getElementById(\"homeBalance\").textContent = \"₹\" + balance;\n      document.getElementById(\"homeUserName\").textContent = name;\n      document.getElementById(\"homeUserPhone\").textContent = phone;\n      document.getElementById(\"profileAvatar\").textContent = loggedIn ? name.trim().charAt(0).toUpperCase() : \"G\";\n      document.getElementById(\"profileName\").textContent = loggedIn ? name : \"Guest User\";\n      document.getElementById(\"profilePhone\").textContent = loggedIn ? phone : \"Not logged in\";\n      const profileFullName = document.getElementById(\"profileFullName\"); if (profileFullName) profileFullName.textContent = loggedIn ? name : \"—\";\n      const profileMobile = document.getElementById(\"profileMobile\"); if (profileMobile) profileMobile.textContent = loggedIn ? phone : \"—\";\n      document.getElementById(\"profileBalance\").textContent = \"₹\" + balance;\n      document.getElementById(\"profileLoginBtn\").style.display = loggedIn ? \"none\" : \"block\";\n      document.getElementById(\"logoutBtn\").style.display = loggedIn ? \"block\" : \"none\";\n      if (loggedIn) document.getElementById(\"walletBal\").textContent = \"₹\" + balance;\n      const walletPageBalance = document.getElementById(\"walletPageBalance\");\n      if (walletPageBalance) walletPageBalance.textContent = \"₹\" + balance;\n      const profileUid = document.getElementById(\"profileUid\");\n      if (profileUid) profileUid.textContent = loggedIn ? (user.uid || user.id || user.user_id || \"—\") : \"—\";\n    }\n    async function api(path, opts = {}) {\n      const headers = { \"Content-Type\": \"application/json\", ...(opts.headers || {}) };\n      if (token) headers[\"Authorization\"] = `Bearer ${token}`;\n      const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });\n      const data = await res.json();\n      if (!res.ok) throw new Error(data.error || \"Request failed\");\n      return data;\n    }\n    function openSupportChat(forgot=false){const cached=user||JSON.parse(localStorage.getItem(\"fiewin_user\")||\"null\");const uidValue=cached?.id||cached?.uid||cached?.user_id||localStorage.getItem(\"fiewin_last_uid\")||\"\";document.getElementById(\"authModal\")?.classList.remove(\"open\");document.getElementById(\"supportUidInput\").value=uidValue;document.getElementById(\"supportUidInput\").readOnly=!!uidValue;document.getElementById(\"supportText\").value=forgot?\"Hello FieWin Support, I forgot my account password. Please help me reset it. My UID: \"+(uidValue||\"\"):\"\";openModal(\"supportModal\");if(token&&user)loadSupportMessages();}\n    async function loadSupportMessages(){try{const d=await api(\"/api/support/messages\");document.getElementById(\"supportMessages\").innerHTML=(d.messages||[]).map(m=>\"<div style=\\\"padding:7px;margin:5px 0;border-radius:8px;background:\"+(m.sender===\"ADMIN\"?\"#254437\":\"#26354b\")+\"\\\"><b>\"+(m.sender===\"ADMIN\"?\"Support\":\"You\")+\"</b><div>\"+String(m.message||\"\").replace(/[&<>]/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\"}[c]))+\"</div><small class=\\\"muted\\\">\"+new Date(Number(m.created_at)).toLocaleString()+\"</small></div>\").join(\"\")||\"No messages yet.\";}catch(e){document.getElementById(\"supportMessages\").textContent=e.message;}}\n    async function sendSupportMessage(){const message=document.getElementById(\"supportText\").value.trim(),cached=user||JSON.parse(localStorage.getItem(\"fiewin_user\")||\"null\"),uidValue=cached?.id||cached?.uid||cached?.user_id||localStorage.getItem(\"fiewin_last_uid\")||document.getElementById(\"supportUidInput\").value.trim();if(!message)return toast(\"Message likhein\");if(!token&&!uidValue)return toast(\"Account UID nahi mila. Login karke support chat kholein.\");try{await api(\"/api/support/messages\",{method:\"POST\",body:JSON.stringify({message,uid:uidValue})});document.getElementById(\"supportText\").value=\"\";toast(\"Message sent to support\");if(token)loadSupportMessages();else document.getElementById(\"supportMessages\").textContent=\"Request sent. Support will review your account UID.\";}catch(e){toast(e.message);}}\n    async function submitAuth() {\n      try {\n        const phone = document.getElementById(\"authPhone\").value.trim();\n        const password = document.getElementById(\"authPass\").value;\n        const name = document.getElementById(\"authName\").value.trim();\n        const invite_code = document.getElementById(\"authRef\").value.trim();\n        const data = await api(authMode === \"login\" ? \"/api/auth/login\" : \"/api/auth/register\", {\n          method: \"POST\", body: JSON.stringify({ phone, password, name, invite_code })\n        });\n        token = data.token; user = data.user;\n        localStorage.setItem(\"fiewin_last_uid\", user.id || user.uid || user.user_id || \"\");\n        localStorage.setItem(\"fiewin_token\", token);\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI(); closeModal(\"authModal\");\n        toast(\"Welcome to FieWin!\"); loadWingoState();\n      } catch (e) { toast(e.message); }\n    }\n    async function createRupayexDeposit() {\n      try {\n        const amount = Number(document.getElementById(\"depAmount\").value);\n        const res = await api(\"/api/wallet/deposit/create-order\", {\n          method: \"POST\", body: JSON.stringify({ amount })\n        });\n        lastCreatedOrderId = res.order_id;\n        document.getElementById(\"activeOrderId\").textContent = res.order_id;\n        document.getElementById(\"depOrderBox\").style.display = \"block\";\n        const linkEl = document.getElementById(\"payLinkBtn\");\n        if (res.payment_url) {\n          linkEl.href = res.payment_url;\n          linkEl.style.display = \"inline-block\";\n          window.open(res.payment_url, \"_blank\");\n        } else {\n          linkEl.style.display = \"none\";\n        }\n        toast(`Order ${res.order_id} created`);\n        loadWallet();\n      } catch (e) { toast(e.message); }\n    }\n    async function verifyRupayexOrder(orderIdOverride = \"\") {\n      try {\n        const oid = orderIdOverride || lastCreatedOrderId;\n        if (!oid) return toast(\"Order ID nahi mila\");\n        const res = await api(\"/api/wallet/deposit/verify\", {\n          method: \"POST\", body: JSON.stringify({ order_id: oid })\n        });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI();\n        toast(`Status: ${res.payment_status}`);\n        loadWallet();\n      } catch (e) { toast(e.message); }\n    }\n    async function checkPayoutStatus(payoutId) {\n      try {\n        const res = await api(`/api/wallet/withdraw/status?payout_id=${encodeURIComponent(payoutId)}`);\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI();\n        toast(`Payout Status: ${res.status}`);\n        loadWallet();\n      } catch (e) { toast(e.message); }\n    }\n    async function submitWithdraw() {\n      try {\n        const amount = Number(document.getElementById(\"wdAmount\").value);\n        const method = document.getElementById(\"wdMethod\").value;\n        const account_holder = document.getElementById(\"wdHolder\").value.trim();\n        const upi_id = document.getElementById(\"wdUpi\").value.trim();\n        const account_number = document.getElementById(\"wdAccNum\").value.trim();\n        const ifsc_code = document.getElementById(\"wdIfsc\").value.trim();\n        const bank_name = document.getElementById(\"wdBankName\").value.trim();\n\n        const res = await api(\"/api/wallet/withdraw\", {\n          method: \"POST\",\n          body: JSON.stringify({ amount, method, account_holder, upi_id, account_number, ifsc_code, bank_name })\n        });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI(); closeModal(\"withdrawModal\");\n        toast(`Payout ${res.payout_id} (${res.status}) submitted!`);\n        loadWallet();\n      } catch (e) { toast(e.message); }\n    }\n    async function loadProfile() {\n      if (!token || !user) return;\n      renderAuthUI();\n      try {\n        const d = await api(\"/api/promo/status\");\n        const profileInvite = document.getElementById(\"profileInvite\"); if (profileInvite) profileInvite.textContent = d.invite_code || \"--\";\n        const profileTeam = document.getElementById(\"profileTeam\"); if (profileTeam) profileTeam.textContent = String(d.team_count ?? 0);\n        const profileCommission = document.getElementById(\"profileCommission\"); if (profileCommission) profileCommission.textContent = \"₹\" + Number(d.commission_balance || 0).toFixed(2);\n      } catch (e) {\n        const profileInvite = document.getElementById(\"profileInvite\"); if (profileInvite) profileInvite.textContent = user.invite_code || \"--\";\n      }\n    }\n    function showProfileHistory(type) {\n      const panel = document.getElementById(\"profileHistoryPanel\");\n      const ids = {game:\"profileGameHistory\",transaction:\"profileTransactionHistory\",deposit:\"profileDepositHistory\",withdraw:\"profileWithdrawHistory\"};\n      const titles = {game:\"Game History\",transaction:\"My Transactions\",deposit:\"My Deposits\",withdraw:\"My Withdrawals\"};\n      Object.values(ids).forEach(id => document.getElementById(id).style.display = \"none\");\n      document.getElementById(ids[type]).style.display = \"block\";\n      document.getElementById(\"profileHistoryTitle\").textContent = titles[type] || \"History\";\n      panel.style.display = \"block\";\n      loadWallet();\n    }\n\n    const VIP_THRESHOLDS=[3000,30000,300000,3000000,30000000,300000000,3000000000,30000000000,300000000000,3000000000000];\n    const VIP_REWARDS=[{upgrade:60,monthly:3},{upgrade:180,monthly:9},{upgrade:690,monthly:290},{upgrade:1690,monthly:690},{upgrade:6700,monthly:1670},{upgrade:16900,monthly:6900},{upgrade:69000,monthly:16900},{upgrade:169000,monthly:69000},{upgrade:690000,monthly:169000},{upgrade:1690000,monthly:690000}];\n    function showVipSection(section){\n      [\"levels\",\"rules\",\"history\"].forEach(k=>{\n        document.getElementById(\"vip\"+k[0].toUpperCase()+k.slice(1)+\"Section\").style.display=k===section?\"block\":\"none\";\n        const b=document.getElementById(\"vip\"+k[0].toUpperCase()+k.slice(1)+\"Tab\");\n        b.className=\"btn \"+(k===section?\"btn-gold\":\"btn-ghost\");\n      });\n    }\n    async function claimVipReward(type,level){\n      try{\n        const result=await api(\"/api/vip/claim\",{method:\"POST\",body:JSON.stringify({type,level})});\n        toast(\"₹\"+Number(result.credited||0).toLocaleString(\"en-IN\")+\" VIP reward credited to wallet\");\n        await openVip();\n        if(typeof loadWallet===\"function\") loadWallet();\n      }catch(e){toast(e.message||\"VIP claim failed\");}\n    }\n    async function openVip(){\n      if(!(token&&user)){openAuthModal(\"login\");return;}\n      let summary=null;\n      try{\n        summary=await api(\"/api/vip/summary\");\n        const exp=Math.max(0,Number(summary.exp||0)),level=Number(summary.level||0);\n        const claimed=new Set((summary.upgrade_claimed||[]).map(Number));\n        const monthlyPaid=Number(summary.monthly_paid_amount||0);\n        document.getElementById(\"vipHistorySection\").innerHTML=(summary.reward_history||[]).map(x=>'<div style=\"padding:8px 0;border-bottom:1px solid #333\"><strong>'+String(x.type).replace(\"VIP_\",\"VIP \")+' · ₹'+Number(x.amount).toLocaleString(\"en-IN\")+'</strong><br><small>'+new Date(Number(x.created_at)).toLocaleString()+'</small></div>').join(\"\") || (summary.history?.length?summary.history.map(x=>'<div style=\"padding:8px 0;border-bottom:1px solid #333\"><strong>₹'+Number(x.amount).toLocaleString(\"en-IN\")+'</strong> · '+(x.game||\"Game\")+'<br><small>'+new Date(Number(x.created_at)).toLocaleString()+'</small></div>').join(\"\"):\"No VIP reward or eligible settled bet history yet.\");\n        document.getElementById(\"vipCurrent\").textContent=\"VIP \"+level;\n        document.getElementById(\"vipExp\").textContent=exp.toLocaleString(\"en-IN\")+\" EXP\";\n        const next=VIP_THRESHOLDS[level]||null,previous=level?VIP_THRESHOLDS[level-1]:0;\n        document.getElementById(\"vipNextLabel\").textContent=next?exp.toLocaleString(\"en-IN\")+\" / \"+next.toLocaleString(\"en-IN\")+\" EXP\":\"Maximum VIP level reached\";\n        document.getElementById(\"vipNextText\").textContent=next?(next-exp).toLocaleString(\"en-IN\")+\" EXP to VIP\"+(level+1):\"VIP10 achieved\";\n        document.getElementById(\"vipProgress\").style.width=next?Math.min(100,Math.max(0,(exp-previous)/(next-previous)*100))+\"%\":\"100%\";\n        const due=Number(summary.maintenance_due_at||0),target=Number(summary.maintenance_target||0),earned=Number(summary.maintenance_earned||0);\n        document.getElementById(\"vipLevelGrid\").innerHTML=VIP_THRESHOLDS.map((n,i)=>{\n          const lv=i+1,r=VIP_REWARDS[i],unlocked=level>=lv,done=claimed.has(lv);\n          let actions=\"\";\n          if(unlocked) actions+='<button class=\"btn '+(done?'btn-ghost':'btn-gold')+'\" '+(done?'disabled':'')+' onclick=\"claimVipReward(\\'UPGRADE\\','+lv+')\">'+(done?'Upgrade Claimed':'Claim Upgrade ₹'+r.upgrade.toLocaleString(\"en-IN\"))+'</button>';\n          if(lv===level&&level>0){\n            const diff=Math.max(0,r.monthly-monthlyPaid);\n            actions+='<button class=\"btn '+(diff>0?'btn-gold':'btn-ghost')+'\" '+(diff<=0?'disabled':'')+' onclick=\"claimVipReward(\\'MONTHLY\\','+lv+')\">'+(diff>0?'Claim Monthly ₹'+diff.toLocaleString(\"en-IN\"):(monthlyPaid>0?'Monthly Claimed':'Monthly Reward'))+'</button>';\n          }\n          return '<div class=\"vip-level '+(level===lv?'current':'')+'\"><strong>VIP '+lv+'</strong><small>'+n.toLocaleString(\"en-IN\")+' EXP required</small><small>Upgrade reward: ₹'+r.upgrade.toLocaleString(\"en-IN\")+'</small><small>Monthly reward: ₹'+r.monthly.toLocaleString(\"en-IN\")+'</small>'+actions+'</div>';\n        }).join(\"\");\n        const note=document.getElementById(\"vipMaintenanceNote\");\n        if(note) note.textContent=level?(\"30-day maintenance: \"+earned.toLocaleString(\"en-IN\")+\" / \"+target.toLocaleString(\"en-IN\")+\" EXP · review \"+new Date(due).toLocaleDateString(\"en-IN\")):\"Reach VIP1 to start maintenance.\";\n      }catch(e){toast(e.message||\"VIP data load failed\");}\n      showVipSection(\"levels\");document.getElementById(\"vipModal\").classList.add(\"open\");\n      if(!window.vipRefreshTimer){window.vipRefreshTimer=setInterval(()=>{const m=document.getElementById(\"vipModal\");if(m&&m.classList.contains(\"open\"))openVip();},600000);}\n    }\n\n    function openService(name) {\n      if(name===\"VIP\"){closeModal(\"serviceModal\");openVip();return;}\n      const title=document.getElementById(\"serviceTitle\"),body=document.getElementById(\"serviceBody\"),actions=document.getElementById(\"serviceActions\");\n      title.textContent=name; actions.innerHTML=\"\";\n      const content={\n        \"VIP\":\"Open your VIP level and experience.\",\n        \"Notifications\":\"Allow browser notifications to receive supported FieWin updates on this device.\",\n        \"Gifts\":\"Daily check-in and available promotion rewards are in the Promotions section.\",\n        \"Top-up Coupons\":\"There are no top-up coupons available in your account right now.\",\n        \"Game Statistics\":\"Your recent game-related wallet transactions are available under Game History.\",\n        \"Language\":\"The current interface language is English. More language translations are not enabled yet.\",\n        \"Settings\":\"Account settings are limited to login, logout and your wallet profile in this version.\",\n        \"Feedback\":\"For account or payment issues, use the support channel provided by the official FieWin operator. Do not share your password or OTP.\",\n        \"Announcements\":\"There are no new announcements available right now.\",\n        \"Customer Service\":\"Customer-service contact details have not been configured in this build. Please do not send passwords or OTPs to anyone.\",\n        \"Beginner Guide\":\"Open Parity, choose a round, select a bet type and stake, then confirm. Bets use your wallet balance and may lose money.\",\n        \"About FieWin\":\"FieWin account, wallet and game interface.\"\n      };\n      if(name===\"Account Security\"){body.innerHTML='<div class=\"card\" style=\"background:var(--card-2);\"><div class=\"muted\" style=\"margin-bottom:10px;\">Manage your password and signed-in devices.</div><button class=\"btn btn-ghost\" style=\"width:100%;\" onclick=\"loadSessions()\">View Active Devices</button><div id=\"activeSessionsList\" class=\"mt-2 muted\">Tap above to view signed-in devices.</div><input id=\"currentPassword\" type=\"password\" autocomplete=\"current-password\" placeholder=\"Current password\"><input id=\"newPassword\" class=\"mt-2\" type=\"password\" autocomplete=\"new-password\" placeholder=\"New password (8–128 characters)\"><input id=\"confirmNewPassword\" class=\"mt-2\" type=\"password\" autocomplete=\"new-password\" placeholder=\"Confirm new password\"><button class=\"btn btn-gold mt-3\" style=\"width:100%;\" onclick=\"changePassword()\">Change Password &amp; Log Out Other Devices</button><button class=\"btn btn-ghost mt-2\" style=\"width:100%;\" onclick=\"logoutAllDevices()\">Log Out All Devices</button><div class=\"muted mt-2\">Password change ends other active sessions. Never share your password or OTP.</div></div>';openModal(\"serviceModal\");return;}\n      body.textContent=content[name]||\"Information is not available.\";\n      if(name===\"Notifications\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-gold\";b.textContent=\"Enable notifications\";\n        b.onclick=async()=>{if(!(\"Notification\" in window)){toast(\"Notifications are not supported by this browser\");return;}try{const p=await Notification.requestPermission();toast(\"Notification permission: \"+p);body.textContent=\"Browser notification permission: \"+p;}catch(e){toast(\"Could not request notification permission\");}};\n        actions.appendChild(b);\n      } else if(name===\"Gifts\"||name===\"Top-up Coupons\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-gold\";b.textContent=\"Open Promotions\";b.onclick=()=>{closeModal(\"serviceModal\");switchTab(\"promo\");};actions.appendChild(b);\n      } else if(name===\"Game Statistics\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-gold\";b.textContent=\"View Game History\";b.onclick=()=>{closeModal(\"serviceModal\");switchTab(\"profile\");showProfileHistory(\"game\");};actions.appendChild(b);\n      } else if(name===\"Settings\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-ghost\";b.textContent=\"Open My Profile\";b.onclick=()=>{closeModal(\"serviceModal\");switchTab(\"profile\");};actions.appendChild(b);\n        if(token&&user){const out=document.createElement(\"button\");out.className=\"btn btn-red\";out.textContent=\"Log Out\";out.onclick=()=>{closeModal(\"serviceModal\");logoutUser();};actions.appendChild(out);}\n      } else if(name===\"Beginner Guide\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-gold\";b.textContent=\"Open Parity\";b.onclick=()=>{closeModal(\"serviceModal\");switchTab(\"wingo\");};actions.appendChild(b);\n      } else if(name===\"Feedback\"){\n        const b=document.createElement(\"button\");b.className=\"btn btn-gold\";b.textContent=\"Copy feedback template\";\n        b.onclick=async()=>{const msg=\"FieWin feedback\\\\nIssue: \\\\nMobile number (last 4 digits only): \";try{await navigator.clipboard.writeText(msg);toast(\"Feedback template copied\");}catch(e){body.textContent+=\"\\\\n\\\\nPlease write your issue and contact the official operator. Never share password or OTP.\";}};actions.appendChild(b);\n      }\n      openModal(\"serviceModal\");\n    }\n    async function logoutUser() {\n      if (!confirm(\"Log out from FieWin?\")) return;\n      try { await api(\"/api/auth/logout\", { method: \"POST\", body: \"{}\" }); } catch (e) {}\n      token = \"\"; user = null;\n      localStorage.removeItem(\"fiewin_token\");\n      localStorage.removeItem(\"fiewin_user\");\n      renderAuthUI();\n      switchTab(\"home\");\n      toast(\"Logged out\");\n    }\n    async function loadSessions() {\n      const box = document.getElementById(\"activeSessionsList\");\n      if (!token) { box.textContent = \"Please login first.\"; return; }\n      box.textContent = \"Loading active devices…\";\n      try {\n        const data = await api(\"/api/auth/sessions\");\n        box.replaceChildren();\n        const rows = data.sessions || [];\n        if (!rows.length) { box.textContent = \"No active sessions found.\"; return; }\n        rows.forEach(session => {\n          const item = document.createElement(\"div\");\n          item.className = \"card mt-2\";\n          item.style.background = \"var(--card)\";\n          const label = document.createElement(\"div\");\n          label.style.fontWeight = \"700\";\n          label.textContent = session.is_current ? \"This device (current)\" : \"Signed-in device\";\n          const ua = document.createElement(\"div\");\n          ua.className = \"muted\";\n          ua.style.fontSize = \"11px\";\n          ua.textContent = session.user_agent || \"Device details unavailable\";\n          const dates = document.createElement(\"div\");\n          dates.className = \"muted\";\n          dates.style.fontSize = \"11px\";\n          dates.textContent = \"Last active: \" + (session.last_seen_at ? new Date(session.last_seen_at).toLocaleString() : \"Unknown\") + \" · Expires: \" + new Date(session.expires_at).toLocaleString();\n          item.append(label, ua, dates);\n          if (!session.is_current) {\n            const revoke = document.createElement(\"button\");\n            revoke.className = \"btn btn-red mt-2\";\n            revoke.textContent = \"Log out this device\";\n            revoke.onclick = async () => {\n              if (!confirm(\"Is device ko logout karna hai?\")) return;\n              try { await api(\"/api/auth/revoke-session\", { method: \"POST\", body: JSON.stringify({ session_id: session.session_id }) }); toast(\"Device logged out\"); loadSessions(); }\n              catch (e) { toast(e.message); }\n            };\n            item.appendChild(revoke);\n          }\n          box.appendChild(item);\n        });\n      } catch (e) { box.textContent = e.message; }\n    }\n    async function changePassword() {\n      if (!token) return toast(\"Please login first\");\n      const current_password = document.getElementById(\"currentPassword\").value;\n      const new_password = document.getElementById(\"newPassword\").value;\n      const confirmPassword = document.getElementById(\"confirmNewPassword\").value;\n      if (new_password.length < 8 || new_password.length > 128) return toast(\"New password 8–128 characters hona chahiye\");\n      if (new_password !== confirmPassword) return toast(\"New passwords match nahi karte\");\n      if (!confirm(\"Password change karein? Baaki devices se logout ho jayega.\")) return;\n      try {\n        const result = await api(\"/api/auth/change-password\", { method: \"POST\", body: JSON.stringify({ current_password, new_password }) });\n        token = result.token;\n        localStorage.setItem(\"fiewin_token\", token);\n        [\"currentPassword\",\"newPassword\",\"confirmNewPassword\"].forEach(id => document.getElementById(id).value = \"\");\n        toast(\"Password updated. Other devices logged out.\");\n      } catch (e) { toast(e.message); }\n    }\n    async function logoutAllDevices() {\n      if (!token) return toast(\"Please login first\");\n      if (!confirm(\"All devices se logout karna hai? Aap is device se bhi logout ho jayenge.\")) return;\n      try {\n        await api(\"/api/auth/logout-all\", { method: \"POST\", body: \"{}\" });\n        token = \"\"; user = null;\n        localStorage.removeItem(\"fiewin_token\");\n        localStorage.removeItem(\"fiewin_user\");\n        renderAuthUI(); switchTab(\"home\"); toast(\"All devices logged out\");\n      } catch (e) { toast(e.message); }\n    }\n    const FIEWIN_LATEST_APK_URL = \"https://github.com/fresh-lang/fiewin/releases/latest/download/FieWin.apk\";\n    async function checkLatestApk() {\n      try {\n        const response = await fetch(\"https://api.github.com/repos/fresh-lang/fiewin/releases/latest\", { headers: { Accept: \"application/vnd.github+json\" }, cache: \"no-store\" });\n        if (!response.ok) return;\n        const release = await response.json();\n        const tag = String(release.tag_name || \"\");\n        if (!tag) return;\n        const dismissedUntil = Number(localStorage.getItem(\"fiewin_update_dismissed_until\") || 0);\n        if (Date.now() < dismissedUntil) return;\n        const apkAsset = (release.assets || []).find(a => a.name === \"FieWin.apk\");\n        if (!apkAsset || !apkAsset.browser_download_url) return;\n        if (document.getElementById(\"fiewinUpdateOverlay\")) return;\n        const overlay = document.createElement(\"div\");\n        overlay.id = \"fiewinUpdateOverlay\";\n        overlay.style.cssText = \"position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:22px;font-family:system-ui,sans-serif\";\n        const safeTag = tag.replace(/[&<>\"']/g, c => ({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]));\n        overlay.innerHTML = '<div style=\"width:100%;max-width:360px;background:linear-gradient(145deg,#1b2440,#0d1324);border:1px solid rgba(245,190,75,.65);border-radius:20px;padding:24px 20px;text-align:center;color:#fff;box-shadow:0 18px 55px rgba(0,0,0,.55)\"><div style=\"font-size:34px;margin-bottom:8px\">♛</div><div style=\"font-size:21px;font-weight:900;color:#ffd778\">New Update Available</div><div style=\"font-size:13px;color:#cbd5e1;margin:10px 0 7px\">A new version of FieWin is ready.</div><div style=\"font-size:12px;color:#94a3b8;margin-bottom:20px\">Version: '+safeTag+'<br>Tap Update Now to download the APK. Install it using the Android installer.</div><button id=\"fiewinUpdateNow\" style=\"width:100%;border:0;border-radius:12px;padding:13px;background:linear-gradient(90deg,#f6c65b,#e6a92e);color:#17120a;font-weight:900;font-size:15px\">Update Now</button><button id=\"fiewinUpdateLater\" style=\"width:100%;border:1px solid #475569;border-radius:12px;padding:11px;margin-top:9px;background:#202b43;color:#e2e8f0;font-weight:700;font-size:13px\">Later</button></div>';\n        document.body.appendChild(overlay);\n        document.getElementById(\"fiewinUpdateNow\").onclick = function() {\n          localStorage.setItem(\"fiewin_update_download_started\", tag);\n          document.getElementById(\"fiewinUpdateNow\").textContent = \"Opening download…\";\n          window.location.href = apkAsset.browser_download_url;\n        };\n        document.getElementById(\"fiewinUpdateLater\").onclick = function() {\n          localStorage.setItem(\"fiewin_update_dismissed_until\", String(Date.now() + 12 * 60 * 60 * 1000));\n          overlay.remove();\n        };\n      } catch (e) {}\n    }\n    async function loadPromo() {\n      if (!token) return;\n      try {\n        const d = await api(\"/api/promo/status\");\n        document.getElementById(\"myInviteCode\").textContent = d.invite_code || \"--\";\n        const referralLink = d.invite_code ? (\"https://fiewin.fiewin-app.workers.dev/share/?ref=\" + encodeURIComponent(d.invite_code)) : \"\";\n        const referralInput = document.getElementById(\"myReferralLink\"); if (referralInput) referralInput.value = referralLink;\n        document.getElementById(\"myTeamCount\").textContent = d.team_count;\n        document.getElementById(\"commBal\").textContent = `₹${Number(d.commission_balance).toFixed(2)}`;\n        document.getElementById(\"streakText\").textContent = `Streak: ${d.checkin_streak} days`;\n        const btn = document.getElementById(\"checkinBtn\");\n        btn.disabled = d.checked_in_today;\n        btn.textContent = d.checked_in_today ? \"Claimed Today\" : \"Claim Daily\";\n      } catch (e) {}\n    }\n    function getReferralShareLink() { const field = document.getElementById(\"myReferralLink\"); return field?.value || \"\"; }\n    function shareReferralWhatsApp() { const link = getReferralShareLink(); if (!link) { toast(\"Referral link abhi load nahi hua\"); return; } const message = \"Join me on FieWin! Register using my referral link: \" + link; window.open(\"https://wa.me/?text=\" + encodeURIComponent(message), \"_blank\"); }\n    async function copyReferralLink() { const link = getReferralShareLink(); if (!link) { toast(\"Referral link abhi load nahi hua\"); return; } try { await navigator.clipboard.writeText(link); toast(\"Referral link copied\"); } catch (e) { const field = document.getElementById(\"myReferralLink\"); field.select(); document.execCommand(\"copy\"); toast(\"Referral link copied\"); } }\n    async function doCheckin() {\n      try {\n        const res = await api(\"/api/promo/checkin\", { method: \"POST\" });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI(); toast(`Daily bonus ₹${res.reward} added!`); loadPromo();\n      } catch (e) { toast(e.message); }\n    }\n    async function claimCommission() {\n      try {\n        const res = await api(\"/api/promo/claim-commission\", { method: \"POST\" });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI(); toast(`₹${res.claimed} commission transferred!`); loadPromo();\n      } catch (e) { toast(e.message); }\n    }\n    async function loadWallet() {\n      if (!token || !user) {\n        renderAuthUI();\n        return;\n      }\n      const depositList = document.getElementById(\"depositList\");\n      const withdrawList = document.getElementById(\"withdrawList\");\n      const txList = document.getElementById(\"txList\");\n      if (depositList) depositList.innerHTML = '<div class=\"muted\">Loading deposits…</div>';\n      if (withdrawList) withdrawList.innerHTML = '<div class=\"muted\">Loading withdrawals…</div>';\n      if (txList) txList.innerHTML = '<div class=\"muted\">Loading transactions…</div>';\n      try {\n        const data = await api(\"/api/wallet\");\n        user.wallet_balance = data.balance; user.wager_required = data.wager_required;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI();\n        const wagerLeft = document.getElementById(\"wagerLeft\"); if (wagerLeft) wagerLeft.textContent = `₹${Number(data.wager_required || 0).toFixed(2)}`;\n\n        document.getElementById(\"depositList\").innerHTML = (data.deposits || []).length\n          ? data.deposits.map(d => `\n            <div class=\"list-item\">\n              <div><strong>₹${d.amount}</strong> • <code>${d.gateway_order_id || d.id}</code>${d.utr ? ` • UTR:${d.utr}` : \"\"}</div>\n              <div class=\"row\">\n                <strong>${d.status}</strong>\n                ${d.gateway_order_id && d.status === \"PENDING\" ? `<button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"verifyRupayexOrder('${d.gateway_order_id}')\">Verify</button>` : \"\"}\n              </div>\n            </div>`).join(\"\")\n          : `<div class=\"muted\">No deposits</div>`;\n\n        document.getElementById(\"withdrawList\").innerHTML = (data.withdrawals || []).length\n          ? data.withdrawals.map(w => `\n            <div class=\"list-item\">\n              <div><strong>₹${w.amount}</strong> (${w.method}) • <code>${w.gateway_payout_id || w.id}</code></div>\n              <div class=\"row\">\n                <strong>${w.status}</strong>\n                ${w.gateway_payout_id ? `<button class=\"btn btn-ghost\" style=\"padding:4px 8px;\" onclick=\"checkPayoutStatus('${w.gateway_payout_id}')\">Status</button>` : \"\"}\n              </div>\n            </div>`).join(\"\")\n          : `<div class=\"muted\">No withdrawals</div>`;\n\n        const gameTx=(data.transactions||[]).filter(t=>![\"WALLET\",\"DEPOSIT\",\"WITHDRAW\",\"PROMO\"].includes(String(t.game||\"\").toUpperCase()) && !String(t.type||\"\").toUpperCase().includes(\"DEPOSIT\") && !String(t.type||\"\").toUpperCase().includes(\"WITHDRAW\"));\n        const gameBox=document.getElementById(\"gameHistoryList\");\n        if(gameBox) gameBox.innerHTML=gameTx.length?gameTx.map(t=>'<div class=\"list-item\"><span>'+String(t.game||\"Game\")+' · '+String(t.type||\"\")+'</span><strong>₹'+Number(t.amount||0).toFixed(2)+'</strong></div>').join(\"\"):'<div class=\"muted\">No game transactions found.</div>';\n        document.getElementById(\"txList\").innerHTML = (data.transactions || []).length\n          ? data.transactions.map(t => `<div class=\"list-item\"><span>${t.game} • ${t.type}</span><strong>${t.amount >= 0 ? \"+\" : \"\"}₹${t.amount}</strong></div>`).join(\"\")\n          : `<div class=\"muted\">No transactions</div>`;\n      } catch (e) {\n        if (e.message === \"Unauthorized\") {\n          token = \"\"; user = null;\n          localStorage.removeItem(\"fiewin_token\");\n          localStorage.removeItem(\"fiewin_user\");\n          renderAuthUI();\n          if (depositList) depositList.innerHTML = '<div class=\"muted\">Session expired. Please login again.</div>';\n          if (withdrawList) withdrawList.innerHTML = '<div class=\"muted\">Login required to view withdrawals.</div>';\n          if (txList) txList.innerHTML = '<div class=\"muted\">Login required to view transactions.</div>';\n        } else {\n          if (depositList) depositList.innerHTML = '<div class=\"muted\">Could not load deposits. Please refresh and try again.</div>';\n          if (withdrawList) withdrawList.innerHTML = '<div class=\"muted\">Could not load withdrawals. Please refresh and try again.</div>';\n          if (txList) txList.innerHTML = '<div class=\"muted\">Could not load transactions. Please refresh and try again.</div>';\n          toast(e.message || \"Wallet could not be loaded\");\n        }\n      }\n    }\n    window.showWingoHistoryTab = function(tab) {\n      const showRecord = tab !== \"bets\";\n      const recordPanel = document.getElementById(\"recordTabPanel\");\n      const betPanel = document.getElementById(\"betTabPanel\");\n      const recordBtn = document.getElementById(\"recordTabBtn\");\n      const betBtn = document.getElementById(\"betTabBtn\");\n      if (recordPanel) recordPanel.style.display = showRecord ? \"block\" : \"none\";\n      if (betPanel) betPanel.style.display = showRecord ? \"none\" : \"block\";\n      if (recordBtn) recordBtn.classList.toggle(\"active\", showRecord);\n      if (betBtn) betBtn.classList.toggle(\"active\", !showRecord);\n    };\n    async function loadWingoState() {\n      try {\n        const data = await api(`/api/wingo/state?mode=${wingoMode}`);\n        const r = data.activeRound;\n        document.getElementById(\"periodId\").textContent = r.period_id;\n        roundEndTime = Number(r.end_time);\n        clockOffset = Number(r.server_now) - Date.now();\n                const rows = Array.isArray(data.history) ? data.history : [];\n        const recordNumber = h => h.winning_number !== null && h.winning_number !== undefined && String(h.winning_number).trim() !== \"\" && Number.isFinite(Number(h.winning_number)) ? Number(h.winning_number) : null;\n        const recordColour = h => {\n          const raw = String(h.winning_colour || \"\").toUpperCase();\n          if (raw.includes(\"GREEN\")) return \"GREEN\";\n          if (raw.includes(\"RED\")) return \"RED\";\n          if (raw.includes(\"VIOLET\")) return \"VIOLET\";\n          const n = recordNumber(h);\n          if (n === 0 || n === 5) return \"VIOLET\";\n          if (n !== null) return n % 2 === 0 ? \"RED\" : \"GREEN\";\n          return \"—\";\n        };\n        const recordSize = h => {\n          const raw = String(h.winning_size || \"\").toUpperCase();\n          if (raw === \"BIG\" || raw === \"SMALL\") return raw;\n          const n = recordNumber(h);\n          return n === null ? \"—\" : (n >= 5 ? \"BIG\" : \"SMALL\");\n        };\n        const recordNode = document.getElementById(\"resultHistory\");\n        recordNode.className = \"result-feed record-grid\";\n        recordNode.innerHTML = rows.length\n          ? rows.map(h => {\n              const n = recordNumber(h), colour = recordColour(h), size = recordSize(h);\n              const cls = colour === \"GREEN\" ? \"dot-green\" : colour === \"RED\" ? \"dot-red\" : \"dot-violet\";\n              return `<div class=\"result-feed-row\"><div class=\"record-cell period-cell\">${h.period_id ?? \"—\"}</div><div class=\"record-cell\"><span class=\"result-number ${cls}\">${n === null ? \"—\" : n}</span></div><div class=\"record-cell\"><span class=\"result-size ${size.toLowerCase()}\">${size}</span></div><div class=\"record-cell\"><span class=\"result-colour ${colour.toLowerCase()}\">${colour}</span></div></div>`;\n            }).join(\"\")\n          : '<div class=\"muted record-empty\">No settled results yet</div>';\n        if (token && Array.isArray(data.myBets)) {\n          document.getElementById(\"myWingoBets\").innerHTML = data.myBets.length\n            ? data.myBets.slice(0, 8).map(b => `<div class=\"list-item\"><span>#${b.period_id} • ${b.bet_value} (₹${b.amount})</span><strong>${b.status}${b.payout > 0 ? ` +₹${b.payout}` : \"\"}</strong></div>`).join(\"\")\n            : `<div class=\"muted\">No bets yet</div>`;\n        }\n      } catch (e) { console.error(\"Wingo state load failed:\", e); toast(e.message || \"Game state load failed\"); }\n    }\n    let selectedWingoBets = { COLOUR: [], SIZE: [], NUMBER: [] };\n    function selectWingoBet(type, value, button) {\n      const picks = selectedWingoBets[type]; const i = picks.indexOf(value); if (i >= 0) picks.splice(i, 1); else picks.push(value); if (button) button.classList.toggle('wingo-option-selected', i < 0);\n      const count = selectedWingoBets.COLOUR.length + selectedWingoBets.SIZE.length + selectedWingoBets.NUMBER.length; const confirm = document.getElementById('wingoConfirmBtn'); if (confirm) { confirm.disabled = count === 0; confirm.textContent = count ? 'BET NOW · ' + count + ' PICKS · ₹' + (currentStake * count) : 'BET NOW'; }\n    }\n    function confirmWingoBet() { const bets = []; ['COLOUR','SIZE','NUMBER'].forEach(type => selectedWingoBets[type].forEach(value => bets.push({bet_type:type,bet_value:value,amount:currentStake}))); if (!bets.length) { toast('Select one or more options first'); return; } placeWingoBets(bets); }\n    async function placeWingoBets(bets) {\n      try {\n        const total = currentStake * bets.length;\n        const res = await api(\"/api/wingo/bet\", {\n          method: \"POST\", body: JSON.stringify({ mode: wingoMode, bets })\n        });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        selectedWingoBets = { COLOUR: [], SIZE: [], NUMBER: [] };\n        document.querySelectorAll('#wingoBetBoard .wingo-option-selected').forEach(el => el.classList.remove('wingo-option-selected'));\n        const confirm = document.getElementById('wingoConfirmBtn');\n        if (confirm) { confirm.disabled = true; confirm.textContent = 'BET NOW'; }\n        renderAuthUI();\n        toast(bets.length + ' bets placed · Total ₹' + total);\n        loadWingoState();\n      } catch (e) { toast(e.message); }\n    }\n        function openGame(game) {\n      if (game === \"TEEN_PATTI\" || game === \"RUMMY\") {\n        crdGame = game;\n        document.getElementById(\"cardsBox\").style.display = \"block\";\n        document.getElementById(\"crdTitle\").textContent = game === \"TEEN_PATTI\" ? \"Teen Patti Showdown\" : \"Rummy Deadwood\";\n        document.getElementById(\"crdOutput\").innerHTML = \"\";\n        return;\n      }\n      casGame = game;\n      document.getElementById(\"casinoBox\").style.display = \"block\";\n      document.getElementById(\"casinoBox\").classList.add(\"game-page-active\");\n      document.getElementById(\"casinoBox\").classList.toggle(\"kraken-fullscreen\", game === \"POWER_OF_KRAKEN_I\");\n      document.getElementById(\"casTitle\").textContent = game === \"POWER_OF_KRAKEN_I\" ? \"POWER OF THE KRAKEN I\" : game.replace(\"_\", \" \");\n      if (game === \"SLOTS\" || game === \"POWER_OF_KRAKEN_I\") krakenStartAmbience(); else krakenStopAmbience();\n      document.getElementById(\"casOutput\").innerHTML = \"\";\n      document.getElementById(\"slotStage\").style.display = game === \"SLOTS\" ? \"grid\" : \"none\";\n      document.getElementById(\"krakenStage\").style.display = game === \"POWER_OF_KRAKEN_I\" ? \"block\" : \"none\";\n      document.getElementById(\"krakenSoundControls\").style.display = (game === \"SLOTS\" || game === \"POWER_OF_KRAKEN_I\") ? \"flex\" : \"none\";\n      document.getElementById(\"casinoPlayButton\").textContent = game === \"POWER_OF_KRAKEN_I\" ? \"SPIN\" : \"Play Round\";\n      document.getElementById(\"krakenResult\").textContent = \"Choose your bet and press SPIN\";\n      stopKrakenAuto();\n      const row = document.getElementById(\"casChoiceRow\");\n      if (game === \"DRAGON_TIGER\") {\n        casChoice = \"DRAGON\";\n        row.innerHTML = `<button class=\"chip active\" onclick=\"pickCas('DRAGON',this)\">Dragon</button><button class=\"chip\" onclick=\"pickCas('TIGER',this)\">Tiger</button><button class=\"chip\" onclick=\"pickCas('TIE',this)\">Tie (8x)</button>`;\n      } else if (game === \"ANDAR_BAHAR\") {\n        casChoice = \"ANDAR\";\n        row.innerHTML = `<button class=\"chip active\" onclick=\"pickCas('ANDAR',this)\">Andar</button><button class=\"chip\" onclick=\"pickCas('BAHAR',this)\">Bahar</button>`;\n      } else if (game === \"POWER_OF_KRAKEN_I\") {\n        casChoice = \"SPIN\";\n        row.innerHTML = `<span class=\"muted\">10 paylines · Kraken Wild · Scatter pays anywhere</span>`;\n      } else {\n        casChoice = \"SPIN\";\n        row.innerHTML = `<span class=\"muted\">3x 777 = 10x • 3x Same = 4x • Pair = 1.4x</span>`;\n      }\n    }\n    function closeCasino() { stopKrakenAuto(); krakenStopAmbience(); const box=document.getElementById(\"casinoBox\"); box.style.display=\"none\"; box.classList.remove(\"kraken-fullscreen\",\"game-page-active\"); }\n    function pickCas(val, btn) {\n      casChoice = val;\n      document.querySelectorAll(\"#casChoiceRow .chip\").forEach(c => c.classList.remove(\"active\"));\n      if (btn) btn.classList.add(\"active\");\n    }\n    async function playCasino(fromAuto = false) {\n      if (casinoSpinning) return false;\n      casinoSpinning = true;\n      const isKraken = casGame === \"POWER_OF_KRAKEN_I\";\n      const spinButton = document.getElementById(\"casinoPlayButton\");\n      if (spinButton) spinButton.disabled = true;\n      try {\n        const amount = Number(document.getElementById(\"casAmount\").value);\n        if (isKraken) {\n          document.querySelectorAll(\".kraken-cell\").forEach(cell => { cell.classList.remove(\"win\"); cell.classList.add(\"spinning\"); });\n          document.getElementById(\"krakenResult\").className = \"kraken-result\";\n          document.getElementById(\"krakenResult\").textContent = \"THE KRAKEN IS SPINNING…\";\n          krakenPlay(\"spin\");\n        } else if (casGame === \"SLOTS\") {\n          krakenPlay(\"spin\");\n          [\"reel0\", \"reel1\", \"reel2\"].forEach(id => (document.getElementById(id).textContent = \"⟳\"));\n        }\n        const res = await api(\"/api/game/play\", { method: \"POST\", body: JSON.stringify({ game: casGame, amount, choice: casChoice }) });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI();\n        const o = res.outcome || {};\n        if (isKraken && Array.isArray(o.grid)) {\n          const delay = document.getElementById(\"krakenTurbo\").checked ? 90 : 260;\n          for (let col = 0; col < 5; col++) {\n            await new Promise(resolve => setTimeout(resolve, delay));\n            for (let row = 0; row < 4; row++) {\n              const cell = document.getElementById(\"krakenCell\" + (row * 5 + col));\n              const art = {KRAKEN:\"🐙\",TRIDENT:\"🔱\",SHIP:\"🚢\",PEARL:\"💎\",ANCHOR:\"⚓\",SHELL:\"🐚\",SCATTER:\"🧿\",A:\"A\",K:\"K\",Q:\"Q\",J:\"J\"};\n              const symbol = String(o.grid[row][col] || ''); const labels = {KRAKEN:'KRAKEN',TRIDENT:'TRIDENT',SHIP:'SHIP',PEARL:'PEARL',ANCHOR:'ANCHOR',SHELL:'SHELL',SCATTER:'WILD',A:'A',K:'K',Q:'Q',J:'J'}; cell.dataset.symbol = symbol; cell.innerHTML = '<span class="kraken-symbol">' + (art[symbol] || symbol) + '</span><small class="kraken-symbol-label">' + (labels[symbol] || symbol) + '</small>'; \n              cell.classList.remove(\"spinning\");\n            }\n            krakenPlay(\"stop\");\n          }\n          const winning = new Set();\n          (o.winningLines || []).forEach(line => (line.cells || []).forEach(index => winning.add(index)));\n          if (o.scatterCount >= 3) (o.scatterCells || []).forEach(index => winning.add(index));\n          winning.forEach(index => document.getElementById(\"krakenCell\" + index)?.classList.add(\"win\"));\n          if (res.win_amount > 0) krakenPlay(res.win_amount >= amount * 10 ? \"bigwin\" : \"win\");\n          else krakenPlay(\"lose\");\n          const result = document.getElementById(\"krakenResult\");\n          result.className = \"kraken-result\" + (res.win_amount > 0 ? \" win\" : \"\");\n          result.textContent = res.win_amount > 0 ? \"🌊 YOU WON ₹\" + Number(res.win_amount).toFixed(2) + \"!\" : \"NO WIN — TRY AGAIN\";\n          const lineText = (o.winningLines || []).map(line => line.symbol + \" ×\" + line.count + \" · \" + (line.ways || 1) + \" ways (₹\" + Number(line.payout).toFixed(2) + \")\").join(\" · \");\n          document.getElementById(\"casOutput\").textContent = (lineText || \"No paylines matched\") + (o.scatterCount >= 3 ? \" · Scatter ×\" + o.scatterCount + \" · Scatter win ₹\" + Number(o.scatterWin).toFixed(2) : \"\");\n        } else if (casGame === \"SLOTS\" && Array.isArray(o.reels)) {\n          for (let i = 0; i < 3; i++) {\n            await new Promise(resolve => setTimeout(resolve, 240));\n            document.getElementById(\"reel\" + i).textContent = o.reels[i];\n            krakenPlay(\"stop\");\n          }\n          if (res.win_amount > 0) krakenPlay(res.win_amount >= amount * 4 ? \"bigwin\" : \"win\");\n          else krakenPlay(\"lose\");\n        }\n        if (!isKraken) {\n          const badge = res.win_amount > 0\n            ? '<div style=\"color:#34d399;font-weight:900;\">WON ₹' + res.win_amount + '!</div>'\n            : '<div style=\"color:#f87171;font-weight:800;\">NO WIN</div>';\n          document.getElementById(\"casOutput\").innerHTML = badge + '<div class=\"muted mt-2\">' + JSON.stringify(o) + '</div>';\n        }\n        return true;\n      } catch (e) {\n        if (isKraken) {\n          document.querySelectorAll(\".kraken-cell\").forEach(cell => cell.classList.remove(\"spinning\"));\n          document.getElementById(\"krakenResult\").textContent = e.message;\n        }\n        toast(e.message);\n        return false;\n      } finally {\n        casinoSpinning = false;\n        if (spinButton) spinButton.disabled = false;\n      }\n    }\n    function changeKrakenBet(delta) {\n      const input = document.getElementById(\"casAmount\");\n      const current = Number(input.value) || 10;\n      input.value = Math.max(10, Math.min(100000, current + delta));\n    }\n    async function startKrakenAuto() {\n      if (krakenAutoRunning) return;\n      krakenAutoRunning = true;\n      let remaining = Number(document.getElementById(\"krakenAutoCount\").value) || 10;\n      while (krakenAutoRunning && remaining > 0) {\n        const ok = await playCasino(true);\n        if (!ok) break;\n        remaining--;\n        if (remaining > 0) await new Promise(resolve => setTimeout(resolve, 220));\n      }\n      krakenAutoRunning = false;\n    }\n    function stopKrakenAuto() { krakenAutoRunning = false; }\n    async function playCards() {\n      try {\n        const amount = Number(document.getElementById(\"crdAmount\").value);\n        const res = await api(\"/api/game/play\", { method: \"POST\", body: JSON.stringify({ game: crdGame, amount, choice: \"PLAY\" }) });\n        user.wallet_balance = res.balance;\n        localStorage.setItem(\"fiewin_user\", JSON.stringify(user));\n        renderAuthUI();\n        const o = res.outcome || {};\n        const head = res.win_amount > 0\n          ? `<div style=\"color:#34d399;font-weight:900;\">YOU WON ₹${res.win_amount}!</div>`\n          : `<div style=\"color:#f87171;font-weight:800;\">DEALER / TABLE WON</div>`;\n        if (crdGame === \"TEEN_PATTI\") {\n          document.getElementById(\"crdOutput\").innerHTML = `${head}\n            <div class=\"mt-2\">You: ${renderCardChips(o.playerCards)} <span class=\"muted\">${o.playerHand}</span></div>\n            <div class=\"mt-2\">Dealer: ${renderCardChips(o.dealerCards)} <span class=\"muted\">${o.dealerHand}</span></div>`;\n        } else {\n          document.getElementById(\"crdOutput\").innerHTML = `${head}\n            <div class=\"mt-2\">Your 7 Cards: ${renderCardChips(o.playerCards)}</div>\n            <div class=\"muted mt-2\">Deadwood: <strong>${o.playerDeadwood}</strong> (Melds: ${(o.playerMelds || []).join(\", \") || \"None\"}) • Dealer Deadwood: <strong>${o.dealerDeadwood}</strong></div>`;\n        }\n      } catch (e) { toast(e.message); }\n    }\n    setInterval(() => {\n      if (!roundEndTime) return;\n      const nowServer = Date.now() + clockOffset;\n      const left = Math.max(0, Math.ceil((roundEndTime - nowServer) / 1000));\n      document.getElementById(\"countdown\").textContent = `${String(Math.floor(left/60)).padStart(2,\"0\")}:${String(left%60).padStart(2,\"0\")}`;\n      if (lastFiveAlertRound !== roundEndTime) { lastFiveAlertRound = roundEndTime; lastFiveAlertTick = -1; }\n      const alertBox = document.getElementById(\"roundAlert\");\n      if (left > 0 && left <= 5 && isWingoPageActive()) {\n        alertBox.classList.add(\"show\");\n        document.getElementById(\"roundAlertCount\").textContent = String(left);\n        if (lastFiveAlertTick !== left) { lastFiveAlertTick = left; playRoundBeep(); }\n      } else { alertBox.classList.remove(\"show\"); }\n      const locked = left <= 5;\n      document.getElementById(\"lockPill\").style.display = locked ? \"inline-block\" : \"none\";\n      document.getElementById(\"wingoBetBoard\").classList.toggle(\"wingo-locked\", locked);\n      document.getElementById(\"wingoLockNote\").classList.toggle(\"show\", locked);\n      if (left === 0 && lastWingoZeroRefresh !== roundEndTime) {\n        lastWingoZeroRefresh = roundEndTime;\n        alertBox.classList.remove(\"show\");\n        setTimeout(async () => {\n          await loadWingoState();\n          if (token) loadWallet();\n        }, 250);\n      }\n    }, 500);\n    (async function init() {\n      renderAuthUI();\n      switchTab(\"home\");\n      checkLatestApk();\n      try { const cfg = await fetch(API_BASE + \"/api/config\").then(r => r.json()); config = { ...config, ...cfg }; } catch (e) {}\n      loadWingoState();\n      if (token) { loadWallet(); loadProfile(); }\n    })();\n    const FIEWIN_CLIENT_BUILD = "2026-12-13-kraken-autoupdate-1";\n    setInterval(async () => {\n      try {\n        const response = await fetch(API_BASE + "/api/version?t=" + Date.now(), { cache: "no-store" });\n        if (!response.ok) return;\n        const latest = await response.json();\n        if (latest.build_id && latest.build_id !== FIEWIN_CLIENT_BUILD) window.location.reload();\n      } catch (_) {}\n    }, 60000);\n  </script>\n</body>\n</html>\n";
const ADMIN_HTML = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>FieWin Admin Console</title>\n<style>\n:root{color-scheme:dark;--bg:#0b0a0e;--panel:#19151b;--panel2:#241c20;--gold:#f5c451;--red:#e84b58;--muted:#b8b2a6;--line:rgba(245,196,81,.2)}\n*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 5% 0%,#3a1d25 0,transparent 32%),linear-gradient(160deg,#09090d,#171017 65%,#09090d);color:#fffaf0;font:14px system-ui,sans-serif;min-height:100vh}\n.wrap{max-width:1100px;margin:auto;padding:16px}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.brand{font-size:23px;font-weight:950;color:var(--gold);letter-spacing:1px}.muted{color:var(--muted);font-size:12px}.card{background:linear-gradient(145deg,#241c20,#151319);border:1px solid var(--line);border-radius:16px;padding:15px;margin-top:13px;box-shadow:0 10px 28px #0005}.row{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.row>*{max-width:100%}input,select{background:#17141b;color:#fff;border:1px solid var(--line);border-radius:10px;padding:11px 12px;font:inherit;min-width:0}input{flex:1}button,.linkbtn{border:0;border-radius:10px;padding:10px 13px;background:linear-gradient(135deg,#ffe18a,#d49b2e);color:#211708;font-weight:800;cursor:pointer;text-decoration:none;display:inline-block}button.secondary{background:#33272a;color:#fff5df;border:1px solid var(--line)}button.danger{background:linear-gradient(135deg,#ff687a,#c62f49);color:white}button:disabled{opacity:.5;cursor:not-allowed}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.stat{background:#211b22;border:1px solid var(--line);border-radius:13px;padding:13px}.stat b{display:block;color:var(--gold);font-size:22px;margin-top:4px}.section-title{font-size:16px;font-weight:900;margin-bottom:10px}.item{padding:11px 0;border-bottom:1px solid #ffffff12;display:flex;justify-content:space-between;gap:12px;align-items:center}.item:last-child{border:0}.item-main{min-width:0;overflow-wrap:anywhere}.pill{display:inline-block;border:1px solid var(--line);border-radius:99px;padding:3px 8px;color:var(--gold);font-size:11px}.split{display:grid;grid-template-columns:1fr 1fr;gap:12px}.hidden{display:none!important}.empty{color:var(--muted);padding:10px 0}.formgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.formgrid input,.formgrid select{width:100%}.positive{color:#43d69a}.negative{color:#ff7583}#loginCard{max-width:520px;margin:28px auto}.foot{padding:18px;text-align:center;color:var(--muted);font-size:11px}\n@media(max-width:720px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.split{grid-template-columns:1fr}.wrap{padding:11px}.item{align-items:flex-start}.item button{white-space:nowrap}}\n\n    /* FieWin stake input + upward latest-result feed */\n    .stake-panel{background:linear-gradient(135deg,rgba(29,55,94,.72),rgba(13,25,49,.92));border:1px solid rgba(66,217,255,.28);border-radius:18px;padding:13px;box-shadow:0 10px 26px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.08)}\n    .stake-panel .row{align-items:stretch;gap:8px}\n    .stake-panel .chip{min-height:42px;border-radius:12px;background:linear-gradient(145deg,#263d62,#172844);border:1px solid rgba(158,196,255,.22);font-weight:900}\n    .stake-panel .chip.active{background:linear-gradient(135deg,#42d9ff,#5488ff);color:#071426;border-color:transparent;box-shadow:0 0 16px rgba(66,217,255,.28)}\n    .stake-input-wrap{display:flex;align-items:center;gap:4px;min-width:94px;flex:1;border-radius:13px;padding:0 10px;background:linear-gradient(145deg,#0b1427,#172b4a);border:1px solid rgba(66,217,255,.55);box-shadow:inset 0 2px 8px #0006,0 0 14px rgba(66,217,255,.10)}\n    .stake-input-wrap span{font-size:17px;font-weight:950;color:#42d9ff}\n    #stakeInput{width:100%!important;max-width:none!important;min-width:0;border:0!important;outline:0;background:transparent!important;color:#fff!important;font-size:18px!important;font-weight:950;text-align:left!important;padding:10px 0!important;box-shadow:none!important}\n    #stakeInput::-webkit-inner-spin-button,#stakeInput::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}\n    .result-feed-card{margin-top:12px;padding:12px;border-radius:16px;background:linear-gradient(145deg,rgba(22,39,70,.92),rgba(10,19,38,.96));border:1px solid rgba(118,177,255,.2);overflow:hidden}\n    .result-feed-card .section-title{margin-bottom:8px}\n    .result-feed{display:flex;flex-direction:column;gap:7px;max-height:220px;overflow:hidden}\n    .result-feed-row{display:grid;grid-template-columns:minmax(0,1.3fr) 34px 54px minmax(55px,.8fr) auto;align-items:center;gap:8px;padding:8px 9px;border-radius:11px;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.055);font-size:11px;animation:resultRise .42s ease both}\n    .result-period{color:#a8b7d2;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}\n    .result-number{width:28px;height:28px;display:grid;place-items:center;border-radius:50%;font-size:14px;font-weight:950;color:white;box-shadow:0 3px 10px #0005}\n    .result-number.dot-green{background:#0bbd83}.result-number.dot-red{background:#f04462}.result-number.dot-violet{background:#9454e8}\n    .result-size{font-weight:850;color:#f4d58a}.result-colour{font-weight:850;color:#c7d7f4}\n    .result-latest-tag{font-size:8px;font-weight:950;letter-spacing:.6px;color:#061526;background:#42d9ff;border-radius:99px;padding:4px 6px}\n    .result-newest{border-color:rgba(66,217,255,.32);background:linear-gradient(90deg,rgba(66,217,255,.11),rgba(255,255,255,.035))}\n    @keyframes resultRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}\n    @media(max-width:380px){.stake-panel .chip{min-width:0;flex:1;padding:6px 7px}.result-feed-row{grid-template-columns:minmax(0,1fr) 30px 45px minmax(45px,.7fr) auto;gap:5px;padding:7px 6px}}\n</style>\n</head>\n<body><main class=\"wrap\">\n<header class=\"top\"><div><div class=\"brand\">FieWin <span class=\"pill\">ADMIN</span></div><div class=\"muted\">Management console · secure PIN session</div></div><a class=\"linkbtn\" href=\"index.html\">Open FieWin</a></header>\n<section id=\"loginCard\" class=\"card\"><div class=\"section-title\">Admin Login</div><div class=\"row\"><input id=\"adminPin\" type=\"password\" placeholder=\"Enter Admin PIN\" autocomplete=\"current-password\"><button onclick=\"unlock()\">Unlock Admin</button></div><div class=\"muted\" style=\"margin-top:9px\">PIN is used for this page session only and is not saved in browser storage.</div></section>\n<div id=\"console\" class=\"hidden\">\n<section class=\"card\"><div class=\"row\" style=\"justify-content:space-between\"><div><div class=\"section-title\">Dashboard Overview</div><div class=\"muted\" id=\"lastRefresh\">Not refreshed</div></div><div class=\"row\"><button class=\"secondary\" onclick=\"loadAdmin()\">Refresh</button><button class=\"danger\" onclick=\"lockAdmin()\">Lock</button></div></div>\n<div class=\"grid\" style=\"margin-top:12px\"><div class=\"stat\"><div class=\"muted\">Registered users</div><b id=\"statUsers\">—</b></div><div class=\"stat\"><div class=\"muted\">Pending deposits</div><b id=\"statDeposits\">—</b></div><div class=\"stat\"><div class=\"muted\">Active payouts</div><b id=\"statPayouts\">—</b></div><div class=\"stat\"><div class=\"muted\">Rupayex balance</div><b id=\"gwBal\">—</b></div></div></section>\n<section class=\"card\"><div class=\"section-title\">Parity Round Control</div><div class=\"muted\">1M period: <b id=\"p1m\">—</b> · 3M period: <b id=\"p3m\">—</b></div><div class=\"row\" style=\"margin-top:10px\"><select id=\"overrideMode\"><option value=\"1M\">Fast Parity · 1 Min</option><option value=\"3M\">Parity · 3 Min</option></select><input id=\"manualNum\" type=\"number\" min=\"0\" max=\"9\" placeholder=\"Result 0–9 (blank = auto)\" style=\"max-width:230px\"><button onclick=\"setManualResult()\">Save round result</button></div><div class=\"muted\" style=\"margin-top:7px\">Manual result override changes the active round. Use only for verified corrections.</div></section>\n<div class=\"split\">\n<section class=\"card\"><div class=\"section-title\">Pending Deposits</div><div id=\"depBox\" class=\"empty\">Loading…</div></section>\n<section class=\"card\"><div class=\"section-title\">Active Withdrawals</div><div id=\"wdBox\" class=\"empty\">Loading…</div></section>\n</div>\n<section class=\"card\"><div class=\"section-title\">User Management</div><div class=\"row\"><input id=\"userQuery\" placeholder=\"Search mobile, name or invite code\" onkeydown=\"if(event.key==='Enter')searchUsers()\"><button onclick=\"searchUsers()\">Search</button><button class=\"secondary\" onclick=\"searchUsers(true)\">Show latest</button></div><div id=\"usrBox\" class=\"empty\">Search users to manage accounts.</div></section>\n<section class=\"card\"><div class=\"section-title\">Support Chat Inbox</div><div class=\"row\"><button class=\"secondary\" onclick=\"loadSupportThreads()\">Refresh Inbox</button></div><div id=\"supportThreads\" class=\"empty\">Load support conversations.</div><div id=\"adminSupportThread\" class=\"hidden\"><div class=\"muted\" id=\"supportThreadTitle\"></div><div id=\"adminSupportMessages\" style=\"max-height:260px;overflow:auto;margin:10px 0;background:#17141b;padding:10px;border-radius:10px;\"></div><div class=\"row\"><input id=\"adminSupportReply\" placeholder=\"Reply to user...\"><button onclick=\"sendAdminSupportReply()\">Send Reply</button></div></div></section>\n<section id=\"userDetail\" class=\"card hidden\"><div class=\"row\" style=\"justify-content:space-between\"><div class=\"section-title\">User Account</div><button class=\"secondary\" onclick=\"closeUser()\">Close</button></div><div id=\"userInfo\"></div><div class=\"section-title\" style=\"margin-top:18px\">Wallet adjustment</div><div class=\"formgrid\"><select id=\"adjustDirection\"><option value=\"ADD\">Add balance</option><option value=\"DEDUCT\">Deduct balance</option></select><input id=\"adjustAmount\" type=\"number\" min=\"0.01\" step=\"0.01\" placeholder=\"Amount ₹\"><input id=\"adjustReason\" placeholder=\"Reason (required)\" style=\"grid-column:1/-1\"></div><button style=\"margin-top:9px\" onclick=\"adjustWallet()\">Review & confirm adjustment</button><div class=\"muted\" style=\"margin-top:7px\">Every adjustment is recorded in the user's ledger. Deduction above current balance is blocked.</div><div class=\"section-title\" style=\"margin-top:18px\">Password Reset</div><div class=\"muted\">First verify the account owner against the registered mobile number and UID. This changes the password and logs out every device.</div><label style=\"display:flex;gap:8px;align-items:center;margin:9px 0\"><input id=\"resetIdentityVerified\" type=\"checkbox\" style=\"flex:0\"> I verified the user identity</label><input id=\"resetVerifyNote\" placeholder=\"Verification note (required)\" style=\"width:100%;margin-bottom:8px\"><button class=\"danger\" onclick=\"resetUserPassword()\">Generate Temporary Password</button><div id=\"resetPasswordResult\" class=\"muted\" style=\"margin-top:8px\"></div><div class=\"section-title\" style=\"margin-top:18px\">Wallet ledger · latest 100</div><div id=\"ledgerBox\" class=\"empty\">Select a user.</div></section>\n</div><div class=\"foot\">FieWin Admin · Never share your Admin PIN. Payment and payout statuses should be verified with the gateway.</div>\n</main>\n<script>\nconst API_BASE=window.API_BASE||\"\";let adminUnlocked=false,selectedUser=null;\nconst $=id=>document.getElementById(id);\nfunction esc(v){return String(v??\"\").replace(/[&<>\"']/g,c=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[c]));}\nfunction pin(){return $(\"adminPin\").value.trim();}\nlet adminSession=\"\";\nasync function adminReq(path,body=null){let tokenAtSend=adminSession;try{if(!tokenAtSend)tokenAtSend=sessionStorage.getItem(\"fiewin_admin_session\")||\"\";}catch(e){}if(tokenAtSend)adminSession=tokenAtSend;const requestHeaders={\"Content-Type\":\"application/json\",\"X-Admin-Session\":tokenAtSend,\"Authorization\":\"Bearer \"+tokenAtSend};const res=await fetch(API_BASE+path,{method:body?\"POST\":\"GET\",cache:\"no-store\",credentials:\"include\",headers:requestHeaders,body:body?JSON.stringify(body):undefined});let d={};try{d=await res.json()}catch{}if(res.status===401){adminSession=\"\";try{sessionStorage.removeItem(\"fiewin_admin_session\");}catch(e){}adminUnlocked=false;$(\"console\").classList.add(\"hidden\");$(\"loginCard\").classList.remove(\"hidden\");throw new Error(\"Admin API 401 at \"+path+\". Session header sent: \"+(!!requestHeaders[\"X-Admin-Session\"])+\"; token length: \"+tokenAtSend.length+\". Server: \"+(d.error||\"Unauthorized\"));}if(!res.ok)throw new Error(d.error||\"Request failed\");return d;}\nasync function unlock(){try{const res=await fetch(API_BASE+\"/api/admin/login\",{method:\"POST\",cache:\"no-store\",headers:{\"Content-Type\":\"application/json\",\"Cache-Control\":\"no-cache\"},body:JSON.stringify({pin:pin()})});const d=await res.json();if(!res.ok)throw new Error(d.error||\"Login failed\");if(!d.token||d.token.length!==64||d.session_saved!==true)throw new Error(\"Server did not confirm saving the admin session. Please retry.\");adminSession=d.token;try{sessionStorage.setItem(\"fiewin_admin_session\",adminSession);}catch(e){}const check=await fetch(API_BASE+\"/api/admin/dashboard\",{method:\"GET\",cache:\"no-store\",credentials:\"include\",headers:{\"X-Admin-Session\":adminSession,\"Authorization\":\"Bearer \"+adminSession,\"Cache-Control\":\"no-cache\"}});if(!check.ok){const err=await check.json().catch(()=>({}));throw new Error(\"Unlock verification GET /api/admin/dashboard failed (\"+check.status+\"). Session header sent: \"+(!!adminSession)+\"; token length: \"+adminSession.length+\". Server: \"+(err.error||\"Session verification failed\"));}const dashboard=await check.json();$(\"adminPin\").value=\"\";adminUnlocked=true;$(\"loginCard\").classList.add(\"hidden\");$(\"console\").classList.remove(\"hidden\");await loadAdmin(dashboard);}catch(e){adminSession=\"\";adminUnlocked=false;$(\"console\").classList.add(\"hidden\");$(\"loginCard\").classList.remove(\"hidden\");alert(e.message);}}\nasync function lockAdmin(){try{if(adminSession)await adminReq(\"/api/admin/logout\",{});}catch(e){}adminSession=\"\";try{sessionStorage.removeItem(\"fiewin_admin_session\");}catch(e){}adminUnlocked=false;$(\"adminPin\").value=\"\";$(\"console\").classList.add(\"hidden\");$(\"loginCard\").classList.remove(\"hidden\");closeUser();}\nasync function loadAdmin(prefetched=null){if(!adminUnlocked)return;try{const d=prefetched||await adminReq(\"/api/admin/dashboard\");$(\"p1m\").textContent=d.round1M?.period_id||\"—\";$(\"p3m\").textContent=d.round3M?.period_id||\"—\";$(\"gwBal\").textContent=d.gatewayBalance==null?\"N/A\":\"₹\"+Number(d.gatewayBalance).toFixed(2);$(\"statUsers\").textContent=String(d.totalUsers ?? (d.users?.length||0));$(\"statDeposits\").textContent=d.pendingDeposits?.length||0;$(\"statPayouts\").textContent=d.pendingWithdrawals?.length||0;$(\"lastRefresh\").textContent=\"Last refreshed: \"+new Date().toLocaleString();\n$(\"depBox\").innerHTML=d.pendingDeposits.length?d.pendingDeposits.map(x=>'<div class=\"item\"><div class=\"item-main\"><b>₹'+esc(x.amount)+'</b> · '+esc(x.gateway_order_id||x.id)+'<div class=\"muted\">'+esc(x.name)+' · '+esc(x.phone)+'</div></div><button onclick=\"syncDep(\\''+esc(x.gateway_order_id||\"\")+'\\')\">Verify status</button></div>').join(\"\"):'<div class=\"empty\">No pending deposits</div>';\n$(\"wdBox\").innerHTML=d.pendingWithdrawals.length?d.pendingWithdrawals.map(x=>'<div class=\"item\"><div class=\"item-main\"><b>₹'+esc(x.amount)+'</b> · '+esc(x.method)+' · '+esc(x.status)+'<div class=\"muted\">'+esc(x.name)+' · '+esc(x.phone)+' · '+esc(x.gateway_payout_id||\"\")+'</div></div><button onclick=\"syncWd(\\''+esc(x.gateway_payout_id||\"\")+'\\')\">Sync status</button></div>').join(\"\"):'<div class=\"empty\">No active payouts</div>';\n$(\"usrBox\").innerHTML=d.users.map(userRow).join(\"\")||'<div class=\"empty\">No users yet</div>';\nawait loadSupportThreads();\n}catch(e){alert(e.message);}}\nfunction userRow(u){return '<div class=\"item\"><div class=\"item-main\"><b>'+esc(u.name)+'</b> · '+esc(u.phone)+'<div class=\"muted\">Invite: '+esc(u.invite_code)+' · Turnover: ₹'+Number(u.wager_required||0).toFixed(2)+'</div></div><div style=\"text-align:right\"><b>₹'+Number(u.wallet_balance||0).toFixed(2)+'</b><div><button class=\"secondary\" onclick=\"openUser(\\''+esc(u.id)+'\\')\">Manage</button></div></div></div>';}\nasync function searchUsers(latest=false){try{const q=latest?\"\":$(\"userQuery\").value.trim();const d=await adminReq(\"/api/admin/users?q=\"+encodeURIComponent(q));$(\"usrBox\").innerHTML=d.users.map(userRow).join(\"\")||'<div class=\"empty\">No matching users</div>';}catch(e){alert(e.message);}}\nasync function openUser(id){try{const d=await adminReq(\"/api/admin/user/ledger?user_id=\"+encodeURIComponent(id));selectedUser=d.user;$(\"userDetail\").classList.remove(\"hidden\");$(\"userInfo\").innerHTML='<div class=\"item\"><div><b>'+esc(d.user.name)+'</b><div class=\"muted\">'+esc(d.user.phone)+' · '+esc(d.user.invite_code)+'</div></div><b>₹'+Number(d.user.wallet_balance).toFixed(2)+'</b></div><div class=\"muted\">Commission: ₹'+Number(d.user.commission_balance||0).toFixed(2)+' · Turnover remaining: ₹'+Number(d.user.wager_required||0).toFixed(2)+'</div>';$(\"ledgerBox\").innerHTML=d.transactions.length?d.transactions.map(t=>'<div class=\"item\"><div class=\"item-main\"><b>'+esc(t.type)+'</b> · '+esc(t.game)+'<div class=\"muted\">'+esc(t.meta||\"\")+' · '+new Date(Number(t.created_at)).toLocaleString()+'</div></div><div class=\"'+(Number(t.amount)>=0?\"positive\":\"negative\")+'\"><b>'+(Number(t.amount)>=0?\"+\":\"−\")+'₹'+Math.abs(Number(t.amount)).toFixed(2)+'</b><div class=\"muted\">Bal ₹'+Number(t.balance_after).toFixed(2)+'</div></div></div>').join(\"\"):'<div class=\"empty\">No transactions recorded</div>';$(\"userDetail\").scrollIntoView({behavior:\"smooth\",block:\"start\"});}catch(e){alert(e.message);}}\nfunction closeUser(){selectedUser=null;$(\"userDetail\").classList.add(\"hidden\");}\nlet supportSelectedUserId=\"\";\nasync function loadSupportThreads(){try{const d=await adminReq(\"/api/admin/support/threads\");$(\"supportThreads\").innerHTML=(d.threads||[]).map(t=>\"<div class=\\\"item\\\"><div class=\\\"item-main\\\"><b>UID: \"+esc(t.uid_text||t.user_id)+\"</b><div class=\\\"muted\\\">\"+esc(t.phone||\"mobile unavailable\")+\" · \"+esc(t.last_message||\"\")+\"</div></div><button class=\\\"secondary\\\" onclick=\\\"openSupportThread('\"+esc(t.user_id)+\"')\\\">Open</button></div>\").join(\"\")||\"<div class=\\\"empty\\\">No support messages</div>\";}catch(e){alert(e.message);}}\nasync function openSupportThread(id){supportSelectedUserId=id;try{const d=await adminReq(\"/api/admin/support/messages?user_id=\"+encodeURIComponent(id));$(\"adminSupportThread\").classList.remove(\"hidden\");$(\"supportThreadTitle\").textContent=\"UID: \"+(d.uid_text||id)+\" · \"+(d.phone||\"\");$(\"adminSupportMessages\").innerHTML=(d.messages||[]).map(m=>\"<div style=\\\"padding:7px;margin:5px 0;background:\"+(m.sender===\"ADMIN\"?\"#254437\":\"#26354b\")+\";border-radius:8px\\\"><b>\"+(m.sender===\"ADMIN\"?\"Admin\":m.sender===\"USER_UNVERIFIED\"?\"Unverified request\":\"User\")+\"</b><div>\"+esc(m.message)+\"</div><small class=\\\"muted\\\">\"+new Date(Number(m.created_at)).toLocaleString()+\"</small></div>\").join(\"\")||\"No messages\";}catch(e){alert(e.message);}}\nasync function sendAdminSupportReply(){const message=$(\"adminSupportReply\").value.trim();if(!supportSelectedUserId||!message)return alert(\"Select a conversation and write a reply\");try{await adminReq(\"/api/admin/support/reply\",{user_id:supportSelectedUserId,message});$(\"adminSupportReply\").value=\"\";await openSupportThread(supportSelectedUserId);await loadSupportThreads();}catch(e){alert(e.message);}}\nasync function resetUserPassword(){if(!selectedUser)return;const verified=$(\"resetIdentityVerified\").checked,note=$(\"resetVerifyNote\").value.trim();if(!verified||note.length<5)return alert(\"Verify account ownership and enter a verification note first.\");if(!confirm(\"Reset password for UID \"+selectedUser.id+\" / mobile \"+selectedUser.phone+\"? All active sessions will be logged out.\"))return;try{const d=await adminReq(\"/api/admin/user/reset-password\",{user_id:selectedUser.id,identity_verified:true,verification_note:note});$(\"resetPasswordResult\").innerHTML=\"Temporary password (shown once): <b>\"+esc(d.temporary_password)+\"</b> <button class=\\\"secondary\\\" onclick=\\\"navigator.clipboard.writeText('\"+esc(d.temporary_password)+\"')\\\">Copy</button><div class=\\\"muted\\\">Share securely with the verified account owner. Ask them to change it after login.</div>\";$(\"resetIdentityVerified\").checked=false;$(\"resetVerifyNote\").value=\"\";}catch(e){alert(e.message);}}async function adjustWallet(){if(!selectedUser)return;const direction=$(\"adjustDirection\").value,amount=Number($(\"adjustAmount\").value),reason=$(\"adjustReason\").value.trim();if(!Number.isFinite(amount)||amount<=0||!reason){alert(\"Valid amount aur reason zaroori hai.\");return;}const action=direction===\"ADD\"?\"ADD\":\"DEDUCT\";if(!confirm(action+\" ₹\"+amount.toFixed(2)+\" for \"+selectedUser.name+\" (\"+selectedUser.phone+\")? This will create a ledger entry.\"))return;try{const d=await adminReq(\"/api/admin/user/adjust\",{user_id:selectedUser.id,direction,amount,reason});alert(\"Wallet updated. New balance: ₹\"+Number(d.balance).toFixed(2));$(\"adjustAmount\").value=\"\";$(\"adjustReason\").value=\"\";await openUser(selectedUser.id);await searchUsers();}catch(e){alert(e.message);}}\nasync function syncDep(order_id){if(!order_id)return alert(\"Gateway order ID missing\");try{const r=await adminReq(\"/api/admin/deposit/sync\",{order_id});alert(\"Deposit status: \"+r.status);await loadAdmin();}catch(e){alert(e.message);}}\nasync function syncWd(payout_id){if(!payout_id)return alert(\"Payout ID missing\");try{const r=await adminReq(\"/api/admin/withdraw/sync\",{payout_id});alert(\"Payout status: \"+r.status);await loadAdmin();}catch(e){alert(e.message);}}\nasync function setManualResult(){const mode=$(\"overrideMode\").value,raw=$(\"manualNum\").value.trim(),number=raw===\"\"?null:Number(raw);if(number!==null&&(!Number.isInteger(number)||number<0||number>9))return alert(\"Result 0 se 9 ke beech hona chahiye\");if(!confirm(\"Active \"+mode+\" round ka result override karna hai?\"))return;try{const r=await adminReq(\"/api/admin/round/set-result\",{mode,number});alert(\"Updated \"+r.period_id);loadAdmin();}catch(e){alert(e.message);}}\n// Admin sessions are page-memory only. A fresh page load always requires PIN unlock.\n</script></body></html>";


const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Pin, X-Admin-Session",
};

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function randomHex(bytes = 8) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return Array.from(data, (b) => b.toString(16).padStart(2, "0")).join("");
}
function secureRandomInt(max) {
  if (!Number.isInteger(max) || max < 1 || max > 0x100000000) throw new Error("Invalid random range");
  const range = 0x100000000, limit = Math.floor(range / max) * max, data = new Uint32Array(1);
  do { crypto.getRandomValues(data); } while (data[0] >= limit);
  return data[0] % max;
}
function uid(prefix = "id") { return `${prefix}_${Date.now().toString(36)}_${randomHex(8)}`; }
function genInviteCode() { return "FW" + randomHex(4).toUpperCase(); }

async function sha256(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function bytesToHex(bytes) {
  return Array.from(new Uint8Array(bytes)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex) {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error("Invalid password hash");
  return new Uint8Array(hex.match(/.{2}/g).map(x => parseInt(x, 16)));
}
function pbkdf2Sha256(password, salt, iterations) {
  // PBKDF2-HMAC-SHA256 using HMAC directly, avoiding the Workers PBKDF2 100k cap.
  const key = new TextEncoder().encode(password);
  const block = new Uint8Array(salt.length + 4);
  block.set(salt);
  block[block.length - 1] = 1;
  const hmac = (data) => createHmac("sha256", key).update(data).digest();
  let u = hmac(block);
  const out = new Uint8Array(u);
  for (let i = 1; i < iterations; i++) {
    u = hmac(u);
    for (let j = 0; j < out.length; j++) out[j] ^= u[j];
  }
  return out;
}
async function pbkdf2PasswordHash(password, saltHex = randomHex(16), iterations = 100000) {
  const bits = pbkdf2Sha256(password, hexToBytes(saltHex), iterations);
  return "pbkdf2$" + iterations + "$" + saltHex + "$" + bytesToHex(bits);
}
async function verifyPassword(password, storedHash) {
  const stored = String(storedHash || "");
  let iterations = 0, saltHex = "", expectedHex = "";
  if (stored.startsWith("pbkdf2$")) {
    const parts = stored.split("$");
    if (parts.length !== 4) return false;
    iterations = Number(parts[1]); saltHex = parts[2]; expectedHex = parts[3];
  } else {
    // Backward compatibility for PBKDF2 hashes created by the earlier delimiter-free format.
    const legacyPbkdf2 = stored.match(/^pbkdf2(\d{6})([0-9a-f]{32})([0-9a-f]{64})$/i);
    if (legacyPbkdf2) { iterations = Number(legacyPbkdf2[1]); saltHex = legacyPbkdf2[2]; expectedHex = legacyPbkdf2[3]; }
    else return stored === await sha256(password);
  }
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false;
  if (!/^[0-9a-f]{32}$/i.test(saltHex) || !/^[0-9a-f]{64}$/i.test(expectedHex)) return false;
  const computed = await pbkdf2PasswordHash(password, saltHex, iterations);
  const actualHex = computed.split("$")[3];
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= actualHex.charCodeAt(i) ^ expectedHex.toLowerCase().charCodeAt(i);
  return diff === 0;
}

function roundMoney(n) {
  return Number(Number(n || 0).toFixed(2));
}

function getRupayexBase(env) {
  return String(env.RUPAYEX_BASE_URL || "https://rupayex.net/api").replace(/\/+$/, "");
}

function getRupayexToken(env) {
  return String(env.RUPAYEX_API_TOKEN || "").trim();
}

async function callRupayex(env, path, { method = "GET", params = null, formData = null } = {}) {
  const token = getRupayexToken(env);
  if (!token) {
    throw new Error("RUPAYEX_API_TOKEN secret configure nahi hai");
  }
  const base = getRupayexBase(env);
  const url = new URL(`${base}${path}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        url.searchParams.set(k, String(v));
      }
    }
  }
  const headers = {
    "X-Api-Token": token,
  };
  let body;
  if (formData) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(formData)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        sp.set(k, String(v));
      }
    }
    body = sp.toString();
  }
  const res = await fetch(url.toString(), { method, headers, body });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (_) {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(json?.message || json?.error || `Rupayex HTTP ${res.status}`);
  }
  return json;
}

async function getVerifiedRupayexOrder(env, dep) {
  const orderId = String(dep?.gateway_order_id || "").trim();
  if (!orderId) throw new Error("Deposit gateway order ID missing");

  const response = await callRupayex(env, "/order-status", {
    method: "GET",
    params: { user_token: getRupayexToken(env), order_id: orderId },
  });

  // Some gateways use the top-level "status" as the transaction outcome,
  // not as an API-request success flag. Accept either documented top-level
  // fields or a nested data object, but always require an exact order and
  // amount match before using the payment status.
  const result = response?.data && typeof response.data === "object"
    ? { ...response.data, ...response }
    : response;
  const returnedOrderId = String(
    result?.order_id ?? result?.data?.order_id ?? ""
  ).trim();
  if (!returnedOrderId || returnedOrderId !== orderId) {
    throw new Error("RuPayX order ID missing or mismatch");
  }

  const rawAmount = result?.amount ?? result?.data?.amount;
  const providerAmount = Number(rawAmount);
  const expectedAmount = roundMoney(dep.amount);
  if (rawAmount === undefined || rawAmount === null ||
      !Number.isFinite(providerAmount) ||
      roundMoney(providerAmount) !== expectedAmount) {
    throw new Error("RuPayX payment amount missing or mismatch");
  }

  const paymentStatus = String(
    result?.payment_status ?? result?.data?.payment_status ??
    result?.transaction_status ?? result?.data?.transaction_status ?? ""
  ).trim().toUpperCase();
  if (!paymentStatus) {
    throw new Error("RuPayX payment status missing");
  }

  return {
    payment_status: paymentStatus,
    amount: roundMoney(providerAmount),
    utr: String(result?.utr ?? result?.data?.utr ?? "").trim(),
  };
}

// --- Real 52-Card Deck & Evaluators ---
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = [
  { label: "2", val: 2 }, { label: "3", val: 3 }, { label: "4", val: 4 },
  { label: "5", val: 5 }, { label: "6", val: 6 }, { label: "7", val: 7 },
  { label: "8", val: 8 }, { label: "9", val: 9 }, { label: "10", val: 10 },
  { label: "J", val: 11 }, { label: "Q", val: 12 }, { label: "K", val: 13 },
  { label: "A", val: 14 }
];

function createShuffledDeck() {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) {
      deck.push({ code: `${r.label}${s}`, rank: r.label, val: r.val, suit: s });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function evalTeenPatti(cards) {
  const sorted = [...cards].sort((a, b) => a.val - b.val);
  const vals = sorted.map(c => c.val);
  const isFlush = cards[0].suit === cards[1].suit && cards[1].suit === cards[2].suit;
  const isTrail = vals[0] === vals[1] && vals[1] === vals[2];
  const isA23 = vals[0] === 2 && vals[1] === 3 && vals[2] === 14;
  const isNormalSeq = vals[1] === vals[0] + 1 && vals[2] === vals[1] + 1;
  const isSeq = isNormalSeq || isA23;
  const seqHigh = isA23 ? 3 : vals[2];

  let pairVal = 0;
  let kickerVal = 0;
  if (!isTrail) {
    if (vals[0] === vals[1]) { pairVal = vals[0]; kickerVal = vals[2]; }
    else if (vals[1] === vals[2]) { pairVal = vals[1]; kickerVal = vals[0]; }
    else if (vals[0] === vals[2]) { pairVal = vals[0]; kickerVal = vals[1]; }
  }

  if (isTrail) {
    return { cat: 6, name: "Trail (Trio)", score: 60000 + vals[2] * 100, label: `${vals[2]} Trail` };
  }
  if (isFlush && isSeq) {
    return { cat: 5, name: "Pure Sequence", score: 50000 + seqHigh * 100, label: `Pure Seq (${seqHigh})` };
  }
  if (isSeq) {
    return { cat: 4, name: "Sequence (Run)", score: 40000 + seqHigh * 100, label: `Seq (${seqHigh})` };
  }
  if (isFlush) {
    return { cat: 3, name: "Color (Flush)", score: 30000 + vals[2] * 25 + vals[1] * 5 + vals[0], label: `Color (${cards.map(c => c.code).join(" ")})` };
  }
  if (pairVal > 0) {
    return { cat: 2, name: "Pair", score: 20000 + pairVal * 100 + kickerVal, label: `Pair of ${pairVal}` };
  }
  return { cat: 1, name: "High Card", score: 10000 + vals[2] * 25 + vals[1] * 5 + vals[0], label: `High ${sorted[2].code}` };
}

function evalRummyHand(cards) {
  const pt = (c) => (c.val === 14 ? 1 : c.val >= 10 ? 10 : c.val);
  const used = new Set();
  const byVal = {};
  for (const c of cards) {
    byVal[c.val] = byVal[c.val] || [];
    byVal[c.val].push(c);
  }
  const melds = [];
  for (const k of Object.keys(byVal)) {
    const grp = byVal[k];
    if (grp.length >= 3) {
      const m = grp.slice(0, 3);
      melds.push(m.map(x => x.code));
      m.forEach(x => used.add(x.code));
    }
  }
  const bySuit = {};
  for (const c of cards) {
    if (used.has(c.code)) continue;
    bySuit[c.suit] = bySuit[c.suit] || [];
    bySuit[c.suit].push(c);
  }
  for (const s of Object.keys(bySuit)) {
    const grp = bySuit[s].sort((a, b) => a.val - b.val);
    let run = [grp[0]];
    for (let i = 1; i < grp.length; i++) {
      if (grp[i].val === grp[i - 1].val + 1) {
        run.push(grp[i]);
      } else {
        if (run.length >= 3) {
          melds.push(run.map(x => x.code));
          run.forEach(x => used.add(x.code));
        }
        run = [grp[i]];
      }
    }
    if (run.length >= 3) {
      melds.push(run.map(x => x.code));
      run.forEach(x => used.add(x.code));
    }
  }
  const unmatched = cards.filter(c => !used.has(c.code));
  const deadwood = unmatched.reduce((sum, c) => sum + pt(c), 0);
  return { deadwood, melds, unmatched: unmatched.map(c => c.code) };
}

// --- WinGo Helpers ---
function getColourForNumber(num) {
  if (num === 0) return "VIOLET_RED";
  if (num === 5) return "VIOLET_GREEN";
  if ([1, 3, 7, 9].includes(num)) return "GREEN";
  return "RED";
}

function getSizeForNumber(num) {
  return num >= 5 ? "BIG" : "SMALL";
}

function doesColourBetWin(betValue, winningColour) {
  if (betValue === "GREEN") return winningColour === "GREEN" || winningColour === "VIOLET_GREEN";
  if (betValue === "RED") return winningColour === "RED" || winningColour === "VIOLET_RED";
  if (betValue === "VIOLET") return winningColour === "VIOLET_GREEN" || winningColour === "VIOLET_RED";
  return false;
}

function calculateWingoPayout(betType, betValue, amount, winningNumber, winningColour, winningSize) {
  if (betType === "NUMBER") {
    return Number(betValue) === winningNumber ? roundMoney(amount * 9) : 0;
  }
  if (betType === "SIZE") {
    return betValue === winningSize ? roundMoney(amount * 1.96) : 0;
  }
  if (betType === "COLOUR") {
    if (!doesColourBetWin(betValue, winningColour)) return 0;
    if (betValue === "VIOLET") return roundMoney(amount * 4.5);
    if (winningColour === "VIOLET_GREEN" || winningColour === "VIOLET_RED") return roundMoney(amount * 1.5);
    return roundMoney(amount * 1.96);
  }
  return 0;
}

async function getAuthUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const now = Date.now();
  const user = await env.DB.prepare(
    `SELECT u.id, u.phone, u.name, u.invite_code, u.referred_by, u.wallet_balance, u.commission_balance, u.wager_required, u.last_checkin_date, u.checkin_streak
     FROM sessions s JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND s.expires_at > ?`
  ).bind(token, now).first() || null;
  if (user) {
    await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE token = ? AND (last_seen_at IS NULL OR last_seen_at < ?)")
      .bind(now, token, now - 5 * 60 * 1000).run();
  }
  return user;
}

async function recordLoginFailure(env, scopeKey, now, limit) {
  const windowMs = 15 * 60 * 1000;
  await env.DB.prepare(`
    INSERT INTO login_rate_limits (scope_key, window_start, attempts, locked_until)
    VALUES (?, ?, 1, CASE WHEN 1 >= ? THEN ? ELSE 0 END)
    ON CONFLICT(scope_key) DO UPDATE SET
      attempts = CASE WHEN login_rate_limits.window_start <= ? THEN 1 ELSE login_rate_limits.attempts + 1 END,
      window_start = CASE WHEN login_rate_limits.window_start <= ? THEN excluded.window_start ELSE login_rate_limits.window_start END,
      locked_until = CASE
        WHEN (CASE WHEN login_rate_limits.window_start <= ? THEN 1 ELSE login_rate_limits.attempts + 1 END) >= ?
        THEN ? ELSE 0 END
  `).bind(scopeKey, now, limit, now + windowMs, now - windowMs, now - windowMs, now - windowMs, limit, now + windowMs).run();
}


async function debitWalletAtomic(env, userId, amount) {
  const amt = roundMoney(amount);
  const res = await env.DB.prepare(
    `UPDATE users
     SET wallet_balance = ROUND(wallet_balance - ?, 2),
         wager_required = MAX(0, ROUND(wager_required - ?, 2))
     WHERE id = ? AND wallet_balance >= ?`
  ).bind(amt, amt, userId, amt).run();
  if (!res.meta || res.meta.changes < 1) {
    return null;
  }
  const u = await env.DB.prepare(`SELECT wallet_balance, wager_required FROM users WHERE id = ?`).bind(userId).first();
  return { balance: roundMoney(u?.wallet_balance), wager_required: roundMoney(u?.wager_required) };
}


const VIP_THRESHOLDS_SERVER = [3000,30000,300000,3000000,30000000,300000000,3000000000,30000000000,300000000000,3000000000000];
const VIP_REWARDS_SERVER = [{upgrade:60,monthly:3},{upgrade:180,monthly:9},{upgrade:690,monthly:290},{upgrade:1690,monthly:690},{upgrade:6700,monthly:1670},{upgrade:16900,monthly:6900},{upgrade:69000,monthly:16900},{upgrade:169000,monthly:69000},{upgrade:690000,monthly:169000},{upgrade:1690000,monthly:690000}];
function vipIndiaParts(now) {
  const p = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(now));
  const o = Object.fromEntries(p.map(x=>[x.type,x.value]));
  return {day:`${o.year}-${o.month}-${o.day}`,month:`${o.year}-${o.month}`};
}
async function getVipRawExp(env,userId) {
  const w = await env.DB.prepare(`SELECT COALESCE(SUM(amount),0) AS total FROM wingo_bets WHERE user_id=? AND status IN ('WON','LOST')`).bind(userId).first();
  const o = await env.DB.prepare(`SELECT COALESCE(SUM(ABS(amount)),0) AS total FROM transactions WHERE user_id=? AND type='BET' AND game NOT LIKE 'WINGO_%'`).bind(userId).first();
  return Math.floor((Number(w?.total||0)+Number(o?.total||0))*100)/100;
}
async function getVipSnapshot(env,userId,now=Date.now()) {
  const rawExp=await getVipRawExp(env,userId);
  let st=await env.DB.prepare(`SELECT * FROM vip_state WHERE user_id=?`).bind(userId).first();
  if(!st){
    await env.DB.prepare(`INSERT OR IGNORE INTO vip_state(user_id,current_level,level_since,maintenance_start_exp,exp_deduction,last_upgrade_day,updated_at) VALUES(?,0,?,?,0,'',?)`).bind(userId,now,rawExp,now).run();
    st=await env.DB.prepare(`SELECT * FROM vip_state WHERE user_id=?`).bind(userId).first();
  }
  const {day,month}=vipIndiaParts(now);
  let level=Number(st.current_level||0), deduction=Number(st.exp_deduction||0);
  let levelSince=Number(st.level_since||now), maintenanceStart=Number(st.maintenance_start_exp||0), lastDay=String(st.last_upgrade_day||"");
  if(level>0 && now-levelSince>=30*24*60*60*1000){
    const target=VIP_THRESHOLDS_SERVER[level-1];
    const earned=Math.max(0,rawExp-maintenanceStart);
    if(earned<target){
      deduction+=target;
      level=Math.max(0,level-1);
      const adjusted=Math.max(0,rawExp-deduction);
      while(level>0 && adjusted<VIP_THRESHOLDS_SERVER[level-1]) level--;
      lastDay=day;
    }
    levelSince=now;
    maintenanceStart=rawExp;
  }
  const adjustedExp=Math.max(0,Math.floor((rawExp-deduction)*100)/100);
  if(level<10 && adjustedExp>=VIP_THRESHOLDS_SERVER[level] && lastDay!==day){
    level++;
    levelSince=now;
    maintenanceStart=rawExp;
    lastDay=day;
  }
  await env.DB.prepare(`UPDATE vip_state SET current_level=?,level_since=?,maintenance_start_exp=?,exp_deduction=?,last_upgrade_day=?,updated_at=? WHERE user_id=?`).bind(level,levelSince,maintenanceStart,deduction,lastDay,now,userId).run();
  return {rawExp,exp:Math.max(0,Math.floor((rawExp-deduction)*100)/100),level,levelSince,maintenanceStart,expDeduction:deduction,maintenanceTarget:level?VIP_THRESHOLDS_SERVER[level-1]:0,maintenanceEarned:level?Math.max(0,rawExp-maintenanceStart):0,day,month};
}

async function creditWallet(env, userId, amount, type, game, meta, now) {
  const amt = roundMoney(amount);
  if (amt <= 0) {
    const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(userId).first();
    return roundMoney(u?.wallet_balance);
  }
  await env.DB.prepare(
    `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2) WHERE id = ?`
  ).bind(amt, userId).run();
  const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(userId).first();
  const bal = roundMoney(u?.wallet_balance);
  await env.DB.prepare(
    `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(uid("tx"), userId, type, game, amt, bal, meta, now).run();
  return bal;
}

async function creditBetCommission(env, user, betAmount) {
  if (!user || !user.referred_by) return;
  const pct = Number(env.REFERRAL_BET_COMMISSION_PCT || 1);
  if (pct <= 0) return;
  const comm = roundMoney((betAmount * pct) / 100);
  if (comm < 0.01) return;
  await env.DB.prepare(
    `UPDATE users SET commission_balance = ROUND(commission_balance + ?, 2) WHERE id = ?`
  ).bind(comm, user.referred_by).run();
}

async function finalizeDepositSuccess(env, dep, utrVal, now) {
  const amt = roundMoney(dep.amount);
  const wagerAdd = roundMoney(amt * Number(env.WAGER_MULTIPLIER || 1));
  const u = await env.DB.prepare(`SELECT id, referred_by FROM users WHERE id = ?`).bind(dep.user_id).first();
  if (!u) throw new Error("Deposit user record missing");

  const statements = [
    env.DB.prepare(
      `UPDATE deposits
       SET status = 'SUCCESS', utr = COALESCE(NULLIF(?, ''), utr), reviewed_at = ?, credited = 1
       WHERE id = ? AND credited = 0`
    ).bind(utrVal || "", now, dep.id),
    env.DB.prepare(
      `UPDATE users
       SET wallet_balance = ROUND(wallet_balance + ?, 2),
           wager_required = ROUND(wager_required + ?, 2)
       WHERE id = ? AND changes() = 1`
    ).bind(amt, wagerAdd, dep.user_id),
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
       SELECT ?, id, 'DEPOSIT', 'WALLET', ?, wallet_balance, ?, ?
       FROM users WHERE id = ? AND changes() = 1`
    ).bind(uid("tx"), amt, `Rupayex Order ${dep.gateway_order_id || dep.id}`, now, dep.user_id)
  ];

  const bonusPct = Number(env.REFERRAL_DEPOSIT_BONUS_PCT || 5);
  const refBonus = roundMoney((amt * bonusPct) / 100);
  if (u.referred_by && refBonus > 0) {
    statements.push(
      env.DB.prepare(
        `UPDATE users SET commission_balance = ROUND(commission_balance + ?, 2)
         WHERE id = ? AND changes() = 1`
      ).bind(refBonus, u.referred_by)
    );
  }

  // D1 batch is transactional: deposit claim, wallet credit, ledger entry and referral
  // credit either commit together or roll back together. The credited=0 claim is idempotent.
  const results = await env.DB.batch(statements);
  if (!results?.[0]?.meta || results[0].meta.changes < 1) return;
  if (!results?.[1]?.meta || results[1].meta.changes !== 1) {
    throw new Error("Deposit wallet credit did not complete");
  }
  if (!results?.[2]?.meta || results[2].meta.changes !== 1) {
    throw new Error("Deposit ledger entry did not complete");
  }
}

async function refundFailedPayout(env, wd, now) {
  if (!wd || !wd.id || !wd.user_id) return false;
  const amount = roundMoney(wd.amount);
  if (amount <= 0) return false;
  const meta = `Payout ${String(wd.gateway_payout_id || wd.id)} (${String(wd.status || "FAILED")}) refunded`;
  // Claim, wallet credit and ledger write are one atomic D1 batch. The refunded=0
  // predicate guarantees that retries or duplicate gateway callbacks cannot pay twice.
  const results = await env.DB.batch([
    env.DB.prepare(
      `UPDATE withdrawals SET refunded = 1, reviewed_at = ?
       WHERE id = ? AND refunded = 0 AND UPPER(status) IN ('FAILED','REJECTED')`
    ).bind(now, wd.id),
    env.DB.prepare(
      `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2)
       WHERE id = ? AND changes() = 1`
    ).bind(amount, wd.user_id),
    env.DB.prepare(
      `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
       SELECT ?, id, 'REFUND', 'WALLET', ?, wallet_balance, ?, ?
       FROM users WHERE id = ? AND changes() = 1`
    ).bind(uid("tx"), amount, meta, now, wd.user_id)
  ]);
  if (results?.[0]?.meta?.changes !== 1) return false;
  if (results?.[1]?.meta?.changes !== 1 || results?.[2]?.meta?.changes !== 1) {
    throw new Error("Withdrawal refund wallet/ledger transaction failed");
  }
  return true;
}

async function ensureAndSettleWingo(env, mode = "1M") {
  const cleanMode = mode === "3M" ? "3M" : "1M";
  const roundSec = cleanMode === "3M" ? 180 : 60;
  const roundMs = roundSec * 1000;
  const now = Date.now();
  const currentBucket = Math.floor(now / roundMs) * roundMs;
  const currentPeriodId = String(Math.floor(now / roundMs));
  const currentRoundId = `${cleanMode}_${currentPeriodId}`;
  const currentEndTime = currentBucket + roundMs;

  const expired = await env.DB.prepare(
    `SELECT * FROM wingo_rounds WHERE mode = ? AND status IN ('BETTING','SETTLING') AND end_time <= ?`
  ).bind(cleanMode, now).all();

  for (const r of (expired.results || [])) {
    let winNum;
    if (r.status === "SETTLING") {
      // Resume an interrupted settlement using the result already stored on the round.
      winNum = Number(r.winning_number);
    } else {
      winNum = r.manual_number !== null && r.manual_number !== undefined ? Number(r.manual_number) : secureRandomInt(10);
      const winCol = getColourForNumber(winNum);
      const winSize = getSizeForNumber(winNum);
      const roundClaim = await env.DB.prepare(
        `UPDATE wingo_rounds SET status = 'SETTLING', winning_number = ?, winning_colour = ?, winning_size = ? WHERE id = ? AND status = 'BETTING'`
      ).bind(winNum, winCol, winSize, r.id).run();
      if (!roundClaim.meta || roundClaim.meta.changes !== 1) continue;
    }

    const winCol = getColourForNumber(winNum);
    const winSize = getSizeForNumber(winNum);
    const pendingBetsRes = await env.DB.prepare(
      `SELECT * FROM wingo_bets WHERE round_id = ? AND status = 'PENDING'`
    ).bind(r.id).all();

    for (const bet of (pendingBetsRes.results || [])) {
      const payout = roundMoney(calculateWingoPayout(bet.bet_type, bet.bet_value, Number(bet.amount), winNum, winCol, winSize));
      const status = payout > 0 ? "WON" : "LOST";
      const statements = [
        env.DB.prepare(
          `UPDATE wingo_bets SET payout = ?, status = ? WHERE id = ? AND status = 'PENDING'`
        ).bind(payout, status, bet.id),
        env.DB.prepare(
          `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2)
           WHERE id = ? AND ? > 0 AND changes() = 1`
        ).bind(payout, bet.user_id, payout),
        env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           SELECT ?, id, 'WIN', ?, ?, wallet_balance, ?, ?
           FROM users WHERE id = ? AND changes() = 1`
        ).bind(uid("tx"), `WINGO_${cleanMode}`, payout, `${cleanMode} #${r.period_id} (${bet.bet_value} -> ${winNum}/${winSize})`, now, bet.user_id)
      ];
      const results = await env.DB.batch(statements);
      if (results?.[0]?.meta?.changes === 1 && payout > 0) {
        if (results?.[1]?.meta?.changes !== 1 || results?.[2]?.meta?.changes !== 1) {
          throw new Error("Wingo payout wallet/ledger transaction failed");
        }
      }
    }

    // Mark complete only after every pending bet has been handled. If execution stops
    // earlier, the next state request resumes this SETTLING round without paying twice.
    await env.DB.prepare(
      `UPDATE wingo_rounds SET status = 'SETTLED' WHERE id = ? AND status = 'SETTLING'`
    ).bind(r.id).run();
  }

  let active = await env.DB.prepare(`SELECT * FROM wingo_rounds WHERE id = ?`).bind(currentRoundId).first();
  if (!active) {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO wingo_rounds (id, mode, period_id, end_time, status, created_at)
       VALUES (?, ?, ?, ?, 'BETTING', ?)`
    ).bind(currentRoundId, cleanMode, currentPeriodId, currentEndTime, now).run();
    active = await env.DB.prepare(`SELECT * FROM wingo_rounds WHERE id = ?`).bind(currentRoundId).first();
  }

  const historyRes = await env.DB.prepare(
    `SELECT period_id, winning_number, winning_colour, winning_size FROM wingo_rounds
     WHERE mode = ? AND status = 'SETTLED' ORDER BY period_id DESC LIMIT 20`
  ).bind(cleanMode).all();

  return {
    activeRound: {
      id: active.id,
      mode: cleanMode,
      period_id: active.period_id,
      end_time: Number(active.end_time),
      server_now: now,
      remaining_seconds: Math.max(0, Math.ceil((Number(active.end_time) - now) / 1000)),
      status: active.status,
    },
    history: historyRes.results || [],
  };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "GET" && path === "/api/app") {
      return new Response(PLAYER_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache", "Expires": "0", ...CORS_HEADERS },
      });
    }
    if (request.method === "GET" && (path === "/" || path === "/index.html")) {
      return new Response(PLAYER_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache", ...CORS_HEADERS },
      });
    }
    if (request.method === "GET" && path === "/admin.html") {
      return new Response(ADMIN_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", "Pragma": "no-cache", "Expires": "0", ...CORS_HEADERS },
      });
    }
    if (request.method === "GET" && (path === "/share" || path === "/share/")) {
      return new Response("<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,maximum-scale=1\">\n<meta name=\"theme-color\" content=\"#080d19\"><title>FieWin — Download & Play</title>\n<style>\n:root{color-scheme:dark;--bg:#080d19;--panel:#111b2d;--line:#243550;--cyan:#38d9ff;--gold:#ffcc55;--muted:#9aabc2}\n*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% -15%,#174b70 0,transparent 48%),linear-gradient(160deg,#080d19,#0c1424 55%,#101b2d);color:#f7fbff;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;min-height:100vh}\n.wrap{width:min(100%,480px);margin:auto;padding:20px 17px 34px}.top{display:flex;align-items:center;justify-content:space-between;padding:9px 2px 20px}.brand{font-weight:950;font-size:25px;letter-spacing:.6px;color:#fff}.brand span{color:var(--cyan)}.tag{font-size:10px;letter-spacing:1.5px;color:var(--gold);border:1px solid #8a6b2d;border-radius:30px;padding:7px 10px}\n.hero{text-align:center;padding:26px 18px 22px;border:1px solid #2b4965;border-radius:25px;background:linear-gradient(145deg,rgba(20,51,77,.92),rgba(14,24,42,.96));box-shadow:0 22px 60px #0008;overflow:hidden;position:relative}\n.hero:before{content:\"\";position:absolute;width:230px;height:230px;border-radius:50%;background:#28cfff18;filter:blur(15px);top:-130px;left:calc(50% - 115px)}\n.logo{width:86px;height:86px;border-radius:24px;margin:0 auto 15px;display:grid;place-items:center;background:linear-gradient(145deg,#39dfff,#0878bd);box-shadow:0 10px 32px #05bfff55;font-size:36px;font-weight:1000;color:#071322;position:relative}\nh1{font-size:31px;line-height:1.08;margin:5px 0 10px;font-weight:950}h1 em{font-style:normal;color:var(--cyan)}.sub{color:#b6c6d9;font-size:14px;line-height:1.6;margin:0 auto;max-width:330px}\n.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:19px 0}.stat{background:#09132199;border:1px solid #ffffff13;border-radius:13px;padding:11px 4px}.stat b{display:block;font-size:15px;color:var(--gold)}.stat small{font-size:10px;color:#a9bbd0}\n.download{display:block;width:100%;padding:16px 14px;border:0;border-radius:14px;background:linear-gradient(100deg,#ffe18a,#ffb62e);color:#211500;font-weight:950;font-size:17px;text-decoration:none;box-shadow:0 9px 25px #ffb52c33}.download:active{transform:scale(.985)}.play{display:block;text-align:center;margin:14px auto 0;color:#d5f5ff;text-decoration:none;font-weight:750;font-size:14px;padding:8px}\n.section{margin-top:17px;padding:17px;border:1px solid var(--line);border-radius:18px;background:#111b2dd9}.section h2{font-size:15px;margin:0 0 13px}.steps{display:grid;gap:12px}.step{display:flex;gap:11px;align-items:flex-start;color:#c4d1e1;font-size:12px;line-height:1.5}.num{flex:0 0 25px;height:25px;border-radius:9px;display:grid;place-items:center;background:#153e57;color:var(--cyan);font-weight:900}.ref{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#091321;border:1px dashed #42617c;padding:12px;border-radius:12px;margin-top:10px}.ref small{display:block;color:var(--muted);font-size:10px}.ref strong{font-size:14px;letter-spacing:1px}.copy{border:1px solid #2b6c8c;background:#12334a;color:#dff8ff;border-radius:9px;padding:9px 12px;font-weight:800}.note{font-size:10px;line-height:1.55;color:#8295ad;text-align:center;margin:18px 8px 0}.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#17263a;border:1px solid #45617d;padding:11px 15px;border-radius:12px;font-size:12px;display:none;max-width:90%;text-align:center}\n</style></head>\n<body><main class=\"wrap\">\n<header class=\"top\"><div class=\"brand\">FIE<span>WIN</span></div><div class=\"tag\">OFFICIAL APP</div></header>\n<section class=\"hero\"><div class=\"logo\">FW</div><h1>PLAY BIG.<br><em>WIN SMART.</em></h1><p class=\"sub\">Welcome to FieWin. Get the app experience with a fast, mobile-friendly design.</p>\n<div class=\"stats\"><div class=\"stat\"><b>⚡ FAST</b><small>Quick access</small></div><div class=\"stat\"><b>📱 EASY</b><small>Mobile ready</small></div><div class=\"stat\"><b>🔒 SECURE</b><small>Account access</small></div></div>\n<a class=\"download\" id=\"download\" href=\"#\" aria-disabled=\"true\">⏳ CHECKING LATEST APK…</a><p id=\"apkVersion\" style=\"font-size:11px;color:#b6c6d9;margin:10px 0 0\">Checking latest official release…</p>\n<a class=\"play\" id=\"play\" href=\"/\">Open FieWin in browser →</a>\n</section>\n<section class=\"section\"><h2>📲 How to install</h2><div class=\"steps\"><div class=\"step\"><span class=\"num\">1</span><span>Tap the Download button when the official APK is available.</span></div><div class=\"step\"><span class=\"num\">2</span><span>Open the downloaded file and follow Android's install prompt.</span></div><div class=\"step\"><span class=\"num\">3</span><span>Open FieWin and register or log in. Your referral code will be carried over automatically.</span></div></div></section>\n<section class=\"section\"><h2>🎁 Referral invitation</h2><p class=\"sub\" style=\"text-align:left;font-size:12px\">Your invite code</p><div class=\"ref\"><div><small>INVITE CODE</small><strong id=\"code\">—</strong></div><button class=\"copy\" onclick=\"copyCode()\">COPY</button></div></section>\n<p class=\"note\">18+ only. Please follow applicable local laws and play responsibly. Never share your password or OTP. Download only from the official FieWin source.</p>\n</main><div class=\"toast\" id=\"toast\"></div>\n<script>\nconst params=new URLSearchParams(location.search);\nconst code=(params.get('ic')||params.get('ref')||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,24);\ndocument.getElementById('code').textContent=code||'DIRECT';\nconst target='/?ref='+encodeURIComponent(code);\ndocument.getElementById('play').href=target;\nfunction showToast(t){const el=document.getElementById('toast');el.textContent=t;el.style.display='block';setTimeout(()=>el.style.display='none',2600)}\nfunction copyCode(){if(!code){showToast('No referral code was included in this link.');return}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(code).then(()=>showToast('Referral code copied')).catch(()=>showToast('Code: '+code))}else showToast('Code: '+code)}\nasync function loadLatestApk(){const btn=document.getElementById('download'),info=document.getElementById('apkVersion');try{const res=await fetch('https://api.github.com/repos/fresh-lang/fiewin/releases/latest',{headers:{Accept:'application/vnd.github+json'}});if(!res.ok)throw new Error('Release lookup failed');const release=await res.json();const apk=(release.assets||[]).find(a=>a.name==='FieWin.apk');if(!apk)throw new Error('APK not found in latest release');btn.href=apk.browser_download_url;btn.removeAttribute('aria-disabled');btn.textContent='⬇ DOWNLOAD LATEST FIEWIN APK';info.textContent='Latest: '+(release.name||release.tag_name||'Official release')+' · '+(release.tag_name||'');}catch(err){btn.textContent='APK DOWNLOAD UNAVAILABLE';info.textContent='Latest APK could not be loaded. Please try again later.';showToast('Latest APK link could not be loaded.')}}loadLatestApk();\n</script></body></html>", {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", ...CORS_HEADERS },
      });
    }
    if (!path.startsWith("/api/") && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (path === "/api/version" && request.method === "GET") {
        return new Response(JSON.stringify({ build_id: APP_BUILD_ID }), {
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0", ...CORS_HEADERS },
        });
      }
      if (path === "/api/config" && request.method === "GET") {
        return jsonRes({
          app_name: "FieWin",
          gateway: "RUPAYEX",
          min_deposit: Number(env.MIN_DEPOSIT || 100),
          min_withdraw: Number(env.MIN_WITHDRAW || 200),
          signup_bonus: Number(env.SIGNUP_BONUS || 10),
          referral_deposit_bonus_pct: Number(env.REFERRAL_DEPOSIT_BONUS_PCT || 5),
        });
      }

      if (path === "/api/auth/register" && request.method === "POST") {
        const body = await request.json();
        const phone = String(body.phone || "").trim();
        const password = String(body.password || "");
        const name = String(body.name || "").trim() || "Player";
        const refCode = String(body.invite_code || "").trim().toUpperCase();

        if (!/^[6-9]\d{9}$/.test(phone)) {
          return jsonRes({ error: "Valid 10-digit Indian mobile number dalein" }, 400);
        }
        if (password.length < 8 || password.length > 128) {
          return jsonRes({ error: "Password 8 se 128 characters ke beech hona chahiye" }, 400);
        }
        const existing = await env.DB.prepare(`SELECT id FROM users WHERE phone = ?`).bind(phone).first();
        if (existing) {
          return jsonRes({ error: "Yeh mobile number already registered hai. Login karein." }, 409);
        }

        let referrerId = null;
        if (refCode) {
          const refUser = await env.DB.prepare(`SELECT id FROM users WHERE invite_code = ?`).bind(refCode).first();
          if (refUser) referrerId = refUser.id;
        }

        const userId = uid("usr");
        const passHash = await pbkdf2PasswordHash(password);
        const token = randomHex(32);
        const sessionId = randomHex(16);
        const ipHash = await sha256(request.headers.get("CF-Connecting-IP") || "unknown");
        const userAgent = (request.headers.get("User-Agent") || "Unknown device").slice(0, 200);
        const inviteCode = genInviteCode();
        const signupBonus = roundMoney(env.SIGNUP_BONUS || 10);
        const wagerMult = Number(env.WAGER_MULTIPLIER || 1);
        const initialWager = roundMoney(signupBonus * wagerMult);
        const now = Date.now();

        await env.DB.prepare(
          `INSERT INTO users (id, phone, password_hash, name, invite_code, referred_by, wallet_balance, wager_required, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(userId, phone, passHash, name, inviteCode, referrerId, signupBonus, initialWager, now).run();

        if (signupBonus > 0) {
          await env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
             VALUES (?, ?, 'BONUS', 'PROMO', ?, ?, 'FieWin Welcome Bonus', ?)`
          ).bind(uid("tx"), userId, signupBonus, signupBonus, now).run();
        }

        await env.DB.prepare(
          `INSERT INTO sessions (token, user_id, expires_at, session_id, created_at, last_seen_at, user_agent, ip_hash)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(token, userId, now + 7 * 86400 * 1000, sessionId, now, now, userAgent, ipHash).run();

        return jsonRes({
          token,
          user: { id: userId, phone, name, invite_code: inviteCode, wallet_balance: signupBonus, commission_balance: 0, wager_required: initialWager },
        });
      }

      if (path === "/api/auth/login" && request.method === "POST") {
        const body = await request.json();
        const phone = String(body.phone || "").trim();
        const password = String(body.password || "");
        if (!/^[6-9]\d{9}$/.test(phone) || password.length < 1 || password.length > 128) {
          return jsonRes({ error: "Invalid mobile number ya password" }, 401);
        }
        const now = Date.now();
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const phoneKey = "phone:" + await sha256(phone);
        const ipKey = "ip:" + await sha256(ip);
        const [phoneLimit, ipLimit] = await Promise.all([
          env.DB.prepare("SELECT locked_until FROM login_rate_limits WHERE scope_key = ?").bind(phoneKey).first(),
          env.DB.prepare("SELECT locked_until FROM login_rate_limits WHERE scope_key = ?").bind(ipKey).first()
        ]);
        if (Number(phoneLimit?.locked_until || 0) > now || Number(ipLimit?.locked_until || 0) > now) {
          return jsonRes({ error: "Too many login attempts. 15 minutes baad try karein." }, 429);
        }
        const user = await env.DB.prepare(
          `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, password_hash FROM users WHERE phone = ?`
        ).bind(phone).first();
        if (!user || !(await verifyPassword(password, user.password_hash))) {
          await Promise.all([
            recordLoginFailure(env, phoneKey, now, 5),
            recordLoginFailure(env, ipKey, now, 20)
          ]);
          return jsonRes({ error: "Invalid mobile number ya password" }, 401);
        }
        await Promise.all([
          env.DB.prepare("DELETE FROM login_rate_limits WHERE scope_key = ?").bind(phoneKey).run(),
          env.DB.prepare("DELETE FROM login_rate_limits WHERE scope_key = ?").bind(ipKey).run()
        ]);
        if (!String(user.password_hash || "").startsWith("pbkdf2$")) {
          const upgradedHash = await pbkdf2PasswordHash(password);
          await env.DB.prepare(
            `UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?`
          ).bind(upgradedHash, user.id, user.password_hash).run();
        }
        const token = randomHex(32);
        const sessionId = randomHex(16);
        const ipHash = await sha256(request.headers.get("CF-Connecting-IP") || "unknown");
        const userAgent = (request.headers.get("User-Agent") || "Unknown device").slice(0, 200);
        await env.DB.prepare(
          `INSERT INTO sessions (token, user_id, expires_at, session_id, created_at, last_seen_at, user_agent, ip_hash)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(token, user.id, now + 7 * 86400 * 1000, sessionId, now, now, userAgent, ipHash).run();

        return jsonRes({
          token,
          user: {
            id: user.id,
            phone: user.phone,
            name: user.name,
            invite_code: user.invite_code,
            wallet_balance: roundMoney(user.wallet_balance),
            commission_balance: roundMoney(user.commission_balance),
            wager_required: roundMoney(user.wager_required),
          },
        });
      }

      if (path === "/api/support/messages" && request.method === "GET") {
        const current = await getAuthUser(request, env);
        if (!current) return jsonRes({ error: "Login required to view support replies" }, 401);
        const rows = await env.DB.prepare("SELECT sender,message,created_at FROM support_messages WHERE user_id = ? ORDER BY created_at ASC LIMIT 200").bind(current.id).all();
        return jsonRes({ messages: rows.results || [] });
      }
      if (path === "/api/support/messages" && request.method === "POST") {
        const body = await request.json();
        const message = String(body.message || "").trim().slice(0, 2000);
        if (!message) return jsonRes({ error: "Message required" }, 400);
        const current = await getAuthUser(request, env);
        let targetId = current?.id || "";
        let phone = current?.phone || "";
        if (!current) {
          const suppliedUid = String(body.uid || "").trim();
          if (!suppliedUid) return jsonRes({ error: "Account UID required" }, 400);
          const target = await env.DB.prepare("SELECT id,phone FROM users WHERE id = ?").bind(suppliedUid).first();
          if (!target) return jsonRes({ ok: true, message: "If the account UID exists, support has received the request." });
          targetId = target.id;
          phone = target.phone || "";
        }
        const supportSender = current ? "USER" : "USER_UNVERIFIED";
        await env.DB.prepare("INSERT INTO support_messages (id,user_id,uid_text,phone,sender,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(uid("msg"), targetId, targetId, phone, supportSender, message, Date.now()).run();
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json", "Set-Cookie": "fiewin_admin_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0", ...CORS_HEADERS } });
      }

      // Rupayex Callback / Webhook endpoint
      if (path === "/api/rupayex/callback" && (request.method === "POST" || request.method === "GET")) {
        let payload = {};
        if (request.method === "POST") {
          try {
            payload = await request.json();
          } catch (_) {
            const form = await request.formData();
            payload = Object.fromEntries(form.entries());
          }
        } else {
          payload = Object.fromEntries(url.searchParams.entries());
        }
        const orderId = String(payload.order_id || "").trim();
        if (!orderId) return jsonRes({ error: "order_id required" }, 400);

        const dep = await env.DB.prepare(`SELECT * FROM deposits WHERE gateway_order_id = ?`).bind(orderId).first();
        if (!dep) return jsonRes({ error: "Order not found" }, 404);

        const now = Date.now();
        // Callback data is only a notification. Credit/status changes require a
        // successful authenticated RuPayX status lookup with matching order and amount.
        let verified;
        try {
          verified = await getVerifiedRupayexOrder(env, dep);
        } catch (err) {
          return jsonRes({ error: "Payment verification pending; no wallet credit applied", order_id: orderId }, 503);
        }
        const statusVal = verified.payment_status;
        const utrVal = verified.utr;

        if (statusVal === "SUCCESS" || statusVal === "PAID" || statusVal === "COMPLETED") {
          await finalizeDepositSuccess(env, dep, utrVal, now);
        } else if (statusVal === "FAILED" || statusVal === "REJECTED" || statusVal === "CANCELLED" || statusVal === "EXPIRED") {
          await env.DB.prepare(
            `UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`
          ).bind(statusVal, now, dep.id).run();
        } else {
          await env.DB.prepare(
            `UPDATE deposits SET status = 'PENDING', reviewed_at = ? WHERE id = ? AND credited = 0`
          ).bind(now, dep.id).run();
        }
        return jsonRes({ ok: true, order_id: orderId, status: statusVal });
      }

      const user = await getAuthUser(request, env);
      if (path === "/api/auth/sessions" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const auth = request.headers.get("Authorization") || "";
        const currentToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        const legacy = await env.DB.prepare("SELECT token, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? AND session_id IS NULL")
          .bind(user.id, Date.now()).all();
        for (const row of (legacy.results || [])) {
          const sid = randomHex(16);
          const created = Number(row.expires_at) - 7 * 86400 * 1000;
          await env.DB.prepare("UPDATE sessions SET session_id = ?, created_at = ?, last_seen_at = ?, user_agent = ? WHERE token = ? AND session_id IS NULL")
            .bind(sid, created, Date.now(), "Legacy session — device details unavailable", row.token).run();
        }
        const rows = await env.DB.prepare(
          "SELECT session_id, created_at, last_seen_at, user_agent, expires_at, CASE WHEN token = ? THEN 1 ELSE 0 END AS is_current FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC"
        ).bind(currentToken, user.id, Date.now()).all();
        return jsonRes({ sessions: rows.results || [] });
      }
      if (path === "/api/auth/revoke-session" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json().catch(() => ({}));
        const sessionId = String(body.session_id || "");
        if (!/^[a-f0-9]{32}$/i.test(sessionId)) return jsonRes({ error: "Invalid session" }, 400);
        const auth = request.headers.get("Authorization") || "";
        const currentToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        const target = await env.DB.prepare("SELECT token FROM sessions WHERE user_id = ? AND session_id = ?").bind(user.id, sessionId).first();
        if (!target) return jsonRes({ error: "Session not found" }, 404);
        if (target.token === currentToken) return jsonRes({ error: "Current device ko Log Out button se logout karein." }, 400);
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND session_id = ?").bind(user.id, sessionId).run();
        return jsonRes({ ok: true });
      }
      if (path === "/api/auth/logout" && request.method === "POST") {
        const auth = request.headers.get("Authorization") || "";
        const currentToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        if (!user || !currentToken) return jsonRes({ error: "Unauthorized" }, 401);
        await env.DB.prepare("DELETE FROM sessions WHERE token = ? AND user_id = ?").bind(currentToken, user.id).run();
        return jsonRes({ ok: true });
      }
      if (path === "/api/auth/logout-all" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id).run();
        return jsonRes({ ok: true });
      }
      if (path === "/api/auth/change-password" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json().catch(() => ({}));
        const currentPassword = String(body.current_password || "");
        const newPassword = String(body.new_password || "");
        if (newPassword.length < 8 || newPassword.length > 128) {
          return jsonRes({ error: "New password 8 se 128 characters ke beech hona chahiye" }, 400);
        }
        const account = await env.DB.prepare("SELECT password_hash FROM users WHERE id = ?").bind(user.id).first();
        if (!account || !(await verifyPassword(currentPassword, account.password_hash))) {
          return jsonRes({ error: "Current password galat hai" }, 403);
        }
        const auth = request.headers.get("Authorization") || "";
        const currentToken = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
        if (!currentToken) return jsonRes({ error: "Session expired. Login again." }, 401);
        const nextHash = await pbkdf2PasswordHash(newPassword);
        const nextToken = randomHex(32);
        const sessionId = randomHex(16);
        const now = Date.now();
        const ipHash = await sha256(request.headers.get("CF-Connecting-IP") || "unknown");
        const userAgent = (request.headers.get("User-Agent") || "Unknown device").slice(0, 200);
        await env.DB.batch([
          env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(nextHash, user.id),
          env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id),
          env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at, session_id, created_at, last_seen_at, user_agent, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
            .bind(nextToken, user.id, now + 7 * 86400 * 1000, sessionId, now, now, userAgent, ipHash)
        ]);
        return jsonRes({ ok: true, token: nextToken, message: "Password updated. Other devices have been logged out." });
      }

      if (path === "/api/vip/summary" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const snap = await getVipSnapshot(env,user.id,Date.now());
        const wingoHistory = await env.DB.prepare(
          `SELECT amount, 'WINGO' AS game, created_at FROM wingo_bets WHERE user_id=? AND status IN ('WON','LOST') ORDER BY created_at DESC LIMIT 15`
        ).bind(user.id).all();
        const otherHistory = await env.DB.prepare(
          `SELECT ABS(amount) AS amount, game, created_at FROM transactions WHERE user_id=? AND type='BET' AND game NOT LIKE 'WINGO_%' ORDER BY created_at DESC LIMIT 15`
        ).bind(user.id).all();
        const history = [...(wingoHistory.results||[]),...(otherHistory.results||[])].sort((a,b)=>Number(b.created_at)-Number(a.created_at)).slice(0,20);
        const upgradeRows = await env.DB.prepare(`SELECT vip_level FROM vip_reward_claims WHERE user_id=? AND reward_type='UPGRADE'`).bind(user.id).all();
        const monthly = await env.DB.prepare(`SELECT highest_level,highest_amount FROM vip_monthly_claims WHERE user_id=? AND claim_month=?`).bind(user.id,snap.month).first();
        const rewardHistory = await env.DB.prepare(`SELECT type,amount,meta,created_at FROM transactions WHERE user_id=? AND type IN ('VIP_UPGRADE','VIP_MONTHLY') ORDER BY created_at DESC LIMIT 30`).bind(user.id).all();
        return jsonRes({exp:snap.exp,level:snap.level,history,upgrade_claimed:(upgradeRows.results||[]).map(x=>Number(x.vip_level)),monthly_paid_level:Number(monthly?.highest_level||0),monthly_paid_amount:Number(monthly?.highest_amount||0),month:snap.month,maintenance_target:snap.maintenanceTarget,maintenance_earned:snap.maintenanceEarned,maintenance_due_at:snap.levelSince+30*24*60*60*1000,reward_history:rewardHistory.results||[]});
      }

      if (path === "/api/vip/claim" && request.method === "POST") {
        if (!user) return jsonRes({error:"Unauthorized"},401);
        const body=await request.json();
        const type=String(body.type||"").toUpperCase();
        const level=Number(body.level);
        if(!Number.isInteger(level)||level<1||level>10) return jsonRes({error:"Invalid VIP level"},400);
        const now=Date.now();
        const snap=await getVipSnapshot(env,user.id,now);
        if(level>snap.level) return jsonRes({error:"VIP level abhi unlock nahi hua"},403);
        const reward=VIP_REWARDS_SERVER[level-1];
        if(type==="UPGRADE"){
          const amount=reward.upgrade;
          const batch=await env.DB.batch([
            env.DB.prepare(`INSERT OR IGNORE INTO vip_reward_claims(id,user_id,reward_type,period_key,vip_level,full_amount,paid_amount,created_at) VALUES(?,?,'UPGRADE','LIFETIME',?,?,?,?)`).bind(uid("vip"),user.id,level,amount,amount,now),
            env.DB.prepare(`UPDATE users SET wallet_balance=ROUND(wallet_balance+?,2) WHERE id=? AND changes()=1`).bind(amount,user.id),
            env.DB.prepare(`INSERT INTO transactions(id,user_id,type,game,amount,balance_after,meta,created_at) SELECT ?,id,'VIP_UPGRADE','VIP',?,wallet_balance,?,? FROM users WHERE id=? AND changes()=1`).bind(uid("tx"),amount,`VIP ${level} one-time upgrade reward`,now,user.id)
          ]);
          const paid=Number(batch?.[1]?.meta?.changes||0)>0;
          if(!paid) return jsonRes({error:"Upgrade reward already claimed"},409);
          return jsonRes({ok:true,type,level,credited:amount});
        }
        if(type==="MONTHLY"){
          if(level!==snap.level) return jsonRes({error:"Monthly reward ke liye current highest VIP level select karein"},400);
          const amount=reward.monthly;
          const batch=await env.DB.batch([
            env.DB.prepare(`INSERT OR IGNORE INTO vip_monthly_claims(user_id,claim_month,highest_level,highest_amount,previous_amount,updated_at) VALUES(?,?,0,0,0,?)`).bind(user.id,snap.month,now),
            env.DB.prepare(`UPDATE vip_monthly_claims SET previous_amount=highest_amount,highest_amount=?,highest_level=?,updated_at=? WHERE user_id=? AND claim_month=? AND highest_amount<?`).bind(amount,level,now,user.id,snap.month,amount),
            env.DB.prepare(`UPDATE users SET wallet_balance=ROUND(wallet_balance+(SELECT highest_amount-previous_amount FROM vip_monthly_claims WHERE user_id=? AND claim_month=?),2) WHERE id=? AND changes()=1`).bind(user.id,snap.month,user.id),
            env.DB.prepare(`INSERT INTO transactions(id,user_id,type,game,amount,balance_after,meta,created_at) SELECT ?,id,'VIP_MONTHLY','VIP',(SELECT highest_amount-previous_amount FROM vip_monthly_claims WHERE user_id=? AND claim_month=?),wallet_balance,?,? FROM users WHERE id=? AND changes()=1`).bind(uid("tx"),user.id,snap.month,`VIP ${level} monthly reward ${snap.month}`,now,user.id)
          ]);
          const paid=Number(batch?.[2]?.meta?.changes||0)>0;
          if(!paid) return jsonRes({error:"Is month ka eligible monthly reward pehle hi claim ho chuka hai"},409);
          const delta=Number(batch?.[1]?.meta?.changes||0)>0?amount:0;
          const row=await env.DB.prepare(`SELECT highest_amount,previous_amount FROM vip_monthly_claims WHERE user_id=? AND claim_month=?`).bind(user.id,snap.month).first();
          return jsonRes({ok:true,type,level,credited:roundMoney(Number(row?.highest_amount||0)-Number(row?.previous_amount||0)),total_monthly_reward:amount});
        }
        return jsonRes({error:"Invalid reward type"},400);
      }

      if (path === "/api/promo/status" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const today = new Date().toISOString().slice(0, 10);
        const teamCount = await env.DB.prepare(
          `SELECT COUNT(*) as cnt FROM users WHERE referred_by = ?`
        ).bind(user.id).first();

        return jsonRes({
          invite_code: user.invite_code,
          commission_balance: roundMoney(user.commission_balance),
          team_count: Number(teamCount?.cnt || 0),
          checked_in_today: user.last_checkin_date === today,
          checkin_streak: Number(user.checkin_streak || 0),
        });
      }

      if (path === "/api/promo/checkin" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const today = new Date().toISOString().slice(0, 10);
        if (user.last_checkin_date === today) {
          return jsonRes({ error: "Aaj ka Daily Check-in bonus pehle hi claim ho chuka hai" }, 400);
        }
        const nextStreak = Number(user.checkin_streak || 0) + 1;
        const reward = roundMoney(Math.min(50, 5 + (nextStreak % 7) * 2));
        const wagerAdd = roundMoney(reward * Number(env.WAGER_MULTIPLIER || 1));
        const now = Date.now();

        await env.DB.prepare(
          `UPDATE users
           SET wallet_balance = ROUND(wallet_balance + ?, 2),
               wager_required = ROUND(wager_required + ?, 2),
               last_checkin_date = ?, checkin_streak = ?
           WHERE id = ?`
        ).bind(reward, wagerAdd, today, nextStreak, user.id).run();

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        const newBal = roundMoney(u?.wallet_balance);

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'BONUS', 'PROMO', ?, ?, ?, ?)`
        ).bind(uid("tx"), user.id, reward, newBal, `Daily Check-in Day ${nextStreak}`, now).run();

        return jsonRes({ ok: true, reward, balance: newBal, streak: nextStreak });
      }

      if (path === "/api/promo/claim-commission" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const comm = roundMoney(user.commission_balance);
        if (comm < 10) {
          return jsonRes({ error: "Minimum ₹10 commission hone par wallet mein transfer kar sakte hain" }, 400);
        }
        const wagerAdd = roundMoney(comm * Number(env.WAGER_MULTIPLIER || 1));
        const now = Date.now();

        await env.DB.prepare(
          `UPDATE users
           SET wallet_balance = ROUND(wallet_balance + ?, 2),
               wager_required = ROUND(wager_required + ?, 2),
               commission_balance = 0
           WHERE id = ? AND commission_balance >= 10`
        ).bind(comm, wagerAdd, user.id).run();

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        const newBal = roundMoney(u?.wallet_balance);

        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'COMMISSION', 'PROMO', ?, ?, 'Referral commission claimed', ?)`
        ).bind(uid("tx"), user.id, comm, newBal, now).run();

        return jsonRes({ ok: true, claimed: comm, balance: newBal });
      }

      if (path === "/api/wallet" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const deposits = await env.DB.prepare(
          `SELECT id, amount, utr, gateway, gateway_order_id, status, created_at FROM deposits WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
        ).bind(user.id).all();
        const withdrawals = await env.DB.prepare(
          `SELECT id, amount, method, upi_id, account_number, gateway, gateway_payout_id, status, created_at FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`
        ).bind(user.id).all();
        const tx = await env.DB.prepare(
          `SELECT id, type, game, amount, balance_after, meta, created_at FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30`
        ).bind(user.id).all();

        return jsonRes({
          balance: roundMoney(user.wallet_balance),
          commission_balance: roundMoney(user.commission_balance),
          wager_required: roundMoney(user.wager_required),
          deposits: deposits.results || [],
          withdrawals: withdrawals.results || [],
          transactions: tx.results || [],
        });
      }

      // Create Rupayex Payment Order
      if (path === "/api/wallet/deposit/create-order" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const amount = roundMoney(body.amount || 0);
        const minDep = Number(env.MIN_DEPOSIT || 100);
        if (!Number.isFinite(amount) || amount < minDep || amount > 100000) {
          return jsonRes({ error: `Deposit amount ₹${minDep} se ₹100000 ke beech hona chahiye` }, 400);
        }

        const depId = uid("dep");
        const orderId = "FW" + Date.now() + 100 + secureRandomInt(900);
        const origin = url.origin;
        const redirectUrl = `${origin}/api/rupayex/callback?order_id=${encodeURIComponent(orderId)}`;

        const apiRes = await callRupayex(env, "/create-order", {
          method: "POST",
          formData: {
            user_token: getRupayexToken(env),
            amount: String(amount),
            order_id: orderId,
            redirect_url: redirectUrl,
            customer_mobile: user.phone,
            remark1: `FieWin deposit ${user.phone}`,
          },
        });

        if (apiRes?.status !== true) {
          throw new Error(apiRes?.message || "RuPayX did not confirm payment-order creation");
        }
        const payUrl = apiRes?.payment_url || apiRes?.url || apiRes?.data?.payment_url || apiRes?.data?.url || apiRes?.data?.pay_url || apiRes?.pay_url || "";
        if (!payUrl || !/^https:\/\//i.test(String(payUrl))) {
          throw new Error("RuPayX order created but a valid payment URL was not returned. Contact support with the order reference before retrying.");
        }
        const now = Date.now();

        await env.DB.prepare(
          `INSERT INTO deposits (id, user_id, amount, utr, gateway, gateway_order_id, status, credited, created_at)
           VALUES (?, ?, ?, '', 'RUPAYEX', ?, 'PENDING', 0, ?)`
        ).bind(depId, user.id, amount, orderId, now).run();

        return jsonRes({
          ok: true,
          id: depId,
          order_id: orderId,
          payment_url: payUrl,
          raw: apiRes,
        });
      }

      // Verify & Sync Rupayex Order Status
      if (path === "/api/wallet/deposit/verify" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const orderId = String(body.order_id || "").trim();
        if (!orderId) return jsonRes({ error: "order_id required" }, 400);

        const dep = await env.DB.prepare(
          `SELECT * FROM deposits WHERE gateway_order_id = ? AND user_id = ?`
        ).bind(orderId, user.id).first();
        if (!dep) return jsonRes({ error: "Deposit order nahi mila" }, 404);

        const verified = await getVerifiedRupayexOrder(env, dep);
        const payStatus = verified.payment_status;
        const utrVal = verified.utr;
        const now = Date.now();

        if (payStatus === "SUCCESS" || payStatus === "PAID") {
          await finalizeDepositSuccess(env, dep, utrVal, now);
        } else if (payStatus === "FAILED" || payStatus === "REJECTED") {
          await env.DB.prepare(
            `UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`
          ).bind(payStatus, now, dep.id).run();
        }

        const updatedUser = await env.DB.prepare(`SELECT wallet_balance, wager_required FROM users WHERE id = ?`).bind(user.id).first();
        return jsonRes({
          ok: true,
          order_id: orderId,
          payment_status: payStatus,
          utr: utrVal,
          balance: roundMoney(updatedUser?.wallet_balance),
          wager_required: roundMoney(updatedUser?.wager_required),
        });
      }

      // Create Rupayex Payout (UPI or Bank) + Instant Atomic Wallet Lock
      if (path === "/api/wallet/withdraw" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const body = await request.json();
        const amount = roundMoney(body.amount || 0);
        const method = String(body.method || "upi").toLowerCase() === "bank" ? "bank" : "upi";
        const accountHolder = String(body.account_holder || user.name || "Player").trim();
        const upiId = String(body.upi_id || "").trim();
        const accountNumber = String(body.account_number || "").trim();
        const ifscCode = String(body.ifsc_code || "").trim().toUpperCase();
        const bankName = String(body.bank_name || "").trim();

        const minWith = Number(env.MIN_WITHDRAW || 200);
        if (!Number.isFinite(amount) || amount < minWith) {
          return jsonRes({ error: `Minimum withdraw ₹${minWith} hai` }, 400);
        }
        if (method === "upi") {
          if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiId)) {
            return jsonRes({ error: "Valid UPI ID dalein (e.g. name@ybl)" }, 400);
          }
        } else {
          if (!/^\d{8,22}$/.test(accountNumber) || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode) || !bankName) {
            return jsonRes({ error: "Bank method ke liye Account Number, IFSC, aur Bank Name sahi dalein" }, 400);
          }
        }
        if (roundMoney(user.wager_required) > 0) {
          return jsonRes({ error: `Withdraw se pehle ₹${roundMoney(user.wager_required)} ka gameplay turnover poora karein` }, 400);
        }
        const pendingWd = await env.DB.prepare(
          `SELECT id FROM withdrawals WHERE user_id = ? AND status IN ('PENDING', 'APPROVED', 'PROCESSING')`
        ).bind(user.id).first();
        if (pendingWd) {
          return jsonRes({ error: "Aapki ek withdrawal request already process mein hai" }, 400);
        }

        const wdId = uid("wd");
        const payoutId = "PO" + Date.now() + 100 + secureRandomInt(900);
        const now = Date.now();

        // Debit, reserve the payout intent and write the ledger atomically.
        // A failed insert or ledger write rolls back the wallet debit as well.
        const reserve = await env.DB.batch([
          env.DB.prepare(
            `UPDATE users SET wallet_balance = ROUND(wallet_balance - ?, 2)
             WHERE id = ? AND wallet_balance >= ? AND wager_required <= 0`
          ).bind(amount, user.id, amount),
          env.DB.prepare(
            `INSERT INTO withdrawals (id, user_id, amount, method, account_holder, upi_id, account_number, ifsc_code, bank_name, gateway, gateway_payout_id, status, refunded, created_at)
             SELECT ?, id, ?, ?, ?, ?, ?, ?, ?, 'RUPAYEX', ?, 'PROCESSING', 0, ?
             FROM users WHERE id = ? AND changes() = 1`
          ).bind(
            wdId, amount, method, accountHolder,
            method === "upi" ? upiId : null,
            method === "bank" ? accountNumber : null,
            method === "bank" ? ifscCode : null,
            method === "bank" ? bankName : null,
            payoutId, now, user.id
          ),
          env.DB.prepare(
            `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
             SELECT ?, id, 'WITHDRAW', 'WALLET', ?, wallet_balance, ?, ?
             FROM users WHERE id = ? AND changes() = 1`
          ).bind(wdId, -amount, `Payout ${payoutId} (${method})`, now, user.id)
        ]);
        if (reserve?.[0]?.meta?.changes !== 1) {
          return jsonRes({ error: "Insufficient balance or turnover requirement not met" }, 400);
        }
        if (reserve?.[1]?.meta?.changes !== 1 || reserve?.[2]?.meta?.changes !== 1) {
          throw new Error("Withdrawal reservation/ledger batch failed");
        }
        const debitedUser = await env.DB.prepare(
          `SELECT wallet_balance FROM users WHERE id = ?`
        ).bind(user.id).first();
        const debited = { balance: roundMoney(debitedUser?.wallet_balance) };

        // Persisted PROCESSING state is reconciled by payout_id if the gateway times out.

        let gwRes;
        try {
          gwRes = await callRupayex(env, "/create-payout", {
            method: "POST",
            formData: {
              user_token: getRupayexToken(env),
              amount: String(amount),
              method,
              account_holder: accountHolder,
              account_number: method === "bank" ? accountNumber : "",
              ifsc_code: method === "bank" ? ifscCode : "",
              bank_name: method === "bank" ? bankName : "",
              upi_id: method === "upi" ? upiId : "",
              payout_id: payoutId,
            },
          });
        } catch (gwErr) {
          // Keep funds reserved while provider status is uncertain; automatic refund here
          // could pay the user back even if the provider actually accepted the payout.
          return jsonRes({
            ok: true,
            id: wdId,
            payout_id: payoutId,
            status: "PROCESSING",
            message: "Payout status confirm ho raha hai. Dobara withdrawal submit na karein; status check karein.",
          }, 202);
        }

        const returnedPayoutId = String(gwRes?.data?.payout_id || gwRes?.payout_id || payoutId);
        const gwStatus = String(gwRes?.data?.status || gwRes?.status || "PENDING").toUpperCase();

        await env.DB.prepare(
          `UPDATE withdrawals SET gateway_payout_id = ?, status = ?, reviewed_at = ?
           WHERE id = ? AND status = 'PROCESSING'`
        ).bind(returnedPayoutId, gwStatus, now, wdId).run();

        if (gwStatus === "REJECTED" || gwStatus === "FAILED") {
          const wdRow = await env.DB.prepare(`SELECT * FROM withdrawals WHERE id = ?`).bind(wdId).first();
          await refundFailedPayout(env, wdRow, now);
        }

        return jsonRes({
          ok: true,
          id: wdId,
          payout_id: returnedPayoutId,
          status: gwStatus,
          balance: debited.balance,
        });
      }

      // Check Payout Status
      if (path === "/api/wallet/withdraw/status" && request.method === "GET") {
        if (!user) return jsonRes({ error: "Unauthorized" }, 401);
        const payoutId = String(url.searchParams.get("payout_id") || "").trim();
        if (!payoutId) return jsonRes({ error: "payout_id required" }, 400);

        const wd = await env.DB.prepare(
          `SELECT * FROM withdrawals WHERE gateway_payout_id = ? AND user_id = ?`
        ).bind(payoutId, user.id).first();
        if (!wd) return jsonRes({ error: "Payout record nahi mila" }, 404);

        const stRes = await callRupayex(env, "/payout-status", {
          method: "GET",
          params: { user_token: getRupayexToken(env), payout_id: payoutId },
        });
        const newStatus = String(stRes?.data?.status || stRes?.status || wd.status).toUpperCase();
        const now = Date.now();

        // Never overwrite a completed success with a stale status response.
        await env.DB.prepare(
          `UPDATE withdrawals SET status = ?, reviewed_at = ?
           WHERE id = ? AND UPPER(status) NOT IN ('SUCCESS','PAID')`
        ).bind(newStatus, now, wd.id).run();

        if (newStatus === "REJECTED" || newStatus === "FAILED") {
          await refundFailedPayout(env, { ...wd, status: newStatus }, now);
        }

        const u = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        return jsonRes({
          ok: true,
          payout_id: payoutId,
          status: newStatus,
          balance: roundMoney(u?.wallet_balance),
        });
      }

      if (path === "/api/wingo/state" && request.method === "GET") {
        const mode = url.searchParams.get("mode") === "3M" ? "3M" : "1M";
        const state = await ensureAndSettleWingo(env, mode);
        let myBets = [];
        if (user) {
          const res = await env.DB.prepare(
            `SELECT * FROM wingo_bets WHERE user_id = ? AND mode = ? ORDER BY created_at DESC LIMIT 20`
          ).bind(user.id, mode).all();
          myBets = res.results || [];
        }
        return jsonRes({ ...state, myBets });
      }

      if (path === "/api/wingo/bet" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Login karke bet lagayein" }, 401);
        const body = await request.json();
        const mode = body.mode === "3M" ? "3M" : "1M";
        const state = await ensureAndSettleWingo(env, mode);
        const selections = Array.isArray(body.bets) && body.bets.length
          ? body.bets
          : [{ bet_type: body.bet_type, bet_value: body.bet_value }];
        if (selections.length > 15) return jsonRes({ error: "Maximum 15 selections per round" }, 400);
        const seenSelections = new Set();
        const bets = [];
        for (const item of selections) {
          const betType = String(item.bet_type || "").toUpperCase();
          const betValue = String(item.bet_value || "").toUpperCase();
          const selectionKey = betType + ":" + betValue;
          if (seenSelections.has(selectionKey)) return jsonRes({ error: "Selection already added" }, 400);
          seenSelections.add(selectionKey);
          const valid = (betType === "COLOUR" && ["GREEN", "RED", "VIOLET"].includes(betValue)) ||
            (betType === "SIZE" && ["BIG", "SMALL"].includes(betValue)) ||
            (betType === "NUMBER" && ["0","1","2","3","4","5","6","7","8","9"].includes(betValue));
          if (!valid) return jsonRes({ error: "Invalid bet selection" }, 400);
          const amount = roundMoney(item.amount || body.amount || 0);
          if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
            return jsonRes({ error: "Each selection must be between ₹10 and ₹100000" }, 400);
          }
          bets.push({ betType, betValue, amount });
        }
        const totalAmount = roundMoney(bets.reduce((sum, bet) => sum + bet.amount, 0));
        if (totalAmount > 100000) return jsonRes({ error: "Total bet cannot exceed ₹100000" }, 400);
        if (!state.activeRound || state.activeRound.remaining_seconds <= 5) {
          return jsonRes({ error: "Last 5s betting locked! Agle round mein lagayein." }, 400);
        }
        const now = Date.now();
        const batch = [
          env.DB.prepare(`UPDATE users
            SET wallet_balance = ROUND(wallet_balance - ?, 2),
                wager_required = MAX(0, ROUND(wager_required - ?, 2))
            WHERE id = ? AND wallet_balance >= ?`).bind(totalAmount, totalAmount, user.id, totalAmount)
        ];
        const betIds = bets.map(() => uid("bet"));
        bets.forEach((bet, index) => {
          batch.push(env.DB.prepare(`INSERT INTO wingo_bets
            (id, round_id, mode, period_id, user_id, bet_type, bet_value, amount, status, created_at)
            SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ? WHERE changes() = 1`)
            .bind(betIds[index], state.activeRound.id, mode, state.activeRound.period_id, user.id, bet.betType, bet.betValue, bet.amount, now));
        });
        batch.push(env.DB.prepare(`INSERT INTO transactions
          (id, user_id, type, game, amount, balance_after, meta, created_at)
          SELECT ?, id, 'BET', ?, ?, wallet_balance, ?, ? FROM users
          WHERE id = ? AND changes() = 1`)
          .bind(uid("tx"), `WINGO_${mode}`, -totalAmount,
            `${mode} #${state.activeRound.period_id}: ${bets.map(b => b.betValue).join(" + ")}`, now, user.id));
        const results = await env.DB.batch(batch);
        if (!results?.[0]?.meta || results[0].meta.changes < 1) {
          return jsonRes({ error: "Wallet balance kam hai. Total bet ₹" + totalAmount + " chahiye." }, 400);
        }
        if (results.slice(1).some(result => !result?.meta || result.meta.changes < 1)) {
          throw new Error("Multi-bet could not be recorded completely");
        }
        await creditBetCommission(env, user, totalAmount);
        const updatedUser = await env.DB.prepare(`SELECT wallet_balance FROM users WHERE id = ?`).bind(user.id).first();
        return jsonRes({ ok: true, bet_ids: betIds, bets, total_amount: totalAmount, balance: roundMoney(updatedUser?.wallet_balance) });
      }

      if (path === "/api/game/play" && request.method === "POST") {
        if (!user) return jsonRes({ error: "Login karke game khelein" }, 401);
        const body = await request.json();
        const game = String(body.game || "").toUpperCase();
        const amount = roundMoney(body.amount || 0);
        const choice = String(body.choice || "").toUpperCase();

        if (!Number.isFinite(amount) || amount < 10 || amount > 100000) {
          return jsonRes({ error: "Stake ₹10 se ₹100000 ke beech hona chahiye" }, 400);
        }

        // Validate the complete game request BEFORE touching the wallet.
        const supportedGames = ["SLOTS", "POWER_OF_KRAKEN_I", "DRAGON_TIGER", "ANDAR_BAHAR", "TEEN_PATTI", "RUMMY"];
        if (!supportedGames.includes(game)) {
          return jsonRes({ error: "Unsupported game" }, 400);
        }
        if (game === "DRAGON_TIGER" && !["DRAGON", "TIGER", "TIE"].includes(choice)) {
          return jsonRes({ error: "Choose DRAGON, TIGER, or TIE" }, 400);
        }
        if (game === "ANDAR_BAHAR" && !["ANDAR", "BAHAR"].includes(choice)) {
          return jsonRes({ error: "Choose ANDAR or BAHAR" }, 400);
        }

        const debited = await debitWalletAtomic(env, user.id, amount);
        if (!debited) {
          return jsonRes({ error: "Insufficient balance" }, 400);
        }

        const now = Date.now();
        await env.DB.prepare(
          `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
           VALUES (?, ?, 'BET', ?, ?, ?, ?, ?)`
        ).bind(uid("tx"), user.id, game, -amount, debited.balance, `${game} stake (${choice || "PLAY"})`, now).run();

        await creditBetCommission(env, user, amount);

        let winAmount = 0;
        let outcome = {};

        if (game === "SLOTS") {
          const syms = ["7", "BAR", "DIAMOND", "CHERRY", "BELL", "LEMON"];
          const reels = [0, 1, 2].map(() => syms[secureRandomInt(syms.length)]);
          if (reels[0] === reels[1] && reels[1] === reels[2]) {
            winAmount = reels[0] === "7" ? roundMoney(amount * 10) : roundMoney(amount * 4);
          } else if (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) {
            winAmount = roundMoney(amount * 1.4);
          }
          outcome = { reels };
        } else if (game === "POWER_OF_KRAKEN_I") {
          const strip = ["KRAKEN","TRIDENT","TRIDENT","SHIP","SHIP","SHIP","PEARL","PEARL","PEARL","PEARL","ANCHOR","ANCHOR","ANCHOR","ANCHOR","ANCHOR","SHELL","SHELL","SHELL","SHELL","SHELL","SHELL","A","A","A","A","A","A","K","K","K","K","K","K","Q","Q","Q","Q","Q","Q","J","J","J","J","J","J","SCATTER"];
          const grid = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => strip[secureRandomInt(strip.length)]));
          const paytable = {
            KRAKEN:{3:180,4:720,5:3600}, TRIDENT:{3:108,4:432,5:2160}, SHIP:{3:72,4:288,5:1440},
            PEARL:{3:58,4:180,5:720}, ANCHOR:{3:36,4:108,5:432}, SHELL:{3:29,4:72,5:288},
            A:{3:22,4:58,5:180}, K:{3:22,4:58,5:180}, Q:{3:22,4:58,5:180}, J:{3:22,4:58,5:180}
          };
          const winningLines = [];
          let linePayout = 0;
          const waysBet = amount / 1024;
          for (const target of Object.keys(paytable)) {
            let reelsMatched = 0;
            let ways = 1;
            const cells = [];
            for (let col = 0; col < 5; col++) {
              const rows = [];
              for (let row = 0; row < 4; row++) {
                const symbol = grid[row][col];
                if (symbol === target || (target !== "KRAKEN" && symbol === "KRAKEN")) rows.push(row);
              }
              if (!rows.length) break;
              reelsMatched++;
              ways *= rows.length;
              cells.push(...rows.map(row => row * 5 + col));
            }
            if (reelsMatched >= 3) {
              const payout = roundMoney(waysBet * paytable[target][reelsMatched] * ways);
              linePayout += payout;
              winningLines.push({ symbol: target, count: reelsMatched, ways, payout, cells });
            }
          }
          const scatterCells = [];
          grid.forEach((row, rowIndex) => row.forEach((symbol, colIndex) => {
            if (symbol === "SCATTER") scatterCells.push(rowIndex * 5 + colIndex);
          }));
          const scatterCount = scatterCells.length;
          const scatterMultiplier = scatterCount >= 5 ? 75 : scatterCount === 4 ? 15 : scatterCount === 3 ? 3 : 0;
          const scatterWin = roundMoney(amount * scatterMultiplier);
          winAmount = roundMoney(Math.min(amount * 5000, linePayout + scatterWin));
          outcome = { grid, winningLines, scatterCells, scatterCount, scatterMultiplier, linePayout: roundMoney(linePayout), scatterWin, waysMode: 1024 };
        } else if (game === "DRAGON_TIGER") {
          if (!["DRAGON", "TIGER", "TIE"].includes(choice)) {
            return jsonRes({ error: "Choose DRAGON, TIGER, or TIE" }, 400);
          }
          const deck = createShuffledDeck();
          const dragon = deck.pop();
          const tiger = deck.pop();
          const winner = dragon.val > tiger.val ? "DRAGON" : tiger.val > dragon.val ? "TIGER" : "TIE";
          if (choice === winner) {
            winAmount = winner === "TIE" ? roundMoney(amount * 8) : roundMoney(amount * 1.95);
          }
          outcome = { dragon: dragon.code, tiger: tiger.code, winner, choice };
        } else if (game === "ANDAR_BAHAR") {
          if (!["ANDAR", "BAHAR"].includes(choice)) {
            return jsonRes({ error: "Choose ANDAR or BAHAR" }, 400);
          }
          const deck = createShuffledDeck();
          const joker = deck.pop();
          const drawn = [];
          let winningSide = "ANDAR";
          while (deck.length > 0 && drawn.length < 30) {
            const side = drawn.length % 2 === 0 ? "ANDAR" : "BAHAR";
            const card = deck.pop();
            drawn.push(`${side[0]}:${card.code}`);
            if (card.val === joker.val) {
              winningSide = side;
              break;
            }
          }
          if (choice === winningSide) {
            winAmount = roundMoney(amount * 1.9);
          }
          outcome = { joker: joker.code, winningSide, cardsDrawn: drawn.length, sequence: drawn.slice(-8), choice };
        } else if (game === "TEEN_PATTI") {
          const deck = createShuffledDeck();
          const pCards = [deck.pop(), deck.pop(), deck.pop()];
          const dCards = [deck.pop(), deck.pop(), deck.pop()];
          const pEval = evalTeenPatti(pCards);
          const dEval = evalTeenPatti(dCards);
          const won = pEval.score >= dEval.score;
          if (won) winAmount = roundMoney(amount * 1.92);
          outcome = {
            playerCards: pCards.map(c => c.code),
            playerHand: `${pEval.name} (${pEval.label})`,
            dealerCards: dCards.map(c => c.code),
            dealerHand: `${dEval.name} (${dEval.label})`,
            won,
          };
        } else if (game === "RUMMY") {
          const deck = createShuffledDeck();
          const pCards = [];
          const dCards = [];
          for (let i = 0; i < 7; i++) {
            pCards.push(deck.pop());
            dCards.push(deck.pop());
          }
          const pRes = evalRummyHand(pCards);
          const dRes = evalRummyHand(dCards);
          const won = pRes.deadwood <= dRes.deadwood;
          if (won) winAmount = roundMoney(amount * 1.95);
          outcome = {
            playerCards: pCards.map(c => c.code),
            playerDeadwood: pRes.deadwood,
            playerMelds: pRes.melds,
            dealerCards: dCards.map(c => c.code),
            dealerDeadwood: dRes.deadwood,
            won,
          };
        } else {
          return jsonRes({ error: "Unsupported game" }, 400);
        }

        const finalBal = winAmount > 0
          ? await creditWallet(env, user.id, winAmount, "WIN", game, `${game} win`, now)
          : debited.balance;

        await env.DB.prepare(
          `INSERT INTO game_rounds (id, user_id, game, stake, payout, status, details_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(uid("rnd"), user.id, game, amount, winAmount, winAmount > 0 ? "WON" : "LOST", JSON.stringify(outcome), now).run();

        return jsonRes({
          ok: true,
          win_amount: winAmount,
          balance: finalBal,
          wager_required: debited.wager_required,
          outcome,
        });
      }

      // Admin PIN login: per-IP throttling and short-lived server-side sessions.
      if (path === "/api/admin/login" && request.method === "POST") {
        const now = Date.now();
        const ip = request.headers.get("CF-Connecting-IP") || "unknown";
        const ipHash = await sha256(ip);
        const limit = await env.DB.prepare("SELECT window_start, attempts, locked_until FROM admin_login_limits WHERE ip_hash = ?").bind(ipHash).first();
        if (limit && Number(limit.locked_until) > now) return jsonRes({ error: "Too many attempts. 15 minutes baad try karein." }, 429);
        const inWindow = !!limit && now - Number(limit.window_start) < 15 * 60 * 1000;
        await env.DB.prepare(`
          INSERT INTO admin_login_limits (ip_hash, window_start, attempts, locked_until) VALUES (?, ?, 1, 0)
          ON CONFLICT(ip_hash) DO UPDATE SET
            window_start = CASE WHEN ? THEN admin_login_limits.window_start ELSE excluded.window_start END,
            attempts = CASE WHEN ? THEN admin_login_limits.attempts + 1 ELSE 1 END,
            locked_until = CASE WHEN ? AND admin_login_limits.attempts + 1 >= 5 THEN ? ELSE 0 END
        `).bind(ipHash, now, inWindow, inWindow, inWindow, now + 15 * 60 * 1000).run();
        const body = await request.json().catch(() => ({}));
        const pin = String(body.pin || "");
        if (!env.ADMIN_PIN || !pin || pin !== String(env.ADMIN_PIN)) {
          const updated = await env.DB.prepare("SELECT attempts, locked_until FROM admin_login_limits WHERE ip_hash = ?").bind(ipHash).first();
          const locked = Number(updated?.locked_until) > now;
          return jsonRes({ error: locked ? "Too many attempts. 15 minutes baad try karein." : "Invalid Admin PIN" }, locked ? 429 : 403);
        }
        await env.DB.prepare("DELETE FROM admin_login_limits WHERE ip_hash = ?").bind(ipHash).run();
        const token = randomHex(32);
        const expiresAt = now + 30 * 24 * 60 * 60 * 1000;
        await env.DB.prepare("INSERT INTO admin_sessions (token, expires_at, created_at) VALUES (?, ?, ?)").bind(token, expiresAt, now).run();
        const saved = await env.DB.prepare("SELECT token FROM admin_sessions WHERE token = ? AND expires_at > ?").bind(token, now).first();
        if (!saved || saved.token !== token) return jsonRes({ error: "Admin session could not be saved. Please retry." }, 500);
        return new Response(JSON.stringify({ ok: true, token, expires_at: expiresAt, session_saved: true }), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Set-Cookie": `fiewin_admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000`, ...CORS_HEADERS } });
      }

      // All remaining admin endpoints require a server-side expiring session.
      if (path.startsWith("/api/admin/")) {
        const authHeader = request.headers.get("Authorization") || "";
        const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
        const cookieToken = (request.headers.get("Cookie") || "").split(";").map(part => part.trim()).find(part => part.startsWith("fiewin_admin_session="))?.slice("fiewin_admin_session=".length) || "";
        const sessionToken = request.headers.get("X-Admin-Session") || bearerToken || cookieToken;
        if (!sessionToken || sessionToken.length !== 64) return jsonRes({ error: "Admin session header missing or invalid. Please unlock again. [diagnostic: path=" + path + "; x_admin_session=" + (!!request.headers.get("X-Admin-Session")) + "; bearer=" + (!!bearerToken) + "; cookie=" + (!!cookieToken) + "; token_length=" + sessionToken.length + "]" }, 401);
        const adminSession = await env.DB.prepare("SELECT token FROM admin_sessions WHERE token = ? AND expires_at > ?").bind(sessionToken, Date.now()).first();
        if (!adminSession) return jsonRes({ error: "Admin session not found in database or expired. Please unlock again." }, 401);
        await env.DB.prepare("UPDATE admin_sessions SET expires_at = ? WHERE token = ?").bind(Date.now() + 30 * 24 * 60 * 60 * 1000, sessionToken).run();
        if (path === "/api/admin/logout" && request.method === "POST") {
          await env.DB.prepare("DELETE FROM admin_sessions WHERE token = ?").bind(sessionToken).run();
          return jsonRes({ ok: true });
        }

        if (path === "/api/admin/support/threads" && request.method === "GET") {
          const rows = await env.DB.prepare("SELECT m.user_id,m.uid_text,m.phone,m.message AS last_message,m.created_at AS last_at FROM support_messages m JOIN (SELECT user_id,MAX(created_at) AS max_at FROM support_messages GROUP BY user_id) x ON x.user_id=m.user_id AND x.max_at=m.created_at ORDER BY m.created_at DESC LIMIT 100").all();
          return jsonRes({ threads: rows.results || [] });
        }
        if (path === "/api/admin/support/messages" && request.method === "GET") {
          const userId = String(url.searchParams.get("user_id") || "").trim();
          if (!userId) return jsonRes({ error: "user_id required" }, 400);
          const rows = await env.DB.prepare("SELECT sender,message,created_at,uid_text,phone FROM support_messages WHERE user_id = ? ORDER BY created_at ASC LIMIT 200").bind(userId).all();
          const target = await env.DB.prepare("SELECT id,phone FROM users WHERE id = ?").bind(userId).first();
          return jsonRes({ messages: rows.results || [], uid_text: rows.results?.[0]?.uid_text || userId, phone: target?.phone || rows.results?.[0]?.phone || "" });
        }
        if (path === "/api/admin/support/reply" && request.method === "POST") {
          const body = await request.json();
          const userId = String(body.user_id || "").trim();
          const message = String(body.message || "").trim().slice(0, 2000);
          if (!userId || !message) return jsonRes({ error: "User and reply message required" }, 400);
          const target = await env.DB.prepare("SELECT id,phone FROM users WHERE id = ?").bind(userId).first();
          if (!target) return jsonRes({ error: "User not found" }, 404);
          await env.DB.prepare("INSERT INTO support_messages (id,user_id,uid_text,phone,sender,message,created_at) VALUES (?,?,?,?,?,?,?)").bind(uid("msg"), userId, userId, target.phone, "ADMIN", message, Date.now()).run();
          return jsonRes({ ok: true });
        }
        if (path === "/api/admin/user/reset-password" && request.method === "POST") {
          const body = await request.json();
          const userId = String(body.user_id || "").trim();
          const note = String(body.verification_note || "").trim();
          if (!userId || body.identity_verified !== true || note.length < 5) return jsonRes({ error: "Identity verification confirmation and note required" }, 400);
          const target = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(userId).first();
          if (!target) return jsonRes({ error: "User not found" }, 404);
          const temporaryPassword = "FW" + randomHex(8) + "!a";
          const passwordHash = await pbkdf2PasswordHash(temporaryPassword);
          await env.DB.batch([
            env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(passwordHash, userId),
            env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
            env.DB.prepare("INSERT INTO support_messages (id,user_id,uid_text,phone,sender,message,created_at) SELECT ?,id,id,phone,'ADMIN',?,? FROM users WHERE id = ?").bind(uid("msg"), "Admin reset the password after identity verification. Contact support securely for your temporary password.", Date.now(), userId)
          ]);
          return jsonRes({ ok: true, temporary_password: temporaryPassword, sessions_revoked: true });
        }

        if (path === "/api/admin/users" && request.method === "GET") {
          const q = String(url.searchParams.get("q") || "").trim().slice(0, 80);
          const like = "%" + q + "%";
          const users = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users
             WHERE (? = '' OR phone LIKE ? OR name LIKE ? OR invite_code LIKE ?)
             ORDER BY created_at DESC LIMIT 100`
          ).bind(q, like, like, like).all();
          return jsonRes({ users: users.results || [] });
        }

        if (path === "/api/admin/user/ledger" && request.method === "GET") {
          const userId = String(url.searchParams.get("user_id") || "").trim();
          if (!userId) return jsonRes({ error: "user_id required" }, 400);
          const target = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users WHERE id = ?`
          ).bind(userId).first();
          if (!target) return jsonRes({ error: "User not found" }, 404);
          const rows = await env.DB.prepare(
            `SELECT id, type, game, amount, balance_after, meta, created_at
             FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 100`
          ).bind(userId).all();
          return jsonRes({ user: target, transactions: rows.results || [] });
        }

        if (path === "/api/admin/user/adjust" && request.method === "POST") {
          const body = await request.json();
          const userId = String(body.user_id || "").trim();
          const direction = body.direction === "DEDUCT" ? "DEDUCT" : "ADD";
          const amount = roundMoney(body.amount);
          const reason = String(body.reason || "").trim().slice(0, 160);
          if (!userId || !Number.isFinite(amount) || amount <= 0 || amount > 1000000 || !reason) {
            return jsonRes({ error: "User, valid amount (₹0.01–₹1000000), and reason required" }, 400);
          }
          const delta = direction === "ADD" ? amount : -amount;
          const before = await env.DB.prepare(
            `SELECT wallet_balance FROM users WHERE id = ?`
          ).bind(userId).first();
          if (!before) return jsonRes({ error: "User not found" }, 404);
          if (direction === "DEDUCT" && roundMoney(before.wallet_balance) < amount) {
            return jsonRes({ error: "Deduct amount current wallet balance se zyada nahi ho sakta" }, 400);
          }
          const expected = roundMoney(Number(before.wallet_balance || 0) + delta);
          const now = Date.now();
          const txId = uid("admin_tx");
          const batch = await env.DB.batch([
            env.DB.prepare(
              `UPDATE users SET wallet_balance = ROUND(wallet_balance + ?, 2)
               WHERE id = ? AND wallet_balance + ? >= 0 AND ABS(wallet_balance - ?) < 0.001`
            ).bind(delta, userId, delta, roundMoney(before.wallet_balance)),
            env.DB.prepare(
              `INSERT INTO transactions (id, user_id, type, game, amount, balance_after, meta, created_at)
               SELECT ?, id, 'ADMIN_ADJUSTMENT', 'WALLET', ?, wallet_balance, ?, ?
               FROM users WHERE id = ? AND ABS(wallet_balance - ?) < 0.001`
            ).bind(txId, delta, `Admin ${direction.toLowerCase()}: ${reason}`, now, userId, expected),
          ]);
          if (!batch?.[0]?.meta?.changes) {
            return jsonRes({ error: "Wallet update nahi hua. Balance refresh karke dobara check karein." }, 409);
          }
          const updated = await env.DB.prepare(
            `SELECT wallet_balance FROM users WHERE id = ?`
          ).bind(userId).first();
          return jsonRes({ ok: true, balance: roundMoney(updated?.wallet_balance), transaction_id: txId });
        }

        if (path === "/api/admin/dashboard" && request.method === "GET") {
          const s1 = await ensureAndSettleWingo(env, "1M");
          const s3 = await ensureAndSettleWingo(env, "3M");
          const pendingDep = await env.DB.prepare(
            `SELECT d.*, u.phone, u.name FROM deposits d JOIN users u ON d.user_id = u.id
             WHERE d.status = 'PENDING' ORDER BY d.created_at DESC`
          ).all();
          const pendingWd = await env.DB.prepare(
            `SELECT w.*, u.phone, u.name FROM withdrawals w JOIN users u ON w.user_id = u.id
             WHERE w.status IN ('PENDING', 'APPROVED', 'PROCESSING') ORDER BY w.created_at DESC`
          ).all();
          const usersRes = await env.DB.prepare(
            `SELECT id, phone, name, invite_code, wallet_balance, commission_balance, wager_required, created_at
             FROM users ORDER BY created_at DESC LIMIT 50`
          ).all();
          const totalUsers = await env.DB.prepare(`SELECT COUNT(*) AS total FROM users`).first();

          let gatewayBalance = null;
          if (getRupayexToken(env)) {
            try {
              const balRes = await callRupayex(env, "/wallet-balance", {
                method: "GET",
                params: { user_token: getRupayexToken(env) },
              });
              gatewayBalance = balRes?.balance ?? balRes?.data?.balance ?? null;
            } catch (_) {}
          }

          return jsonRes({
            round1M: s1.activeRound,
            round3M: s3.activeRound,
            gatewayBalance,
            pendingDeposits: pendingDep.results || [],
            pendingWithdrawals: pendingWd.results || [],
            users: usersRes.results || [],
            totalUsers: Number(totalUsers?.total || 0),
          });
        }

        if (path === "/api/admin/deposit/sync" && request.method === "POST") {
          const body = await request.json();
          const orderId = String(body.order_id || "").trim();
          if (!orderId) return jsonRes({ error: "order_id required" }, 400);
          const dep = await env.DB.prepare(`SELECT * FROM deposits WHERE gateway_order_id = ?`).bind(orderId).first();
          if (!dep) return jsonRes({ error: "Order not found" }, 404);

          const verified = await getVerifiedRupayexOrder(env, dep);
          const st = verified.payment_status;
          const utrVal = verified.utr;
          const now = Date.now();
          if (st === "SUCCESS" || st === "PAID") {
            await finalizeDepositSuccess(env, dep, utrVal, now);
          } else if (st === "FAILED" || st === "FAILURE" || st === "REJECTED" || st === "CANCELLED" || st === "EXPIRED") {
            await env.DB.prepare(`UPDATE deposits SET status = ?, reviewed_at = ? WHERE id = ? AND credited = 0`).bind(st, now, dep.id).run();
          } else {
            await env.DB.prepare(`UPDATE deposits SET status = 'PENDING', reviewed_at = ? WHERE id = ? AND credited = 0`).bind(now, dep.id).run();
          }
          return jsonRes({ ok: true, status: st, utr: utrVal, amount: verified.amount });
        }

        if (path === "/api/admin/withdraw/sync" && request.method === "POST") {
          const body = await request.json();
          const payoutId = String(body.payout_id || "").trim();
          if (!payoutId) return jsonRes({ error: "payout_id required" }, 400);
          const wd = await env.DB.prepare(`SELECT * FROM withdrawals WHERE gateway_payout_id = ?`).bind(payoutId).first();
          if (!wd) return jsonRes({ error: "Payout not found" }, 404);

          const stRes = await callRupayex(env, "/payout-status", {
            method: "GET",
            params: { user_token: getRupayexToken(env), payout_id: payoutId },
          });
          const st = String(stRes?.data?.status || stRes?.status || wd.status).toUpperCase();
          const now = Date.now();
          await env.DB.prepare(`UPDATE withdrawals SET status = ?, reviewed_at = ? WHERE id = ?`).bind(st, now, wd.id).run();
          if (st === "REJECTED" || st === "FAILED") {
            await refundFailedPayout(env, { ...wd, status: st }, now);
          }
          return jsonRes({ ok: true, status: st });
        }

        if (path === "/api/admin/round/set-result" && request.method === "POST") {
          const body = await request.json();
          const mode = body.mode === "3M" ? "3M" : "1M";
          const state = await ensureAndSettleWingo(env, mode);
          const num = body.number === null || body.number === "" ? null : Number(body.number);
          if (num !== null && (!Number.isInteger(num) || num < 0 || num > 9)) {
            return jsonRes({ error: "Number 0 se 9 ke beech hona chahiye" }, 400);
          }
          await env.DB.prepare(
            `UPDATE wingo_rounds SET manual_number = ? WHERE id = ?`
          ).bind(num, state.activeRound.id).run();
          return jsonRes({ ok: true, mode, period_id: state.activeRound.period_id, manual_number: num });
        }
      }

      return jsonRes({ error: "Not found" }, 404);
    } catch (err) {
      return jsonRes({ error: err.message || "Server error" }, 500);
    }
  },
};
