"use strict";

const get = (id) => document.getElementById(id);
const element = (tag, value) => {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
};
const link = (text, url) => {
  const node = element("a", text);
  node.href = url;
  return node;
};
const newTab = (text, url) => {
  const node = link(text, url);
  node.target = "_blank";
  node.rel = "noopener";
  node.setAttribute("aria-label", `${text}（在新标签页打开）`);
  return node;
};

const weeks = Object.keys(window.COURSE_LESSONS).map(Number);
const requested = Number(new URLSearchParams(location.search).get("week"));
const week = weeks.includes(requested) ? requested : weeks[0];
const index = weeks.indexOf(week);
const lesson = window.COURSE_LESSONS[week];
const steps = lesson.demo.steps;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const hotspots = [];
const stepButtons = [];
let position = 0;
let timer = null;

document.title = `第 ${week} 周 · ${lesson.title}`;
get("back").href = `../index.html#w${week}`;
get("week").textContent = `第 ${week} 周`;
get("title").textContent = lesson.title;
get("intro").textContent = lesson.intro;
const previousWeek = weeks[index - 1];
if (previousWeek && lesson.handoff) {
  const handoff = get("handoff");
  handoff.append(link(`回看第 ${previousWeek} 周`, `?week=${previousWeek}&read=1`), " ", lesson.handoff);
  handoff.hidden = false;
}
const savedProgress = readCourseProgress();
if (savedProgress.last !== week) writeCourseProgress({...savedProgress, last: week});

function showFigure(data) {
  const figure = document.createElement("figure");
  const art = document.createElement("div");
  art.className = "figure-art";
  const img = document.createElement("img");
  img.src = data.path;
  img.alt = data.alt;
  img.width = data.width;
  img.height = data.height;
  img.decoding = "async";
  img.loading = data.hotspots ? "eager" : "lazy";
  art.append(img);
  for (const {step, box: [left, top, width, height]} of data.hotspots ?? []) {
    const hotspot = document.createElement("button");
    hotspot.type = "button";
    hotspot.className = "figure-hotspot";
    const label = steps[step].shortTitle;
    hotspot.title = label;
    hotspot.setAttribute("aria-label", `看图中${label}的算例`);
    Object.assign(hotspot.style, {
      left: `${100 * left / data.width}%`,
      top: `${100 * top / data.height}%`,
      width: `${100 * width / data.width}%`,
      height: `${100 * height / data.height}%`,
    });
    hotspot.addEventListener("click", () => {
      pause();
      draw(step);
      get("demo-title").scrollIntoView({block: "start", behavior: reduced.matches ? "auto" : "smooth"});
    });
    art.append(hotspot);
    hotspots.push([hotspot, step]);
  }
  const caption = element("figcaption", data.caption);
  caption.append(" ", newTab("放大查看", data.path));
  figure.append(art, caption);
  return figure;
}

lesson.sections.forEach((topic, index) => {
  const first = index === 0;
  const section = document.createElement("section");
  if (topic.id) section.id = topic.id;
  section.append(element(first ? "h2" : "h3", topic.title));
  if (topic.startAt) {
    const start = element("p", "第一次读这课，可以先 ");
    start.append(link("从「我」变成数字开始", `#${topic.startAt}`), "。");
    section.append(start);
  }
  section.append(...topic.body.map((text) => element("p", text)));
  if (topic.example) {
    const pre = element("pre");
    pre.append(element("code", topic.example));
    section.append(pre);
  }

  if (topic.figure?.hotspots) {
    const details = document.createElement("details");
    details.className = "lesson-details";
    details.append(element("summary", "查看完整 Transformer 架构图"), showFigure(topic.figure));
    section.append(details);
  } else if (topic.figure) {
    section.append(showFigure(topic.figure));
  }

  if (topic.formula || topic.notebook) {
    const details = document.createElement("details");
    details.className = "lesson-details";
    details.append(element("summary", topic.notebook ? "查看计算过程和 Notebook 代码" : "查看计算或代码"));
    if (topic.formula) {
      const pre = document.createElement("pre");
      pre.append(element("code", topic.formula));
      details.append(pre);
    }
    if (topic.notebook) {
      const code = document.createElement("pre");
      code.append(element("code", topic.notebook.code));
      details.append(code, newTab(topic.notebook.label, lesson.lab.preview + topic.notebook.fragment));
    }
    section.append(details);
  }
  get(first ? "example" : topic.inPath ? "path" : "reading").append(section);
});
if (get("path").childElementCount) {
  get("lesson-path").hidden = false;
  get("path-jump").hidden = false;
  get("demo-jump").classList.remove("button", "primary");
}

get("question").textContent = lesson.check.question;
get("answer").textContent = lesson.check.answer;
for (const {question, answer} of lesson.extraChecks ?? []) {
  const detail = document.createElement("details");
  detail.className = "self-check";
  detail.append(element("summary", question), element("p", answer));
  get("self-checks").append(detail);
}
if (lesson.sources?.length) {
  get("sources").hidden = false;
  for (const [name, url] of lesson.sources) {
    const item = document.createElement("li");
    item.append(link(name, url));
    get("source-links").append(item);
  }
}
if (lesson.lab) {
  get("practice").hidden = false;
  get("practice-jump").hidden = false;
  get("practice-purpose").textContent = lesson.practice;
  if (lesson.codeFiles?.length) get("practice-links").append(link("读本课代码", "#lesson-code"));
  if (lesson.lab.download) get("practice-links").append(link(lesson.lab.download_label, lesson.lab.download));
  get("practice-links").querySelectorAll("a").forEach((action, index) => {
    action.className = index === 0 ? "button primary" : "button";
  });
}
for (const [offset, action] of [[1, "下一周"], [-1, "上一周"]]) {
  const target = weeks[index + offset];
  if (!target && offset < 0) continue;
  const jump = link("", target ? `?week=${target}&read=1` : "../");
  jump.dataset.direction = offset > 0 ? "next" : "prev";
  if (target) {
    jump.append(element("span", `${action} · 第 ${target} 周`),
      element("strong", window.COURSE_LESSONS[target].title));
  } else {
    jump.append(element("strong", "返回课程地图"));
  }
  get("adjacent").append(jump);
}

get("demo-title").textContent = lesson.demo.title;
let topicLink = null;
if (steps[0].shortTitle) {
  const stage = document.createElement("div");
  stage.className = "stage-picker";
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "选择架构图上的计算阶段");
  steps.forEach((step, stepIndex) => {
    const button = element("button", step.shortTitle);
    button.type = "button";
    button.addEventListener("click", () => { pause(); draw(stepIndex); });
    stage.append(button);
    stepButtons.push(button);
  });
  get("frame").before(stage);
  topicLink = link("看这一步的推导与代码", "#");
  get("extra").append(topicLink);
}
const vectorCanvas = week === 18 ? document.createElement("canvas") : null;
if (vectorCanvas) {
  vectorCanvas.width = 480;
  vectorCanvas.height = 244;
  vectorCanvas.setAttribute("role", "img");
  get("frame-title").after(vectorCanvas);
}

function plotVectors(normalized) {
  vectorCanvas.setAttribute("aria-label", normalized ? "三个单位向量，B 与 q 同向" : "A=(4,3)，B=(2,0)，q=(1,0)");
  const canvas = vectorCanvas.getContext("2d");
  const colors = getComputedStyle(document.documentElement);
  const x0 = 60;
  const y0 = 195;
  const scale = normalized ? 145 : 54;
  canvas.clearRect(0, 0, vectorCanvas.width, vectorCanvas.height);
  canvas.lineWidth = 2;
  canvas.strokeStyle = colors.getPropertyValue("--line-strong");
  canvas.beginPath();
  canvas.moveTo(x0, 15);
  canvas.lineTo(x0, y0);
  canvas.lineTo(455, y0);
  canvas.stroke();
  for (const [label, x, y, color, dash] of [
    ["B", normalized ? 1 : 2, 0, colors.getPropertyValue("--muted"), []],
    ["A", normalized ? 0.8 : 4, normalized ? 0.6 : 3, colors.getPropertyValue("--ink"), []],
    ["q", 1, 0, colors.getPropertyValue("--brand"), [4, 8]],
  ]) {
    const x1 = x0 + scale * x, y1 = y0 - scale * y;
    canvas.strokeStyle = canvas.fillStyle = color;
    canvas.lineWidth = label === "q" ? 3 : 5;
    canvas.setLineDash(dash);
    canvas.beginPath();
    canvas.moveTo(x0, y0);
    canvas.lineTo(x1, y1);
    canvas.stroke();
    canvas.setLineDash([]);
    const angle = Math.atan2(y1 - y0, x1 - x0);
    canvas.beginPath();
    canvas.moveTo(x1, y1);
    canvas.lineTo(x1 - 14 * Math.cos(angle - 0.42), y1 - 14 * Math.sin(angle - 0.42));
    canvas.lineTo(x1 - 14 * Math.cos(angle + 0.42), y1 - 14 * Math.sin(angle + 0.42));
    canvas.fill();
    canvas.font = "24px system-ui";
    canvas.fillText(label, x1 + (label === "B" ? 22 : 8), y1 + (label === "q" ? 31 : -10));
  }
}

function draw(index, motion = true) {
  const before = steps[position];
  position = index;
  const step = steps[position];
  get("frame-title").textContent = step.title;
  get("frame-detail").textContent = step.detail;
  const cells = step.cells.map(([name, value, tone]) => {
    const cell = document.createElement("div");
    if (tone) cell.classList.add(tone);
    cell.append(element("dt", name), element("dd", value));
    return cell;
  });
  get("cells").replaceChildren(...cells);
  get("counter").textContent = `第 ${position + 1} 步，共 ${steps.length} 步`;
  get("previous").disabled = position === 0;
  get("next").disabled = position === steps.length - 1;
  stepButtons.forEach((button, i) => button.setAttribute("aria-current", i === position ? "step" : "false"));
  for (const [button, i] of hotspots) {
    button.setAttribute("aria-pressed", String(i === (step.highlight ?? position)));
  }
  if (topicLink) topicLink.href = `#${step.topic}`;
  if (vectorCanvas) {
    vectorCanvas.hidden = position === steps.length - 1;
    if (!vectorCanvas.hidden) plotVectors(position === 2);
  }
  if (motion && !reduced.matches) {
    cells.forEach((cell, i) => {
      if (step.cells[i][1] !== before.cells[i]?.[1]) {
        cell.animate([{ opacity: 0.55, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
          { duration: 260, fill: "none" });
      }
    });
  }
}

function pause() {
  clearInterval(timer);
  timer = null;
  get("play").setAttribute("aria-pressed", "false");
  get("play").textContent = "播放";
}

get("previous").addEventListener("click", () => { pause(); draw(position - 1); });
get("next").addEventListener("click", () => { pause(); draw(position + 1); });
get("play").addEventListener("click", () => {
  if (timer) { pause(); return; }
  if (position === steps.length - 1) draw(0);
  get("play").setAttribute("aria-pressed", "true");
  get("play").textContent = "暂停";
  timer = setInterval(() => {
    draw(position + 1);
    if (position === steps.length - 1) pause();
  }, 2800);
});
draw(0, false);

if (lesson.animation) {
  const block = document.createElement("section");
  block.className = "lesson-anim";
  const title = element("h2", lesson.animation.title);
  const frame = document.createElement("iframe");
  frame.src = "../" + lesson.animation.path;
  frame.title = lesson.animation.title;
  frame.loading = "lazy";
  frame.style.cssText = "width:100%;height:560px;border:0;border-radius:12px;background:#0b0e14;display:block;margin:10px 0 8px";
  block.append(title, frame, newTab("在新标签页打开", "../" + lesson.animation.path));
  get("extra").append(block);
}

if (week === 27) {
  const label = element("label", "拖动试试样本数");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = "2";
  slider.max = "100";
  slider.value = "5";
  label.htmlFor = slider.id = "sample-size";
  const result = document.createElement("output");
  result.htmlFor = slider.id;
  result.setAttribute("aria-live", "polite");
  const update = () => {
    result.textContent = `${slider.value} 条用例中翻转 1 条，通过率变化 ${(100 / Number(slider.value)).toFixed(1)} 个百分点`;
  };
  slider.addEventListener("input", update);
  get("extra").className = "extra-control";
  get("extra").append(label, slider, result);
  update();
}

if (lesson.codeFiles?.length) {
  const section = document.createElement("section");
  section.id = "lesson-code";
  section.append(element("h2", "本课代码"));
  for (const [kind, label] of [["impl", "实现"], ["test", "测试"], ["example", "示例"]]) {
    const files = lesson.codeFiles.filter((file) => (file.kind || "impl") === kind);
    if (!files.length) continue;
    section.append(element("h3", label));
    files.forEach((file, order) => {
      const details = document.createElement("details");
      details.className = "lesson-details";
      const summary = element("summary", `${file.name} · ${file.note}（${file.lines} 行）`);
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = "展开后加载…";
      pre.append(code);
      details.append(summary, pre);
      let loaded = false;
      const load = () => {
        if (loaded) return;
        loaded = true;
        fetch(file.path)
          .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
          .then((text) => { code.textContent = text; })
          .catch(() => { code.textContent = "代码加载失败（本地用 file:// 打开时无法 fetch），可对照 GitHub 上的同名文件。"; });
      };
      details.addEventListener("toggle", () => { if (details.open) load(); });
      if (kind === "impl" && order === 0) { details.open = true; load(); }
      section.append(details);
    });
  }
  get("reading").append(section);
}

if (lesson.online) mountOnlineLab(lesson.online);
