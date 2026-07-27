(function () {
  "use strict";

  var canvas = document.getElementById("game-canvas");
  var ctx = canvas.getContext("2d");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlay-title");
  var overlayText = document.getElementById("overlay-text");
  var overlayBtn = document.getElementById("overlay-btn");
  var levelDisplay = document.getElementById("level-display");
  var scoreDisplay = document.getElementById("score-display");
  var birdsDisplay = document.getElementById("birds-display");

  var W = canvas.width;
  var H = canvas.height;
  var GROUND_Y = H - 70;
  var GRAVITY = 1800;
  var AIR_DRAG = 0.999;
  var RESTITUTION = 0.35;
  var FRICTION = 0.82;

  var SLING = { x: 160, y: GROUND_Y - 90 };
  var MAX_PULL = 110;
  var LAUNCH_POWER = 11.5;

  var state = "menu"; // menu | aiming | flying | settling | won | lost
  var levelIndex = 0;
  var score = 0;
  var birdsLeft = 3;
  var bird = null;
  var bodies = [];
  var particles = [];
  var pulling = false;
  var pullPointer = null;
  var settleTimer = 0;
  var clouds = makeClouds();
  var shake = 0;

  var LEVELS = [
    {
      birds: 3,
      blocks: [
        { x: 680, y: GROUND_Y - 30, w: 28, h: 60, hp: 2 },
        { x: 740, y: GROUND_Y - 30, w: 28, h: 60, hp: 2 },
        { x: 710, y: GROUND_Y - 75, w: 100, h: 22, hp: 2 },
        { x: 710, y: GROUND_Y - 110, w: 28, h: 50, hp: 2 }
      ],
      pigs: [
        { x: 710, y: GROUND_Y - 20, r: 18 },
        { x: 710, y: GROUND_Y - 100, r: 16 }
      ]
    },
    {
      birds: 3,
      blocks: [
        { x: 640, y: GROUND_Y - 35, w: 26, h: 70, hp: 3 },
        { x: 700, y: GROUND_Y - 35, w: 26, h: 70, hp: 3 },
        { x: 760, y: GROUND_Y - 35, w: 26, h: 70, hp: 3 },
        { x: 670, y: GROUND_Y - 85, w: 90, h: 20, hp: 2 },
        { x: 730, y: GROUND_Y - 85, w: 90, h: 20, hp: 2 },
        { x: 700, y: GROUND_Y - 120, w: 26, h: 50, hp: 2 },
        { x: 700, y: GROUND_Y - 155, w: 80, h: 18, hp: 2 }
      ],
      pigs: [
        { x: 670, y: GROUND_Y - 18, r: 16 },
        { x: 730, y: GROUND_Y - 18, r: 16 },
        { x: 700, y: GROUND_Y - 108, r: 15 }
      ]
    },
    {
      birds: 4,
      blocks: [
        { x: 620, y: GROUND_Y - 40, w: 24, h: 80, hp: 3 },
        { x: 680, y: GROUND_Y - 40, w: 24, h: 80, hp: 3 },
        { x: 740, y: GROUND_Y - 40, w: 24, h: 80, hp: 3 },
        { x: 800, y: GROUND_Y - 40, w: 24, h: 80, hp: 3 },
        { x: 650, y: GROUND_Y - 95, w: 84, h: 18, hp: 3 },
        { x: 770, y: GROUND_Y - 95, w: 84, h: 18, hp: 3 },
        { x: 650, y: GROUND_Y - 125, w: 24, h: 42, hp: 2 },
        { x: 770, y: GROUND_Y - 125, w: 24, h: 42, hp: 2 },
        { x: 710, y: GROUND_Y - 95, w: 24, h: 80, hp: 3 },
        { x: 710, y: GROUND_Y - 150, w: 140, h: 18, hp: 3 },
        { x: 710, y: GROUND_Y - 185, w: 24, h: 50, hp: 2 }
      ],
      pigs: [
        { x: 650, y: GROUND_Y - 18, r: 15 },
        { x: 770, y: GROUND_Y - 18, r: 15 },
        { x: 710, y: GROUND_Y - 55, r: 16 },
        { x: 710, y: GROUND_Y - 175, r: 14 }
      ]
    }
  ];

  function makeClouds() {
    var list = [];
    for (var i = 0; i < 5; i++) {
      list.push({
        x: Math.random() * W,
        y: 40 + Math.random() * 120,
        s: 0.6 + Math.random() * 0.8,
        speed: 8 + Math.random() * 16
      });
    }
    return list;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx;
    var dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function updateHUD() {
    levelDisplay.textContent = String(levelIndex + 1);
    scoreDisplay.textContent = String(score);
    birdsDisplay.textContent = String(birdsLeft);
  }

  function showOverlay(title, text, btnLabel) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlayBtn.textContent = btnLabel;
    overlay.classList.remove("is-hidden");
  }

  function hideOverlay() {
    overlay.classList.add("is-hidden");
  }

  function createBird() {
    return {
      type: "bird",
      x: SLING.x,
      y: SLING.y,
      r: 16,
      vx: 0,
      vy: 0,
      alive: true,
      launched: false,
      angle: 0
    };
  }

  function createBlock(spec) {
    return {
      type: "block",
      x: spec.x,
      y: spec.y,
      w: spec.w,
      h: spec.h,
      vx: 0,
      vy: 0,
      hp: spec.hp,
      maxHp: spec.hp,
      alive: true,
      grounded: false
    };
  }

  function createPig(spec) {
    return {
      type: "pig",
      x: spec.x,
      y: spec.y,
      r: spec.r,
      vx: 0,
      vy: 0,
      hp: 2,
      alive: true
    };
  }

  function loadLevel(index) {
    var level = LEVELS[index];
    bodies = [];
    particles = [];
    birdsLeft = level.birds;
    bird = createBird();
    level.blocks.forEach(function (b) {
      bodies.push(createBlock(b));
    });
    level.pigs.forEach(function (p) {
      bodies.push(createPig(p));
    });
    settleTimer = 0;
    state = "aiming";
    pulling = false;
    pullPointer = null;
    updateHUD();
  }

  function spawnParticles(x, y, color, count) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 60 + Math.random() * 180;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        life: 0.4 + Math.random() * 0.5,
        color: color,
        size: 2 + Math.random() * 4
      });
    }
  }

  function addScore(points, x, y) {
    score += points;
    updateHUD();
    spawnParticles(x, y, "#ffd166", 8);
  }

  function pigsAlive() {
    return bodies.some(function (b) {
      return b.type === "pig" && b.alive;
    });
  }

  function worldQuiet() {
    if (bird && bird.launched && bird.alive) {
      if (Math.abs(bird.vx) > 25 || Math.abs(bird.vy) > 25) return false;
      if (bird.y < GROUND_Y - bird.r - 4) return false;
    }
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (!b.alive) continue;
      if (Math.abs(b.vx) > 20 || Math.abs(b.vy) > 20) return false;
    }
    return true;
  }

  function damageBody(body, amount, nx, ny) {
    if (!body.alive) return;
    body.hp -= amount;
    body.vx += nx * amount * 40;
    body.vy += ny * amount * 40;
    shake = Math.min(10, shake + amount * 2);

    if (body.hp <= 0) {
      body.alive = false;
      if (body.type === "pig") {
        addScore(500, body.x, body.y);
        spawnParticles(body.x, body.y, "#8fd14f", 16);
      } else {
        addScore(100, body.x, body.y);
        spawnParticles(body.x, body.y, "#c48a3a", 12);
      }
    }
  }

  function resolveCircleCircle(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    var minDist = a.r + b.r;
    if (d >= minDist) return;

    var overlap = minDist - d;
    var nx = dx / d;
    var ny = dy / d;
    var totalMass = 2;
    a.x -= nx * overlap * 0.5;
    a.y -= ny * overlap * 0.5;
    b.x += nx * overlap * 0.5;
    b.y += ny * overlap * 0.5;

    var rvx = a.vx - b.vx;
    var rvy = a.vy - b.vy;
    var velAlong = rvx * nx + rvy * ny;
    if (velAlong > 0) return;

    var j = -(1 + RESTITUTION) * velAlong / totalMass;
    a.vx += j * nx;
    a.vy += j * ny;
    b.vx -= j * nx;
    b.vy -= j * ny;

    var impact = Math.abs(velAlong);
    if (impact > 120) {
      if (a.type === "bird" && b.type !== "bird") damageBody(b, impact / 220, nx, ny);
      if (b.type === "bird" && a.type !== "bird") damageBody(a, impact / 220, -nx, -ny);
      if (a.type === "block" && b.type === "pig") damageBody(b, impact / 280, nx, ny);
      if (b.type === "block" && a.type === "pig") damageBody(a, impact / 280, -nx, -ny);
      if (a.type === "block" && b.type === "block") {
        damageBody(a, impact / 400, -nx, -ny);
        damageBody(b, impact / 400, nx, ny);
      }
    }
  }

  function resolveCircleRect(circle, rect) {
    var closestX = clamp(circle.x, rect.x - rect.w / 2, rect.x + rect.w / 2);
    var closestY = clamp(circle.y, rect.y - rect.h / 2, rect.y + rect.h / 2);
    var dx = circle.x - closestX;
    var dy = circle.y - closestY;
    var d2 = dx * dx + dy * dy;
    if (d2 > circle.r * circle.r) return;

    var d = Math.sqrt(d2) || 0.0001;
    var nx = dx / d;
    var ny = dy / d;
    var overlap = circle.r - d;

    // If center inside rect, push out via nearest edge
    if (d2 < 0.0001) {
      var left = Math.abs(circle.x - (rect.x - rect.w / 2));
      var right = Math.abs((rect.x + rect.w / 2) - circle.x);
      var top = Math.abs(circle.y - (rect.y - rect.h / 2));
      var bottom = Math.abs((rect.y + rect.h / 2) - circle.y);
      var m = Math.min(left, right, top, bottom);
      if (m === left) { nx = -1; ny = 0; overlap = circle.r + left; }
      else if (m === right) { nx = 1; ny = 0; overlap = circle.r + right; }
      else if (m === top) { nx = 0; ny = -1; overlap = circle.r + top; }
      else { nx = 0; ny = 1; overlap = circle.r + bottom; }
    }

    circle.x += nx * overlap * 0.55;
    circle.y += ny * overlap * 0.55;
    rect.x -= nx * overlap * 0.45;
    rect.y -= ny * overlap * 0.45;

    var rvx = circle.vx - rect.vx;
    var rvy = circle.vy - rect.vy;
    var velAlong = rvx * nx + rvy * ny;
    if (velAlong > 0) return;

    var j = -(1 + RESTITUTION) * velAlong / 2;
    circle.vx += j * nx;
    circle.vy += j * ny;
    rect.vx -= j * nx;
    rect.vy -= j * ny;

    var impact = Math.abs(velAlong);
    if (impact > 120) {
      if (circle.type === "bird") damageBody(rect, impact / 200, -nx, -ny);
      if (circle.type === "pig") damageBody(circle, impact / 260, nx, ny);
      if (circle.type === "bird" && rect.type === "block") {
        // bird also slows a bit on heavy hits
        circle.vx *= 0.92;
        circle.vy *= 0.92;
      }
    }
  }

  function resolveRectRect(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var px = (a.w + b.w) / 2 - Math.abs(dx);
    var py = (a.h + b.h) / 2 - Math.abs(dy);
    if (px <= 0 || py <= 0) return;

    var nx = 0;
    var ny = 0;
    if (px < py) {
      nx = dx < 0 ? -1 : 1;
      a.x -= nx * px * 0.5;
      b.x += nx * px * 0.5;
    } else {
      ny = dy < 0 ? -1 : 1;
      a.y -= ny * py * 0.5;
      b.y += ny * py * 0.5;
    }

    var rvx = a.vx - b.vx;
    var rvy = a.vy - b.vy;
    var velAlong = rvx * nx + rvy * ny;
    if (velAlong > 0) return;
    var j = -(1 + RESTITUTION) * velAlong / 2;
    a.vx += j * nx;
    a.vy += j * ny;
    b.vx -= j * nx;
    b.vy -= j * ny;

    var impact = Math.abs(velAlong);
    if (impact > 150) {
      damageBody(a, impact / 420, -nx, -ny);
      damageBody(b, impact / 420, nx, ny);
    }
  }

  function collideGroundCircle(c) {
    if (c.y + c.r > GROUND_Y) {
      c.y = GROUND_Y - c.r;
      if (c.vy > 0) {
        if (c.vy > 350 && c.type === "pig") {
          damageBody(c, c.vy / 400, 0, -1);
        }
        c.vy *= -RESTITUTION;
        c.vx *= FRICTION;
        if (Math.abs(c.vy) < 40) c.vy = 0;
      }
    }
  }

  function collideGroundRect(r) {
    if (r.y + r.h / 2 > GROUND_Y) {
      r.y = GROUND_Y - r.h / 2;
      if (r.vy > 0) {
        if (r.vy > 400) damageBody(r, r.vy / 500, 0, -1);
        r.vy *= -RESTITUTION;
        r.vx *= FRICTION;
        if (Math.abs(r.vy) < 35) r.vy = 0;
      }
    }
  }

  function integrate(body, dt) {
    body.vy += GRAVITY * dt;
    body.vx *= AIR_DRAG;
    body.vy *= AIR_DRAG;
    body.x += body.vx * dt;
    body.y += body.vy * dt;

    // Keep in world bounds
    if (body.x < -200 || body.x > W + 200 || body.y > H + 200) {
      if (body.type === "bird") body.alive = false;
    }
  }

  function stepPhysics(dt) {
    if (bird && bird.alive && bird.launched) {
      integrate(bird, dt);
      collideGroundCircle(bird);
      if (bird.x < bird.r) {
        bird.x = bird.r;
        bird.vx *= -0.4;
      }
      if (bird.x > W - bird.r) {
        bird.x = W - bird.r;
        bird.vx *= -0.4;
      }
    }

    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i];
      if (!b.alive) continue;
      integrate(b, dt);
      if (b.type === "block") collideGroundRect(b);
      else collideGroundCircle(b);
    }

    // Collisions
    if (bird && bird.alive && bird.launched) {
      for (i = 0; i < bodies.length; i++) {
        b = bodies[i];
        if (!b.alive) continue;
        if (b.type === "block") resolveCircleRect(bird, b);
        else resolveCircleCircle(bird, b);
      }
    }

    for (i = 0; i < bodies.length; i++) {
      for (var j = i + 1; j < bodies.length; j++) {
        var a = bodies[i];
        var c = bodies[j];
        if (!a.alive || !c.alive) continue;
        if (a.type === "block" && c.type === "block") resolveRectRect(a, c);
        else if (a.type === "block" && c.type !== "block") resolveCircleRect(c, a);
        else if (c.type === "block" && a.type !== "block") resolveCircleRect(a, c);
        else resolveCircleCircle(a, c);
      }
    }
  }

  function getPointerPos(evt) {
    var rect = canvas.getBoundingClientRect();
    var clientX = evt.clientX;
    var clientY = evt.clientY;
    if (evt.touches && evt.touches.length) {
      clientX = evt.touches[0].clientX;
      clientY = evt.touches[0].clientY;
    }
    return {
      x: (clientX - rect.left) * (W / rect.width),
      y: (clientY - rect.top) * (H / rect.height)
    };
  }

  function onPointerDown(evt) {
    if (state !== "aiming" || !bird || bird.launched) return;
    var p = getPointerPos(evt);
    if (dist(p.x, p.y, bird.x, bird.y) < 50) {
      pulling = true;
      pullPointer = p;
      evt.preventDefault();
    }
  }

  function onPointerMove(evt) {
    if (!pulling) return;
    pullPointer = getPointerPos(evt);
    evt.preventDefault();
  }

  function onPointerUp(evt) {
    if (!pulling || !bird) return;
    pulling = false;
    var p = pullPointer || { x: bird.x, y: bird.y };
    var dx = SLING.x - p.x;
    var dy = SLING.y - p.y;
    var pull = Math.min(MAX_PULL, Math.sqrt(dx * dx + dy * dy));
    if (pull < 18) {
      bird.x = SLING.x;
      bird.y = SLING.y;
      pullPointer = null;
      return;
    }
    var ang = Math.atan2(dy, dx);
    bird.vx = Math.cos(ang) * pull * LAUNCH_POWER;
    bird.vy = Math.sin(ang) * pull * LAUNCH_POWER;
    bird.launched = true;
    birdsLeft -= 1;
    updateHUD();
    state = "flying";
    pullPointer = null;
    evt.preventDefault();
  }

  canvas.addEventListener("mousedown", onPointerDown);
  canvas.addEventListener("mousemove", onPointerMove);
  window.addEventListener("mouseup", onPointerUp);
  canvas.addEventListener("touchstart", onPointerDown, { passive: false });
  canvas.addEventListener("touchmove", onPointerMove, { passive: false });
  window.addEventListener("touchend", onPointerUp);

  overlayBtn.addEventListener("click", function () {
    if (state === "menu" || (state === "won" && levelIndex >= LEVELS.length - 1)) {
      levelIndex = 0;
      score = 0;
      hideOverlay();
      loadLevel(levelIndex);
      return;
    }
    if (state === "lost") {
      // Retry current level, keep cumulative score from previous clears
      hideOverlay();
      loadLevel(levelIndex);
      return;
    }
    if (state === "won") {
      levelIndex += 1;
      hideOverlay();
      loadLevel(levelIndex);
    }
  });

  function updateBirdOnSling() {
    if (!bird || bird.launched) return;
    if (pulling && pullPointer) {
      var dx = pullPointer.x - SLING.x;
      var dy = pullPointer.y - SLING.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var clamped = Math.min(MAX_PULL, d);
      bird.x = SLING.x + (dx / d) * clamped;
      bird.y = SLING.y + (dy / d) * clamped;
    } else {
      bird.x = SLING.x;
      bird.y = SLING.y;
    }
  }

  function checkRoundEnd(dt) {
    if (state !== "flying" && state !== "settling") return;

    if (!pigsAlive()) {
      state = "won";
      var bonus = birdsLeft * 300;
      score += bonus;
      updateHUD();
      if (levelIndex >= LEVELS.length - 1) {
        showOverlay("通关！", "总分 " + score + "。你打败了所有小猪！", "再玩一次");
      } else {
        showOverlay("过关！", "得分 " + score + (bonus ? "（剩余小鸟奖励 +" + bonus + "）" : ""), "下一关");
      }
      return;
    }

    var birdDone = !bird || !bird.alive || (bird.launched && worldQuiet());
    if (state === "flying" && bird && bird.launched) {
      if (!bird.alive || (Math.abs(bird.vx) < 30 && Math.abs(bird.vy) < 30 && bird.y >= GROUND_Y - bird.r - 2)) {
        state = "settling";
        settleTimer = 0.9;
      } else if (bird.x > W + 40 || bird.y > H + 40) {
        bird.alive = false;
        state = "settling";
        settleTimer = 0.6;
      }
    }

    if (state === "settling") {
      settleTimer -= dt;
      if (settleTimer <= 0 && worldQuiet()) {
        if (!pigsAlive()) return;
        if (birdsLeft > 0) {
          bird = createBird();
          state = "aiming";
        } else {
          state = "lost";
          showOverlay("失败了", "小猪还在！分数：" + score, "重试");
        }
      }
    }
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      p.vy += 600 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawSky() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#5eb8ff");
    g.addColorStop(0.55, "#b8e5ff");
    g.addColorStop(1, "#9fd36a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // sun
    ctx.beginPath();
    ctx.fillStyle = "rgba(255, 236, 150, 0.95)";
    ctx.arc(860, 70, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = "rgba(255, 255, 220, 0.35)";
    ctx.arc(860, 70, 70, 0, Math.PI * 2);
    ctx.fill();

    clouds.forEach(function (c) {
      c.x += c.speed * 0.016;
      if (c.x > W + 80) c.x = -80;
      drawCloud(c.x, c.y, c.s);
    });
  }

  function drawCloud(x, y, s) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 24 * s, y - 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(x + 50 * s, y, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = "#6f4a2d";
    ctx.fillRect(0, GROUND_Y + 18, W, H - GROUND_Y);
    ctx.fillStyle = "#5aae3a";
    ctx.fillRect(0, GROUND_Y, W, 22);

    ctx.fillStyle = "rgba(255,255,255,0.15)";
    for (var i = 0; i < 18; i++) {
      ctx.fillRect(i * 55 + 10, GROUND_Y + 4, 18, 4);
    }

    // hills
    ctx.fillStyle = "#4f9a34";
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.quadraticCurveTo(120, GROUND_Y - 50, 240, GROUND_Y);
    ctx.quadraticCurveTo(360, GROUND_Y - 35, 480, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.fill();
  }

  function drawSlingshot() {
    // back band when pulling
    var bx = bird && !bird.launched ? bird.x : SLING.x;
    var by = bird && !bird.launched ? bird.y : SLING.y;

    ctx.strokeStyle = "#5c3317";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(SLING.x - 18, SLING.y + 70);
    ctx.lineTo(SLING.x - 12, SLING.y - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(SLING.x + 18, SLING.y + 70);
    ctx.lineTo(SLING.x + 12, SLING.y - 10);
    ctx.stroke();

    // fork
    ctx.strokeStyle = "#8b5a2b";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(SLING.x, SLING.y + 80);
    ctx.lineTo(SLING.x, SLING.y);
    ctx.stroke();

    if (bird && !bird.launched) {
      ctx.strokeStyle = "#3d2914";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(SLING.x - 12, SLING.y - 8);
      ctx.lineTo(bx, by);
      ctx.lineTo(SLING.x + 12, SLING.y - 8);
      ctx.stroke();

      // aim guide
      if (pulling) {
        var dx = SLING.x - bx;
        var dy = SLING.y - by;
        var pull = Math.min(MAX_PULL, Math.sqrt(dx * dx + dy * dy));
        if (pull > 12) {
          var ang = Math.atan2(dy, dx);
          var vx = Math.cos(ang) * pull * LAUNCH_POWER;
          var vy = Math.sin(ang) * pull * LAUNCH_POWER;
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          var px = bx;
          var py = by;
          var pvx = vx;
          var pvy = vy;
          for (var i = 0; i < 14; i++) {
            pvx *= AIR_DRAG;
            pvy = pvy * AIR_DRAG + GRAVITY * 0.035;
            px += pvx * 0.035;
            py += pvy * 0.035;
            ctx.beginPath();
            ctx.arc(px, py, 2.2, 0, Math.PI * 2);
            ctx.fill();
            if (py > GROUND_Y) break;
          }
        }
      }
    }
  }

  function drawBird(b) {
    if (!b || !b.alive) return;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.launched) {
      b.angle = Math.atan2(b.vy, b.vx);
      ctx.rotate(b.angle);
    }

    // body
    ctx.beginPath();
    ctx.fillStyle = "#e63946";
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    // belly
    ctx.beginPath();
    ctx.fillStyle = "#f1faee";
    ctx.ellipse(2, 5, b.r * 0.55, b.r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // beak
    ctx.fillStyle = "#ffb703";
    ctx.beginPath();
    ctx.moveTo(b.r - 2, -2);
    ctx.lineTo(b.r + 10, 2);
    ctx.lineTo(b.r - 2, 6);
    ctx.closePath();
    ctx.fill();

    // eyes
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(4, -5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(5.5, -5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // brow
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(10, -8);
    ctx.stroke();

    ctx.restore();
  }

  function drawPig(p) {
    ctx.save();
    ctx.translate(p.x, p.y);

    ctx.beginPath();
    ctx.fillStyle = "#8fd14f";
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();

    // ears
    ctx.fillStyle = "#6fb83a";
    ctx.beginPath();
    ctx.arc(-8, -p.r + 2, 5, 0, Math.PI * 2);
    ctx.arc(8, -p.r + 2, 5, 0, Math.PI * 2);
    ctx.fill();

    // snout
    ctx.fillStyle = "#b7e07c";
    ctx.beginPath();
    ctx.ellipse(0, 4, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5f8f2f";
    ctx.beginPath();
    ctx.arc(-3, 4, 1.8, 0, Math.PI * 2);
    ctx.arc(3, 4, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // eyes
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(-5, -4, 3.5, 0, Math.PI * 2);
    ctx.arc(5, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(-4.2, -4, 1.6, 0, Math.PI * 2);
    ctx.arc(5.8, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // hp crack
    if (p.hp < 2) {
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-1, 5);
      ctx.lineTo(4, -2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBlock(b) {
    var t = b.hp / b.maxHp;
    var color = t > 0.66 ? "#d4a373" : t > 0.33 ? "#c9854a" : "#a35d2c";
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(60, 30, 10, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.moveTo(-b.w / 2 + 4, -b.h / 2 + 6);
    ctx.lineTo(b.w / 2 - 4, -b.h / 2 + 6);
    ctx.stroke();

    if (t < 0.7) {
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.moveTo(-b.w / 4, -b.h / 4);
      ctx.lineTo(b.w / 5, b.h / 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Polyfill roundRect for older browsers
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  function drawParticles() {
    particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life * 1.5);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
      ctx.globalAlpha = 1;
    });
  }

  function drawWaitingBirds() {
    for (var i = 0; i < birdsLeft - (bird && !bird.launched ? 1 : 0); i++) {
      var x = 48 + i * 28;
      var y = GROUND_Y - 14;
      ctx.beginPath();
      ctx.fillStyle = "#e63946";
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb703";
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 1);
      ctx.lineTo(x + 13, y + 1);
      ctx.lineTo(x + 6, y + 4);
      ctx.fill();
    }
  }

  function draw() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake *= 0.9;
      if (shake < 0.4) shake = 0;
    }

    drawSky();
    drawGround();
    drawSlingshot();
    drawWaitingBirds();

    bodies.forEach(function (b) {
      if (!b.alive) return;
      if (b.type === "block") drawBlock(b);
      else drawPig(b);
    });

    // draw front sling band over bird when aiming
    if (bird && !bird.launched && pulling) {
      drawBird(bird);
      ctx.strokeStyle = "#3d2914";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(SLING.x + 12, SLING.y - 8);
      ctx.lineTo(bird.x, bird.y);
      ctx.stroke();
    } else {
      drawBird(bird);
    }

    drawParticles();
    ctx.restore();
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    if (state === "aiming") {
      updateBirdOnSling();
    }

    if (state === "flying" || state === "settling") {
      // substeps for stability
      var steps = 3;
      var stepDt = dt / steps;
      for (var s = 0; s < steps; s++) stepPhysics(stepDt);
      checkRoundEnd(dt);
    }

    updateParticles(dt);
    draw();
    requestAnimationFrame(loop);
  }

  showOverlay("愤怒的小鸟", "拉开弹弓，打飞小猪！共 3 关。", "开始游戏");
  updateHUD();
  requestAnimationFrame(loop);
})();
