(function () {
  "use strict";

  var ageGate = document.getElementById("age-gate");
  var ageEnter = document.getElementById("age-enter");
  var app = document.getElementById("app");
  var speakerEl = document.getElementById("speaker");
  var dialogueEl = document.getElementById("dialogue");
  var choicesEl = document.getElementById("choices");
  var heatBar = document.getElementById("heat-bar");
  var heatValue = document.getElementById("heat-value");
  var endingEl = document.getElementById("ending");
  var endingTitle = document.getElementById("ending-title");
  var endingText = document.getElementById("ending-text");
  var restartBtn = document.getElementById("restart-btn");
  var face = document.querySelector(".face");

  var heat = 0;
  var nodeId = "start";

  var STORY = {
    start: {
      speaker: "林晚",
      text: "……你来了。今晚的酒吧只剩我们两个座位。要坐过来吗？",
      mood: "normal",
      choices: [
        { label: "当然，我专程来找你。", next: "sit_close", heat: 18 },
        { label: "先看看酒单，不着急。", next: "tease", heat: 8 },
        { label: "你今晚……特别好看。", next: "compliment", heat: 22 }
      ]
    },
    sit_close: {
      speaker: "林晚",
      text: "她侧过身，裙摆轻轻擦过你的膝盖。「那就近一点。今晚我不太想保持距离。」",
      mood: "smile",
      choices: [
        { label: "伸手为她理一缕头发。", next: "hair", heat: 20 },
        { label: "问她想喝什么。", next: "drink", heat: 10 }
      ]
    },
    tease: {
      speaker: "林晚",
      text: "她笑了一下，指尖在杯沿绕圈。「矜持？还是在吊我胃口？」",
      mood: "shy",
      choices: [
        { label: "吊胃口也是一种情趣。", next: "flirt", heat: 16 },
        { label: "我只是想听你多说一点。", next: "listen", heat: 14 }
      ]
    },
    compliment: {
      speaker: "林晚",
      text: "灯光落在她耳坠上。她低声说：「只夸漂亮太浅了……你想看更深一点的我吗？」",
      mood: "smile",
      choices: [
        { label: "想。今晚就告诉我。", next: "deeper", heat: 24 },
        { label: "我想先知道你为何约我。", next: "why", heat: 12 }
      ]
    },
    hair: {
      speaker: "林晚",
      text: "她没有躲开，呼吸近了一寸。「你的手很稳……别停。」",
      mood: "shy",
      choices: [
        { label: "顺着她的耳侧轻轻向下。", next: "touch", heat: 26 },
        { label: "改握她的手。", next: "hand", heat: 18 }
      ]
    },
    drink: {
      speaker: "林晚",
      text: "「今晚喝玫瑰气泡。」她把杯子推向你，「先尝一口我的。」",
      mood: "smile",
      choices: [
        { label: "就着她唇印过的位置喝。", next: "sip", heat: 22 },
        { label: "笑着说：有点大胆。", next: "bold", heat: 14 }
      ]
    },
    flirt: {
      speaker: "林晚",
      text: "「那你最好有本事收场。」她眼神变亮，鞋尖在你小腿外侧轻轻一点。",
      mood: "smile",
      choices: [
        { label: "抓住这点挑衅，回她一句更烫的。", next: "fire", heat: 24 },
        { label: "把外套披到她肩上，靠近说悄悄话。", next: "whisper", heat: 20 }
      ]
    },
    listen: {
      speaker: "林晚",
      text: "她沉默两秒，声音软下来：「我约你，是因为白天装得太乖……夜里想被认真对待。」",
      mood: "shy",
      choices: [
        { label: "那今晚我只看着你。", next: "gaze", heat: 22 },
        { label: "认真，也包括靠近吗？", next: "closer", heat: 18 }
      ]
    },
    deeper: {
      speaker: "林晚",
      text: "她靠近你耳边，气息带着香水：「更深一点的我，喜欢被慢慢拆开。」",
      mood: "shy",
      choices: [
        { label: "那我们换个更安静的卡座。", next: "private", heat: 25 },
        { label: "先从手开始。", next: "hand", heat: 18 }
      ]
    },
    why: {
      speaker: "林晚",
      text: "「因为你看我的方式不像别人。」她抬眼，「不像急着要什么，却让人更想给。」",
      mood: "smile",
      choices: [
        { label: "那今晚你想给什么？", next: "offer", heat: 20 },
        { label: "我可以等到你愿意。", next: "patient", heat: 16 }
      ]
    },
    touch: {
      speaker: "林晚",
      text: "她轻轻颤了一下，掌心覆上你的手背。「继续……别让旁人听见。」",
      mood: "shy",
      choices: [
        { label: "带她走向角落卡座。", next: "private", heat: 20 },
        { label: "在原位把气氛再拉高一点。", next: "fire", heat: 22 }
      ]
    },
    hand: {
      speaker: "林晚",
      text: "十指相扣时，她拇指摩挲你指节。「比接吻还危险呢。」",
      mood: "smile",
      choices: [
        { label: "那要不要试试更危险的？", next: "private", heat: 24 },
        { label: "先危险一点点就好。", next: "whisper", heat: 16 }
      ]
    },
    sip: {
      speaker: "林晚",
      text: "她盯着你喉结滚动，笑意变得潮湿：「味道如何？」",
      mood: "smile",
      choices: [
        { label: "说：不如你。", next: "fire", heat: 26 },
        { label: "把杯子还给她，指尖相触。", next: "hand", heat: 14 }
      ]
    },
    bold: {
      speaker: "林晚",
      text: "「大胆才配这个夜晚。」她站起来，裙摆在灯下发亮，「跟不跟？」",
      mood: "smile",
      choices: [
        { label: "跟上。", next: "private", heat: 22 },
        { label: "拉住她手腕，问去哪。", next: "where", heat: 12 }
      ]
    },
    fire: {
      speaker: "林晚",
      text: "空气一下子变热。她咬了下唇：「再这样，我就忍不住把你带走了。」",
      mood: "shy",
      choices: [
        { label: "那别忍。", next: "ending_check", heat: 28 },
        { label: "带走之前，先告诉我你的名字全称。", next: "name", heat: 10 }
      ]
    },
    whisper: {
      speaker: "林晚",
      text: "她侧耳听你说话，耳尖发红。「……你这样讲，我会当真。」",
      mood: "shy",
      choices: [
        { label: "那就当真。", next: "ending_check", heat: 24 },
        { label: "先跳一支慢舞。", next: "dance", heat: 16 }
      ]
    },
    gaze: {
      speaker: "林晚",
      text: "她被看得不好意思，却没有移开视线。「看够了吗？」",
      mood: "shy",
      choices: [
        { label: "还没有。", next: "ending_check", heat: 22 },
        { label: "看不够，所以想靠近。", next: "closer", heat: 18 }
      ]
    },
    closer: {
      speaker: "林晚",
      text: "距离只剩呼吸。她的香水像一层柔软的陷阱。「现在呢？」",
      mood: "smile",
      choices: [
        { label: "吻她的指尖。", next: "ending_check", heat: 26 },
        { label: "问她愿不愿意更进一步。", next: "private", heat: 18 }
      ]
    },
    private: {
      speaker: "林晚",
      text: "角落的灯光更暗。她坐到你身侧，肩膀相贴。「这里，只属于今晚。」",
      mood: "shy",
      choices: [
        { label: "握住她的腰，低声确认。", next: "ending_check", heat: 28 },
        { label: "把外套盖住两人相握的手。", next: "ending_check", heat: 20 }
      ]
    },
    offer: {
      speaker: "林晚",
      text: "她想了想，声音几乎贴着你的唇：「一个真实的夜晚。不是表演。」",
      mood: "normal",
      choices: [
        { label: "我接住。", next: "ending_check", heat: 24 },
        { label: "那我们慢慢来。", next: "patient", heat: 12 }
      ]
    },
    patient: {
      speaker: "林晚",
      text: "她眼神柔下来：「你愿意等，反而让我想快一点。」",
      mood: "smile",
      choices: [
        { label: "那就按你的节奏。", next: "ending_check", heat: 20 },
        { label: "牵她去露台吹风。", next: "ending_check", heat: 16 }
      ]
    },
    where: {
      speaker: "林晚",
      text: "「去露台。风大一点，人少一点。」她反握住你。",
      mood: "smile",
      choices: [
        { label: "一起去。", next: "ending_check", heat: 18 }
      ]
    },
    name: {
      speaker: "林晚",
      text: "「林晚。」她靠近，「记住这个名字。等下你可能会喊出来。」",
      mood: "shy",
      choices: [
        { label: "我会记住。", next: "ending_check", heat: 22 }
      ]
    },
    dance: {
      speaker: "林晚",
      text: "慢舞里，她的手滑到你后背。「别只是跳舞。」",
      mood: "smile",
      choices: [
        { label: "把她拉近。", next: "ending_check", heat: 24 }
      ]
    }
  };

  function setHeat(next) {
    heat = Math.max(0, Math.min(100, next));
    heatBar.style.width = heat + "%";
    heatValue.textContent = String(heat);
  }

  function setMood(mood) {
    if (!face) return;
    face.classList.remove("is-smile", "is-shy");
    if (mood === "smile") face.classList.add("is-smile");
    if (mood === "shy") face.classList.add("is-shy");
  }

  function showEnding() {
    choicesEl.innerHTML = "";
    endingEl.classList.remove("is-hidden");

    var title;
    var text;
    if (heat >= 80) {
      title = "炽热结局";
      text = "夜色把你们关在同一个呼吸里。林晚的指尖停在你衣领，声音又软又烫：「今晚……别走。」心动值 " + heat + "。";
      setMood("shy");
    } else if (heat >= 50) {
      title = "暧昧结局";
      text = "你们交换了一个刚好越过边界的拥抱。她在你耳边说：「下次，我想更近。」心动值 " + heat + "。";
      setMood("smile");
    } else {
      title = "余温结局";
      text = "夜还很长，但你们选择把火留在下一次。她碰了碰杯：「记得回来。」心动值 " + heat + "。";
      setMood("normal");
    }

    endingTitle.textContent = title;
    endingText.textContent = text;
    speakerEl.textContent = "结局";
    dialogueEl.textContent = "故事在此收束。你可以重新开始，换一种靠近她的方式。";
  }

  function render(id) {
    if (id === "ending_check") {
      showEnding();
      return;
    }

    var node = STORY[id];
    if (!node) return;

    nodeId = id;
    endingEl.classList.add("is-hidden");
    speakerEl.textContent = node.speaker;
    dialogueEl.textContent = node.text;
    setMood(node.mood || "normal");

    choicesEl.innerHTML = "";
    node.choices.forEach(function (choice) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = choice.label;
      btn.addEventListener("click", function () {
        setHeat(heat + (choice.heat || 0));
        render(choice.next);
      });
      choicesEl.appendChild(btn);
    });
  }

  function unlock() {
    try {
      localStorage.setItem("velvet-age-ok", "1");
    } catch (e) {}
    ageGate.style.display = "none";
    app.hidden = false;
    app.classList.remove("is-locked");
    render("start");
  }

  function restart() {
    setHeat(0);
    render("start");
  }

  ageEnter.addEventListener("click", unlock);
  restartBtn.addEventListener("click", restart);

  try {
    if (localStorage.getItem("velvet-age-ok") === "1") {
      unlock();
    } else {
      app.hidden = false;
    }
  } catch (e) {
    app.hidden = false;
  }

  setHeat(0);
})();
