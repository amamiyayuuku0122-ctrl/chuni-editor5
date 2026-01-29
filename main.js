const canvas = document.getElementById('laneCanvas');
const timelineCanvas = document.getElementById('timelineCanvas');
const ctx = canvas.getContext('2d');
const tCtx = timelineCanvas.getContext('2d');

const laneCount = 12;
let chart = { laneStyle: { darkness: 0.5 }, notes: [], noteSpeed: 6 };

// パラメータ
const laneDarknessInput = document.getElementById('laneDarkness');
laneDarknessInput.addEventListener('input', () => chart.laneStyle.darkness = parseFloat(laneDarknessInput.value));

const noteColorInput = document.getElementById('noteColor');
const noteSpeedInput = document.getElementById('noteSpeed');
noteSpeedInput.addEventListener('input', () => chart.noteSpeed = parseInt(noteSpeedInput.value));

// ノーツドラッグ操作用
let isDragging = false;
let dragStart = null;
let currentLane = 0;
let currentNoteType = "AIR_UP"; // 初期は上フリックAirノーツ

canvas.addEventListener('mousedown', e => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const laneWidth = canvas.width / laneCount;
  currentLane = Math.floor(x / laneWidth);
  dragStart = { x: x, y: e.clientY - rect.top };
  isDragging = true;
});

canvas.addEventListener('mouseup', e => {
  if (!isDragging) return;
  const rect = canvas.getBoundingClientRect();
  const endY = e.clientY - rect.top;
  const endX = e.clientX - rect.left;
  const laneWidth = canvas.width / laneCount;

  const lengthY = dragStart.y - endY; // 上にドラッグで正
  const lengthX = endX - dragStart.x; // 横フリック用

  let note = { lane: currentLane, startY: dragStart.y, endY: endY, color: noteColorInput.value };

  // 上フリックAirノーツ
  if (lengthY > 5) {
    note.judgeType = "AIR_UP";
    note.length = Math.abs(lengthY);
  }
  // 下フリックAirノーツ
  else if (lengthY < -5) {
    note.judgeType = "AIR_DOWN";
    note.length = Math.abs(lengthY);
  }
  // 横フリック（擦り）
  else if (Math.abs(lengthX) > 5) {
    note.judgeType = "SLIDE";
    note.length = Math.abs(lengthX);
  }
  // 短いクリックはTAP
  else {
    note.judgeType = "TAP";
    note.length = 0;
  }

  chart.notes.push(note);
  isDragging = false;
});

// 保存
document.getElementById('saveBtn').addEventListener('click', () => {
  chart.noteSpeed = parseInt(noteSpeedInput.value);
  let fileName = prompt("保存するファイル名を入力してください", "chart");
  if (!fileName) fileName = "chart";
  const json = JSON.stringify(chart, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// 読み込み
document.getElementById('loadBtn').addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const loadedChart = JSON.parse(event.target.result);
        chart = loadedChart;
        laneDarknessInput.value = chart.laneStyle.darkness || 0.5;
        noteSpeedInput.value = chart.noteSpeed || 6;
      } catch (err) {
        alert("JSONの読み込みに失敗しました。");
      }
    };
    reader.readAsText(file);
  };
  input.click();
});

// 描画
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  tCtx.clearRect(0, 0, timelineCanvas.width, timelineCanvas.height);

  const laneWidth = canvas.width / laneCount;
  const gray = Math.floor(128 * (1 - chart.laneStyle.darkness));

  // レーン
  ctx.fillStyle = `rgb(${gray},${gray},${gray})`;
  for (let i = 0; i < laneCount; i++) ctx.fillRect(i * laneWidth, 0, laneWidth - 2, canvas.height);

  // ノーツ描画
  chart.notes.forEach(n => {
    let y = n.startY;
    let height = n.length || 10;

    ctx.fillStyle = n.color || "#ff3b3b";

    // TAPノーツ
    if (n.judgeType === "TAP") ctx.fillRect(n.lane * laneWidth, y, laneWidth - 4, 10);
    // SLIDE（横）
    else if (n.judgeType === "SLIDE") ctx.fillRect(n.lane * laneWidth, y, n.length, 10);
    // AIR_UP / AIR_DOWN
    else ctx.fillRect(n.lane * laneWidth, Math.min(n.startY, n.endY), laneWidth - 4, height);
  });

  // タイムライン
  chart.notes.forEach(n => {
    const timelineX = (n.startY / canvas.height) * timelineCanvas.width;
    const timelineY = 20;
    tCtx.fillStyle = n.color || "#ff3b3b";
    tCtx.fillRect(timelineX, timelineY, 6, 20);
  });

  // スコアプレビュー（仮）
  const tapCount = chart.notes.filter(n => n.judgeType === "TAP").length;
  const holdCount = chart.notes.filter(n => n.judgeType === "AIR_UP" || n.judgeType === "AIR_DOWN").length;
  const slideCount = chart.notes.filter(n => n.judgeType === "SLIDE").length;
  const score = tapCount*1000 + holdCount*1500 + slideCount*1200;
  const maxCombo = chart.notes.length;
  document.getElementById('scorePreview').innerText = `スコア: ${score} | 最大コンボ: ${maxCombo}`;

  requestAnimationFrame(draw);
}

draw();