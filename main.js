/**
 * のぶなが柴の野望 〜モデル化と資源最適化の合戦〜 (main.js)
 * template: nobunaga-hex / char: 拒否柴大名
 */
const sound = new LegoSoundEngine();
let currentScreen = 'title';
const clearedStages = { 1: false, 2: false, 3: false, 4: false };
const army = { a: 2, b: 1, c: 2 };
const s2ChecksOk = { 1: false, 2: false };
const s3ChecksOk = { 1: false, 2: false };
let simTotal = 0, simWins = 0, simHistory = [];

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id)?.classList.add('active');
    currentScreen = id.replace('screen-', '');
}

function toggleAudio() {
    const btn = document.getElementById('btn-audio');
    if (sound && btn) sound.toggleMute(btn, currentScreen === 'title' ? 'title' : 'main');
}

function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    const tEl = document.getElementById('nobu-turn');
    if (tEl) tEl.textContent = `TURN ${num}/4`;
    if (num === 1) drawHexMap('nobu-cv', getArmyStats().pow, 230);
    if (num === 2) drawSimChart();
}

function updateProgress() {
    for (let i = 1; i <= 4; i++) {
        document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
        const b = document.getElementById(`badge-s${i}`);
        if (b && clearedStages[i] && i < 4) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); }
    }
    const cnt = Object.values(clearedStages).filter(Boolean).length;
    const cs = document.getElementById('clear-stages'); if (cs) cs.textContent = `${cnt}/4`;
}

function showClear() {
    sound.playFanfare();
    showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const cq = document.getElementById('clear-quiz'); if (cq) cq.textContent = `${qCnt}/6`;
    const rk = document.getElementById('clear-rank'); if (rk) rk.textContent = qCnt === 6 ? '天下人' : qCnt >= 4 ? '大大名' : '武将';
    updateProgress();
    LegoUI.mountPasscodeBox('passcode-slot', '兵糧と金の制約をモデル化し乱数試行で最適解を見抜くワン', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [
            { icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 },
            { icon: '👑', label: '軍略パーフェクト', earned: qCnt === 6 },
        ]
    });
}

/* ============================================================
 * 軍略書モーダル（3タブ全SVG）
 * ============================================================ */
const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora',
    title: '📘 軍略書：モデル化と最適化',
    soundEngine: sound,
    tabs: [
        {
            label: '1. 線形計画',
            html: `<p style="font-size:0.84rem;margin-top:0;">複数の制約条件（兵糧・金など）を同時に満たす範囲（実行可能領域）の<strong>端・頂点</strong>に最大値・最小値が現れます。</p>
<svg viewBox="0 0 360 120" width="100%" style="display:block;max-width:360px;background:#1C160F;border-radius:6px;border:1px solid #D9B36C;">
  <line x1="45" y1="100" x2="320" y2="100" stroke="#A8A29E" stroke-width="2"/><line x1="45" y1="14" x2="45" y2="100" stroke="#A8A29E" stroke-width="2"/>
  <polygon points="45,100 45,30 160,55 240,100" fill="rgba(34,197,94,0.35)" stroke="#22C55E" stroke-width="2"/>
  <circle cx="160" cy="55" r="5" fill="#FACC15"/><text x="170" y="50" fill="#FDE68A" font-size="11" font-weight="bold">最適頂点</text>
  <text x="180" y="114" fill="#E7E5E4" font-size="10" text-anchor="middle">制約1（兵糧）＆制約2（金）の共通範囲</text>
</svg>`
        },
        {
            label: '2. 乱数と収束',
            html: `<p style="font-size:0.84rem;margin-top:0;"><code>0 &lt;= r &lt; 1</code> を <code>int(r × K) + start</code> に変換すると、<strong>start 以上 start+K 未満</strong> の整数が均等に出ます。</p>
<svg viewBox="0 0 360 95" width="100%" style="display:block;max-width:360px;background:#1C160F;border-radius:6px;border:1px solid #38BDF8;">
  <line x1="35" y1="50" x2="325" y2="50" stroke="#64748B" stroke-width="2"/>
  <line x1="35" y1="42" x2="325" y2="42" stroke="#FACC15" stroke-width="1.5" stroke-dasharray="4 3"/>
  <polyline points="35,80 75,20 115,62 165,36 225,46 325,42" fill="none" stroke="#22D3EE" stroke-width="2.5"/>
  <text x="315" y="34" fill="#FACC15" font-size="10" text-anchor="end">理論確率</text>
  <text x="180" y="88" fill="#E7E5E4" font-size="10" text-anchor="middle">試行回数が増えるほど振れ幅が減って収束！</text>
</svg>`
        },
        {
            label: '3. モンテカルロ法',
            html: `<p style="font-size:0.84rem;margin-top:0;">ランダムな点を大量に打ち、領域内に入った割合から面積や円周率を推定します。</p>
<svg viewBox="0 0 260 110" width="100%" style="display:block;max-width:260px;background:#1C160F;border-radius:6px;border:1px solid #22C55E;">
  <rect x="20" y="10" width="90" height="90" fill="none" stroke="#D9B36C" stroke-width="2"/>
  <path d="M 20 100 L 20 10 A 90 90 0 0 1 110 100 Z" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="2"/>
  <circle cx="42" cy="78" r="3" fill="#22C55E"/><circle cx="70" cy="60" r="3" fill="#22C55E"/><circle cx="96" cy="24" r="3" fill="#EF4444"/>
  <text x="128" y="48" fill="#FDE68A" font-size="11" font-weight="bold">π ≈ 4 × (内÷全)</text>
  <text x="128" y="70" fill="#E7E5E4" font-size="10">緑=円内 / 赤=円外</text>
</svg>`
        }
    ]
});

/* ============================================================
 * ヘックス合戦マップ描画 ＆ S1 編成
 * ============================================================ */
function getArmyStats() {
    const food = army.a * 2 + army.b * 3 + army.c * 1;
    const gold = army.a * 1 + army.b * 4 + army.c * 3;
    const pow = army.a * 4 + army.b * 9 + army.c * 6;
    return { food, gold, pow };
}

let clashTimer = null;

function drawHexMap(canvasId, bluePow, h, clash = null) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#1C2E1A'; ctx.fillRect(0, 0, cv.width, h);
    const cols = 8, rows = h > 250 ? 4 : 3, cw = 58, ch = 54;
    for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
            const ox = 20 + x * cw;
            const oy = 16 + y * ch + (x % 2 === 1 ? 16 : 0);
            const terr = (x + y * 2) % 4;
            ctx.fillStyle = terr === 0 ? '#65A30D' : terr === 1 ? '#166534' : terr === 2 ? '#CA8A04' : '#64748B';
            ctx.fillRect(ox, oy, cw - 6, ch - 6);
            ctx.strokeStyle = '#FEF3C7'; ctx.lineWidth = 1.4; ctx.strokeRect(ox, oy, cw - 6, ch - 6);
            ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.font = 'bold 10px sans-serif';
            ctx.fillText(terr === 0 ? '平地' : terr === 1 ? '森' : terr === 2 ? '街道' : '山', ox + 5, oy + 14);
        }
    }
    const bx = clash ? clash.blueX : 36;
    const rx = clash ? clash.redX : 384;
    const bNum = clash ? clash.blueNum : bluePow;
    const rNum = clash ? clash.redNum : 31;
    const cy = Math.round(h * 0.42);
    if (window.LegoPixelWorld) {
        window.LegoPixelWorld.drawSprite(ctx, 'shiba', bx + 2, cy - 30, 1.8, 0, { mood: 'doya' });
        window.LegoPixelWorld.drawSprite(ctx, 'penguin', rx + 2, cy - 30, 1.8, 0, { mood: 'kyomu' });
    }
    ctx.fillStyle = '#2563EB'; ctx.fillRect(bx, cy, 40, 26);
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 2; ctx.strokeRect(bx, cy, 40, 26);
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 13px Consolas'; ctx.textAlign = 'center'; ctx.fillText(String(bNum), bx + 20, cy + 18);
    ctx.fillStyle = '#DC2626'; ctx.fillRect(rx, cy, 40, 26);
    ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = 2; ctx.strokeRect(rx, cy, 40, 26);
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 13px Consolas'; ctx.fillText(String(rNum), rx + 20, cy + 18);
    ctx.textAlign = 'left';

    if (clash && clash.spark) {
        const sx = (bx + 40 + rx) / 2;
        const sy = cy + 13;
        ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 3;
        for (let a = 0; a < 8; a++) {
            const ang = (Math.PI * 2 * a) / 8 + (clash.step || 0) * 0.35;
            ctx.beginPath();
            ctx.moveTo(sx + Math.cos(ang) * 6, sy + Math.sin(ang) * 6);
            ctx.lineTo(sx + Math.cos(ang) * 24, sy + Math.sin(ang) * 24);
            ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(sx, sy, 9, 0, Math.PI * 2); ctx.fill();
    }
    if (clash && clash.result) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(cv.width / 2 - 86, cy + 36, 172, 34);
        ctx.strokeStyle = clash.result === 'WIN' ? '#4ADE80' : '#F87171'; ctx.lineWidth = 2.5;
        ctx.strokeRect(cv.width / 2 - 86, cy + 36, 172, 34);
        ctx.fillStyle = clash.result === 'WIN' ? '#86EFAC' : '#FCA5A5';
        ctx.font = 'bold 16px Consolas'; ctx.textAlign = 'center';
        ctx.fillText(clash.result === 'WIN' ? '★ 柴軍 WIN!! ★' : 'LOSE... 再編成ワン', cv.width / 2, cy + 58);
        ctx.textAlign = 'left';
    }
}

function updateArmyUI() {
    const { food, gold, pow } = getArmyStats();
    document.getElementById('cnt-a') && (document.getElementById('cnt-a').textContent = String(army.a));
    document.getElementById('cnt-b') && (document.getElementById('cnt-b').textContent = String(army.b));
    document.getElementById('cnt-c') && (document.getElementById('cnt-c').textContent = String(army.c));
    document.getElementById('s1-food') && (document.getElementById('s1-food').textContent = String(food));
    document.getElementById('s1-gold') && (document.getElementById('s1-gold').textContent = String(gold));
    document.getElementById('s1-pow') && (document.getElementById('s1-pow').textContent = String(pow));
    const bf = document.getElementById('bar-food');
    if (bf) { bf.style.width = `${Math.min(100, (food / 12) * 100)}%`; bf.classList.toggle('over', food > 12); }
    const bg = document.getElementById('bar-gold');
    if (bg) { bg.style.width = `${Math.min(100, (gold / 14) * 100)}%`; bg.classList.toggle('over', gold > 14); }
    drawHexMap('nobu-cv', pow, 230);
}

function chgUnit(k, d) {
    army[k] = Math.max(0, Math.min(6, army[k] + d));
    sound.playClick();
    updateArmyUI();
}

function deployArmy() {
    if (clashTimer) { clearInterval(clashTimer); clashTimer = null; }
    const { food, gold, pow } = getArmyStats();
    const msg = document.getElementById('s1-msg');
    if (food > 12 || gold > 14) {
        sound.playAlert();
        if (msg) msg.textContent = `❌ 資源オーバーだワン！（兵糧${food}/12, 金${gold}/14）少し減らすワン！`;
        return;
    }
    const isWin = pow >= 32;
    if (isWin) {
        sound.playSuccess();
        clearedStages[1] = true;
        updateProgress();
        if (msg) msg.textContent = pow === 34
            ? '👑 理論最大値 34 で圧勝！！（足軽4・騎馬0・鉄砲3）完全最適解ワン！'
            : `✅ 勝利だワン！戦力 ${pow}（理論最大は足軽4・鉄砲3の 34 もあるワン！）`;
    } else {
        sound.playAlert();
        if (msg) msg.textContent = `惜しいワン！戦力 ${pow} だと32に届かないワン。ヒント：足軽4・騎馬0・鉄砲3！`;
    }
    let step = 0;
    const total = 12;
    const endBlue = isWin ? Math.max(1, pow - 31) : 0;
    const endRed = isWin ? 0 : Math.max(1, 31 - pow);
    clashTimer = setInterval(() => {
        step++;
        const moveP = Math.min(1, step / 5);
        const fightP = step > 5 ? (step - 5) / (total - 5) : 0;
        drawHexMap('nobu-cv', pow, 230, {
            blueX: Math.round(36 + moveP * 144),
            redX: Math.round(384 - moveP * 144),
            blueNum: Math.round(pow - (pow - endBlue) * fightP),
            redNum: Math.round(31 - (31 - endRed) * fightP),
            spark: step >= 5 && step < total,
            step,
            result: step >= total ? (isWin ? 'WIN' : 'LOSE') : null,
        });
        if (step === 5 && sound.playLightOn) sound.playLightOn();
        if (step >= total) { clearInterval(clashTimer); clashTimer = null; }
    }, 55);
}

/* ============================================================
 * S2: 乱数シミュレーション
 * ============================================================ */
function runSim(n) {
    sound.playClick();
    for (let i = 0; i < n; i++) {
        simTotal++;
        if (Math.random() < 0.6) simWins++;
        if (simTotal <= 200 || simTotal % 10 === 0) simHistory.push(simWins / simTotal);
    }
    document.getElementById('sim-total') && (document.getElementById('sim-total').textContent = String(simTotal));
    document.getElementById('sim-wins') && (document.getElementById('sim-wins').textContent = String(simWins));
    document.getElementById('sim-rate') && (document.getElementById('sim-rate').textContent = `${((simWins / simTotal) * 100).toFixed(1)}%`);
    drawSimChart();
}

function resetSim() {
    simTotal = 0; simWins = 0; simHistory = [];
    document.getElementById('sim-total') && (document.getElementById('sim-total').textContent = '0');
    document.getElementById('sim-wins') && (document.getElementById('sim-wins').textContent = '0');
    document.getElementById('sim-rate') && (document.getElementById('sim-rate').textContent = '-');
    drawSimChart();
}

function drawSimChart() {
    const cv = document.getElementById('sim-cv');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#14100B'; ctx.fillRect(0, 0, cv.width, cv.height);
    // 軸
    ctx.strokeStyle = '#78716C'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, 16); ctx.lineTo(46, 174); ctx.lineTo(540, 174); ctx.stroke();
    // 理論60%線
    const y60 = 174 - 0.6 * 150;
    ctx.strokeStyle = '#FACC15'; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(46, y60); ctx.lineTo(540, y60); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#FDE68A'; ctx.font = 'bold 11px Consolas'; ctx.fillText('60%', 12, y60 + 4);
    ctx.fillStyle = '#D6D3C4'; ctx.fillText('100%', 8, 24); ctx.fillText('0%', 20, 176);
    if (simHistory.length < 1) {
        ctx.fillStyle = '#A8A29E'; ctx.font = '13px sans-serif'; ctx.fillText('「100回試行」ボタンを押すと勝率の収束グラフが描かれます', 100, 100);
        return;
    }
    ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    simHistory.forEach((v, i) => {
        const x = 46 + (i / Math.max(1, simHistory.length - 1)) * 490;
        const y = 174 - v * 150;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
}

function renderS2Checks() {
    const wrap = document.getElementById('s2-checks');
    if (!wrap) return;
    wrap.innerHTML = `
        <div class="chk-card ${s2ChecksOk[1] ? 'ok' : ''}">
            <strong>確認1：</strong><code>int(r * 50) + 60</code>（0 ≦ r &lt; 1）で出る整数の範囲は？
            <div class="opts-row">
                <button type="button" class="opt-btn" onclick="chkS2(1, true, this)">60以上 110未満（60〜109）</button>
                <button type="button" class="opt-btn" onclick="chkS2(1, false, this)">50以上 110以下（50〜110）</button>
            </div>
        </div>
        <div class="chk-card ${s2ChecksOk[2] ? 'ok' : ''}">
            <strong>確認2：</strong>試行回数を増やすと実測勝率はどうなる？
            <div class="opts-row">
                <button type="button" class="opt-btn" onclick="chkS2(2, true, this)">理論確率 60% に近づく</button>
                <button type="button" class="opt-btn" onclick="chkS2(2, false, this)">ランダムに離れていく</button>
            </div>
        </div>`;
}
function chkS2(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s2ChecksOk[id] = true; if (s2ChecksOk[1] && s2ChecksOk[2]) { clearedStages[2] = true; updateProgress(); } }
    else sound.playAlert();
}

/* ============================================================
 * S3: モデル誤差
 * ============================================================ */
function renderS3Checks() {
    const wrap = document.getElementById('s3-checks');
    if (!wrap) return;
    wrap.innerHTML = `
        <div class="chk-card ${s3ChecksOk[1] ? 'ok' : ''}">
            <strong>判定1：</strong>「複雑な事象を単純化するため、モデルと現実には誤差が生じる」は正しい？
            <div class="opts-row">
                <button type="button" class="opt-btn" onclick="chkS3(1, true, this)">正しい</button>
                <button type="button" class="opt-btn" onclick="chkS3(1, false, this)">誤り</button>
            </div>
        </div>
        <div class="chk-card ${s3ChecksOk[2] ? 'ok' : ''}">
            <strong>判定2：</strong>「関係ない細部まで全て再現しないとシミュレーションできない」は正しい？
            <div class="opts-row">
                <button type="button" class="opt-btn" onclick="chkS3(2, false, this)">正しい</button>
                <button type="button" class="opt-btn" onclick="chkS3(2, true, this)">誤り（重要要素だけでよい）</button>
            </div>
        </div>`;
}
function chkS3(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s3ChecksOk[id] = true; if (s3ChecksOk[1] && s3ChecksOk[2]) { clearedStages[3] = true; updateProgress(); } }
    else sound.playAlert();
}

/* ============================================================
 * S4: 共通テスト実戦演習（全6問・全問中立SVG・選択肢長バイアス0）
 * ============================================================ */
const quizDataRaw = [
    {
        title: 'Q1. 線形計画・資源最適化（兵糧12・金14）',
        text: '足軽(2,1,戦力4)・騎馬(3,4,戦力9)・鉄砲(1,3,戦力6) で、<code>兵糧≦12</code> かつ <code>金≦14</code> の最大戦力編成はどれか。',
        guideHint: '4つの選択肢すべてが「兵糧≦12・金≦14」を満たすか検算し、戦力の数字が一番大きい編成を選ぼう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表1：兵種パラメータ ＆ 資源上限（兵糧≦12・金≦14）</div>
        <table class="mock-tbl">
            <thead><tr><th>兵種</th><th>兵糧消費</th><th>金消費</th><th>戦力</th></tr></thead>
            <tbody>
                <tr><td>足軽</td><td>2</td><td>1</td><td>4</td></tr>
                <tr><td>騎馬</td><td>3</td><td>4</td><td>9</td></tr>
                <tr><td>鉄砲</td><td>1</td><td>3</td><td>6</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['足軽3・騎馬1・鉄砲2（33）', '足軽4・騎馬0・鉄砲3（34）', '足軽5・騎馬0・鉄砲2（32）', '足軽2・騎馬2・鉄砲1（32）'],
        ans: 1,
        exp: '足軽4＋騎馬0＋鉄砲3 は兵糧 8+0+3=11≦12、金 4+0+9=13≦14 で戦力 16+0+18=34 が最大です。',
        elimReasons: {
            '足軽3・騎馬1・鉄砲2（33）': '戦力33は条件を満たしますが、まだ戦力を上げられる余地があります。',
            '足軽5・騎馬0・鉄砲2（32）': '兵糧12・金11で条件内ですが、より高戦力な編成が存在します。',
            '足軽2・騎馬2・鉄砲1（32）': '兵糧11・金13ですが、騎馬は金消費が重く最大戦力になりません。'
        }
    },
    {
        title: 'Q2. 乱数変換の整数範囲（2025プレ共テ型）',
        text: '<code>0 ≦ r &lt; 1</code> の乱数 <code>r</code> に対し、<code>int(r × 10) + 1</code> で得られる整数の範囲はどれか。',
        guideHint: '0≦r＜1 なので int(r×10) の最大は「9」！そこに +1 すると最小・最大はいくつになるかな？',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表2：<code>int(r × 10) + 1</code> の最小値・最大値チェック</div>
        <table class="mock-tbl">
            <thead><tr><th>r の状態</th><th>r × 10</th><th>int(r × 10)</th><th>+ 1 した後</th></tr></thead>
            <tbody>
                <tr><td>最小（r = 0）</td><td>0.0</td><td>0</td><td class="q-blank" data-reveal="1">［ ？ ］</td></tr>
                <tr><td>最大直前（r = 0.999）</td><td>9.99</td><td>9</td><td class="q-blank" data-reveal="10">［ ？ ］</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['0以上10以下の整数になる', '1以上11以下の整数になる', '1以上10以下の整数になる', '1以上9以下の整数になる'],
        ans: 2,
        exp: 'int(r × 10) は 0〜9 の整数。それに +1 するので 1以上10以下（1〜10）の整数になります。',
        elimReasons: {
            '0以上10以下の整数になる': '最後に +1 するため、最小値が 0 にはなりません。',
            '1以上11以下の整数になる': 'r が 1 未満なので int(r×10) は最大 9 までで 10 は出ません。',
            '1以上9以下の整数になる': 'int(r×10) の最大値は 9 なので、+1 した結果の上限を見落としています。'
        }
    },
    {
        title: 'Q3. 徒歩行軍モデル計算（2026進研模試型）',
        text: '図のルートは18マスで構成され、1マス進むのに30秒かかる。信号待ちを除いた移動時間はいくらか。',
        guideHint: '総マス数 18 × 1マスの時間 30秒 を掛け算しよう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表3：行軍ルート移動時間のモデル式</div>
        <table class="mock-tbl">
            <thead><tr><th>総マス数</th><th>1マスあたり時間</th><th>移動時間（合計）</th></tr></thead>
            <tbody><tr><td>18マス</td><td>30秒 / マス</td><td class="q-blank" data-reveal="540秒">［ ？ ］</td></tr></tbody>
        </table>
    </div>`,
        opts: ['信号待ちを除き480秒になる', '信号待ちを除き540秒になる', '信号待ちを除き600秒になる', '信号待ちを除き720秒になる'],
        ans: 1,
        exp: '18マス × 30秒 = 540秒（9分）です。',
        elimReasons: {
            '信号待ちを除き480秒になる': 'それは 16マス × 30秒 の計算であり、2マス足りません。',
            '信号待ちを除き600秒になる': 'それは 20マス × 30秒 の計算であり、図の18マスを超えています。',
            '信号待ちを除き720秒になる': 'それは 24マス × 30秒 か 18×40 の誤算です。'
        }
    },
    {
        title: 'Q4. 試行回数と相対度数の収束',
        text: '図のシミュレーション折れ線グラフから読み取れる、大数の法則の特徴として正しいものはどれか。',
        guideHint: 'グラフを左から右へ追ってみよう！上下のブレ幅が小さくなって点線に近づいているよね。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図4：試行回数の増加に伴う相対度数の安定化</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 112" role="img" aria-label="試行回数増加による大数の法則収束グラフ">
                <rect x="0" y="0" width="560" height="112" rx="6" fill="#0B152B"/>
                <line x1="46" y1="88" x2="528" y2="88" stroke="#475569" stroke-width="1.8"/>
                <line x1="46" y1="48" x2="528" y2="48" stroke="#FACC15" stroke-width="1.8" stroke-dasharray="6 4"/>
                <polyline points="50,80 120,16 190,72 260,30 330,60 400,44 470,50 524,48" fill="none" stroke="#22D3EE" stroke-width="2.6"/>
                <text x="524" y="38" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="end">理論確率（点線）</text>
                <text x="72" y="103" fill="#CBD5E1" font-size="10" text-anchor="middle">10回</text>
                <text x="275" y="103" fill="#CBD5E1" font-size="10" text-anchor="middle">100回</text>
                <text x="500" y="103" fill="#86EFAC" font-size="10" font-weight="bold" text-anchor="middle">1000回</text>
            </svg>
        </div>
    </div>`,
        opts: ['試行が多いほど常に振れ幅が増える', '10回試行で必ず理論確率と一致する', '試行が多いほど理論確率に近づく', '試行回数は結果の安定に影響しない'],
        ans: 2,
        exp: '試行回数が増えるほど偶然の偏りが平均化され、相対度数は理論確率に近づいていきます。',
        elimReasons: {
            '試行が多いほど常に振れ幅が増える': '図の折れ線は右へ行くほど点線付近に収束しており逆です。',
            '10回試行で必ず理論確率と一致する': '少ない回数では偶然の偏りが大きく、一致しないのが普通です。',
            '試行回数は結果の安定に影響しない': '図で横軸（回数）が増えるほど上下の振れが明らかに小さくなります。'
        }
    },
    {
        title: 'Q5. モデル化と単純化の本質（2024進研模試型）',
        text: '図の循環プロセスにおいて、「モデル化」の説明として最も適切なものはどれか。',
        guideHint: '「誤差ゼロ」「細部まで完全再現」はすべて罠！モデル化の本質である単純化を選ぼう。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図5：モデル化と検証・改善の循環プロセス</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 94" role="img" aria-label="現実事象からモデル化・検証改善の循環図">
                <rect x="0" y="0" width="560" height="94" rx="6" fill="#0B152B"/>
                <rect x="24" y="24" width="136" height="44" rx="8" fill="#5C4426" stroke="#D9B36C" stroke-width="2"/>
                <text x="92" y="51" fill="#FFF" font-size="13" font-weight="bold" text-anchor="middle">① 現実事象</text>
                <text x="186" y="52" fill="#FACC15" font-size="20" text-anchor="middle">→</text>
                <rect x="212" y="24" width="136" height="44" rx="8" fill="#1E3A5F" stroke="#38BDF8" stroke-width="2"/>
                <text x="280" y="51" fill="#E0F2FE" font-size="13" font-weight="bold" text-anchor="middle">② モデル化</text>
                <text x="374" y="52" fill="#FACC15" font-size="20" text-anchor="middle">→</text>
                <rect x="400" y="24" width="136" height="44" rx="8" fill="#14532D" stroke="#22C55E" stroke-width="2"/>
                <text x="468" y="51" fill="#DCFCE7" font-size="13" font-weight="bold" text-anchor="middle">③ 検証・改善</text>
            </svg>
        </div>
    </div>`,
        opts: ['細部まで完全に再現しないと使えない', 'モデルと現実の間に誤差は発生しない', '重要な要素を抜き出して単純化する', '一度作ったら検証せずに運用を続ける'],
        ans: 2,
        exp: '現実の複雑な現象から本質的に重要な要素だけを取り出して単純化するのがモデル化です。',
        elimReasons: {
            '細部まで完全に再現しないと使えない': '不要な細部まで入れると計算も理解も不可能になってしまいます。',
            'モデルと現実の間に誤差は発生しない': '単純化を伴う以上、モデルと現実の間には必ず誤差が生じます。',
            '一度作ったら検証せずに運用を続ける': '図の右端に「検証・改善」があるとおり、見直し循環が必須です。'
        }
    },
    {
        title: 'Q6. モンテカルロ法による円周率推定',
        text: '図のように1辺1の正方形内の四分円へ100点打ったところ、<strong>79点</strong>が円内に入った。円周率πの推定値はどれか。',
        guideHint: '4 × 0.79 を計算してみよう！円周率 3.14 に一番近い値になるよ。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図6：1辺1の正方形と四分円（面積 π/4）への打点実験</div>
        <div class="mock-vis-dual">
            <div class="mock-vis-svg-box">
                <svg viewBox="0 0 240 120" role="img" aria-label="モンテカルロ法の四分円打点図">
                    <rect x="0" y="0" width="240" height="120" rx="6" fill="#0B152B"/>
                    <rect x="70" y="10" width="100" height="100" fill="none" stroke="#D9B36C" stroke-width="2"/>
                    <path d="M 70 110 L 70 10 A 100 100 0 0 1 170 110 Z" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" stroke-width="2"/>
                    <circle cx="96" cy="86" r="4" fill="#22C55E"/><circle cx="122" cy="60" r="4" fill="#22C55E"/>
                    <circle cx="145" cy="90" r="4" fill="#22C55E"/><circle cx="158" cy="24" r="4" fill="#EF4444"/>
                </svg>
            </div>
            <div class="mock-tbl-box">
                <div class="mock-tbl-head">実験データと推定式</div>
                <table class="mock-tbl">
                    <tbody>
                        <tr><th>全打点数</th><td>100 点</td></tr>
                        <tr><th>円内点数</th><td>79 点</td></tr>
                        <tr><th>式</th><td><code>4 × (79 ÷ 100)</code></td></tr>
                        <tr><th>推定値</th><td class="q-blank" data-reveal="3.16">［ ？ ］</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>`,
        opts: ['円周率の推定値は約2.36である', '円周率の推定値は約2.79である', '円周率の推定値は約3.16である', '円周率の推定値は約3.95である'],
        ans: 2,
        exp: '4 × (79 ÷ 100) = 3.16 となります。打点数を増やすとさらに 3.14 に近づきます。',
        elimReasons: {
            '円周率の推定値は約2.36である': 'それは 3 × (79÷100) に近く、4倍の係数がずれています。',
            '円周率の推定値は約2.79である': '79 ÷ 100 をそのまま足したような誤算で 4倍 できていません。',
            '円周率の推定値は約3.95である': '5倍に近い値になっており、四分円の面積比(4倍)と一致しません。'
        }
    }
];

let quizData = [];
let quizAnswers = {};
function prepareQuiz() {
    const slots = LegoUI.buildBalancedSlots(quizDataRaw.length, 4);
    quizData = quizDataRaw.map((q, idx) => {
        const ansText = q.opts[q.ans];
        const dist = q.opts.filter((_, i) => i !== q.ans);
        const slot = slots[idx] % 4;
        const newOpts = [];
        let di = 0;
        for (let s = 0; s < 4; s++) newOpts.push(s === slot ? ansText : dist[di++]);
        return { ...q, opts: newOpts, ans: slot };
    });
}
function runQuizGuide(qi) {
    const q = quizData[qi];
    if (!q) return;
    const wrongs = q.opts.map((_, idx) => idx).filter(idx => idx !== q.ans).slice(0, 2);
    const lines = wrongs.map(oi => {
        const row = document.getElementById(`qrow-${qi}-${oi}`);
        if (row) { row.classList.add('elim'); row.querySelector('.quiz-elim-btn')?.classList.add('active'); }
        const optText = q.opts[oi];
        const reason = (q.elimReasons && q.elimReasons[optText]) || '図や定義と矛盾する選択肢です。';
        return `<div>✂️ <strong>${oi + 1}. ${optText}</strong> を除外：${reason}</div>`;
    });
    const box = document.getElementById(`qguide-${qi}`);
    if (box) {
        box.innerHTML = '<strong>💡 絞込ガイド（誤答カット＆理由ワン）：</strong>' + lines.join('');
        box.classList.add('show');
    }
    sound.playClick();
}
function renderQuiz() {
    const wrap = document.getElementById('quiz-list');
    if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `
        <div class="quiz-card" id="qcard-${qi}">
            <div class="quiz-qtitle">${q.title}</div>
            <div class="quiz-qtext">${q.text}</div>
            <div class="quiz-visual">${q.svg}</div>
            <div class="quiz-guide-row">
                <button type="button" class="quiz-guide-btn" data-qi="${qi}" onclick="runQuizGuide(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
                <div class="quiz-guide-box" id="qguide-${qi}"></div>
            </div>
            <div class="quiz-opts">${q.opts.map((opt, oi) => `
                <div class="quiz-opt-row" id="qrow-${qi}-${oi}">
                    <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${opt}</button>
                    <button type="button" class="quiz-elim-btn" title="消去法" onclick="toggleElim(${qi},${oi},this)">✂️</button>
                </div>`).join('')}
            </div>
            <div class="quiz-exp" id="qexp-${qi}"></div>
        </div>`).join('');
}
function toggleElim(qi, oi, btn) {
    document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim');
    btn.classList.toggle('active');
    sound.playClick();
}
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi];
    const card = document.getElementById(`qcard-${qi}`);
    if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    if (oi === q.ans) sound.playSuccess(); else sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) {
        expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解ワン！</strong>' : '❌ <strong>不正解ワン！</strong>'} ${q.exp}`;
        expEl.classList.add('show');
    }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) b4.classList.add('ok'); }
    if (answered === 6) {
        clearedStages[4] = true; updateProgress();
        const sum = document.getElementById('quiz-summary');
        if (sum) sum.textContent = `全6問解答完了！正解 ${correct} / 6 問ワン！`;
    }
}

// 初期描画
if (window.LegoPixelWorld) {
    ['nobu-p1-cv', 'nobu-s1-p1'].forEach(id => {
        const c = document.getElementById(id); if (c) window.LegoPixelWorld.drawSprite(c.getContext('2d'), 'shiba', 4, 4, 2.8, 0, { mood: 'doya' });
    });
    ['nobu-p2-cv', 'nobu-s1-p2'].forEach(id => {
        const c = document.getElementById(id); if (c) window.LegoPixelWorld.drawSprite(c.getContext('2d'), 'penguin', 4, 4, 2.8, 0, { mood: 'kyomu' });
    });
}
drawHexMap('nobu-title-cv', 34, 270);
updateArmyUI();
drawSimChart();
renderS2Checks();
renderS3Checks();
prepareQuiz();
renderQuiz();
updateProgress();
