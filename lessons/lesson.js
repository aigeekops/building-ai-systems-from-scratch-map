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

const weeks = Object.keys(window.COURSE_LESSONS).map(Number);
const requested = Number(new URLSearchParams(location.search).get("week"));
const week = weeks.includes(requested) ? requested : weeks[0];
const lesson = window.COURSE_LESSONS[week];
document.title = `第 ${week} 周 · ${lesson.title}`;
get("back").href = `../#w${week}`;
get("week").textContent = `第 ${week} 周`;
get("title").textContent = lesson.title;
get("intro").textContent = lesson.intro;

for (const topic of lesson.sections) {
  const section = document.createElement("section");
  section.append(element("h2", topic.title), ...topic.body.map((text) => element("p", text)));
  if (topic.formula) {
    const pre = document.createElement("pre");
    pre.append(element("code", topic.formula));
    section.append(pre);
  }
  get("reading").append(section);
}

get("question").textContent = lesson.check.question;
get("answer").textContent = lesson.check.answer;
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
  get("practice-purpose").textContent = lesson.practice;
  get("practice-links").append(link("查看 GitHub 练习", lesson.lab.preview),
    link("下载 ZIP · GitHub", lesson.lab.download));
}
const index = weeks.indexOf(week);
for (const [offset, action] of [[-1, "上一周"], [1, "下一周"]]) {
  const target = weeks[index + offset];
  if (target) get("adjacent").append(link(`${action}　${window.COURSE_LESSONS[target].title}`, `?week=${target}`));
  else if (offset === -1) get("adjacent").append(link("第 9 周　Mini GPT", "../#w9"));
}

const steps = lesson.demo.steps;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
get("demo-title").textContent = lesson.demo.title;
let position = 0;
let timer = null;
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
  const x0 = 60;
  const y0 = 195;
  const scale = normalized ? 145 : 54;
  canvas.clearRect(0, 0, vectorCanvas.width, vectorCanvas.height);
  canvas.lineWidth = 2;
  canvas.strokeStyle = "#7690aa";
  canvas.beginPath();
  canvas.moveTo(x0, 15);
  canvas.lineTo(x0, y0);
  canvas.lineTo(455, y0);
  canvas.stroke();
  for (const [label, x, y, color, dash] of [
    ["B", normalized ? 1 : 2, 0, "#92e1b9", []],
    ["A", normalized ? 0.8 : 4, normalized ? 0.6 : 3, "#abe2ff", []],
    ["q", 1, 0, "#ffd392", [4, 8]],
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

if (lesson.animation) get("extra").append(link("打开量化的详细动画", "../" + lesson.animation.path));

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
