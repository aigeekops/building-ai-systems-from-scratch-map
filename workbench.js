"use strict";

const $ = id => document.getElementById(id);
const course = {
  modules: MODULES.map(module => ({
    name: module.name,
    weeks: WEEKS.filter(entry => entry.m === module.id && window.COURSE_LESSONS[entry.w]).map(entry => entry.w),
  })),
  weeks: Object.fromEntries(WEEKS.filter(entry => window.COURSE_LESSONS[entry.w]).map(entry => {
    const lesson = window.COURSE_LESSONS[entry.w];
    const unit = UNITS.find(unit => unit.no === entry.u);
    return [entry.w, {
      ...lesson,
      theme: entry.t,
      deliverable: entry.ac,
      checks: entry.detail?.checks || [entry.proof],
      posts: entry.p || [],
      steps: lesson.demo.steps,
      unitAnimation: unit?.anim,
    }];
  })),
};
const stored = readCourseProgress();
const saved = stored.workbench || {};
let track = TRACKS.some(item => item.id === stored.track) ? stored.track : "all";

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}


const mobile = matchMedia("(max-width: 1000px)");
const layout = $("layout");
const splitter = $("lab-splitter");
const codeSplitter = $("code-splitter");
const tourSteps = [
  ["选一周", "按模块浏览课程。电脑上用左上角按钮收起或展开目录。", "directory", ".directory"],
  ["读课件和做实验", "在主画布切换「课件」和「实验」。读完一步可直接用同一组数据验证。", "stage", ".stage"],
  ["对照代码与输出", "底部左边是代码，右边是终端。拖分隔线调整大小，点「全屏」可以专心看代码。", "lab", ".lab"],
  ["做完后核对", "用右侧「讲解」想清原因，再到「验收」核对证据。「资料」里可以找 Notebook 和源码。", "guide", ".inspector"],
];
let directoryClosed = Boolean(saved?.directoryClosed);
let dockRatio = Number.isFinite(saved?.dockRatio) ? saved.dockRatio : null;
let editorRatio = Number.isFinite(saved?.editorRatio) ? saved.editorRatio : 2 / 3;
let tourSeen = Boolean(saved?.tourSeen);
let tourIndex = 0;
let week, lesson, mode, step, scene, recordIndex, traceTask, guide, timer;
let stageView = "experiment";

function save() {
  const progress = readCourseProgress();
  const previous = progress.workbench || {};
  writeCourseProgress({...progress, last: week, track, workbench: {
    ...previous,
    visits: {...previous.visits, [week]: {step, scene, mode}},
    directoryClosed, dockRatio, editorRatio, tourSeen,
  }});
}

function completedWeeks() {
  const done = readCourseProgress().done;
  return new Set(Array.isArray(done) ? done.filter(number => Boolean(course.weeks[number])) : []);
}

function refreshProgress() {
  const done = completedWeeks();
  $("overall").value = done.size;
  $("overall-text").textContent = "已学完 " + done.size + " / " + $("overall").max + " 周";
  const numbers = routeWeeks();
  const current = numbers.indexOf(week);
  $("previous-week").disabled = current <= 0;
  $("next-week").disabled = current < 0 || current >= numbers.length - 1;
  $("reset-progress").hidden = !(done.size || Object.keys(readCourseProgress().checks || {}).length);
  for (const button of $("modules").querySelectorAll(".week")) {
    const number = Number(button.dataset.week);
    button.setAttribute("aria-current", String(number === week));
    button.querySelector(".done").textContent = done.has(number) ? "✓" : "";
  }
}

function setPanel(panel) {
  if (panel !== "stage" && layout.dataset.fullscreen === "reading") fullscreenReading(false);
  layout.dataset.panel = panel;
  for (const button of document.querySelectorAll(".mobile-nav button")) {
    button.setAttribute("aria-pressed", String(button.dataset.panel === panel));
  }
  if (mobile.matches) scrollTo(0, 0);
}

function showDirectory() {
  layout.dataset.directory = directoryClosed ? "closed" : "open";
  const button = $("toggle-directory");
  const label = directoryClosed ? "展开课程目录" : "收起课程目录";
  button.setAttribute("aria-expanded", String(!directoryClosed));
  button.setAttribute("aria-label", label);
  button.title = label;
}

function dockBounds() {
  const room = Math.max(1, layout.clientHeight - splitter.clientHeight);
  return {room, min: Math.min(166, room * .38), max: room - Math.min(164, room * .38)};
}

function describeDock(height) {
  if (mobile.matches) return;
  const {room, min, max} = dockBounds();
  const percent = value => Math.round(100 * value / room);
  splitter.setAttribute("aria-valuemin", percent(min));
  splitter.setAttribute("aria-valuemax", percent(max));
  splitter.setAttribute("aria-valuenow", percent(height));
  splitter.setAttribute("aria-valuetext", "代码区占 " + percent(height) + "%");
}

function resizeDock(height, remember = true) {
  const {room, min, max} = dockBounds();
  const size = Math.round(Math.max(min, Math.min(max, height)));
  if (remember) dockRatio = size / room;
  layout.style.setProperty("--lab-height", size + "px");
  layout.dataset.resized = "true";
  describeDock(size);
}

function restoreDock() {
  if (mobile.matches || layout.dataset.fullscreen === "code") return;
  const {room} = dockBounds();
  resizeDock((dockRatio ?? .42) * room, false);
}

function sizeEditor(ratio) {
  editorRatio = Math.min(.82, Math.max(.35, ratio));
  const grid = $("lab-grid");
  grid.style.setProperty("--editor-width", editorRatio + "fr");
  grid.style.setProperty("--terminal-width", (1 - editorRatio) + "fr");
  const percentage = Math.round(editorRatio * 100);
  codeSplitter.setAttribute("aria-valuenow", percentage);
  codeSplitter.setAttribute("aria-valuetext", "代码占 " + percentage + "%");
}

function bindDrag(handle, axis, getSize, changeSize) {
  let drag = null;
  const cursorClass = axis === "clientY" ? "dock-dragging" : "dock-dragging-horizontal";
  handle.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    drag = {pointer: event.pointerId, position: event[axis], size: getSize()};
    handle.setPointerCapture(event.pointerId);
    handle.dataset.dragging = "";
    document.body.classList.add(cursorClass);
    handle.focus({preventScroll: true});
    event.preventDefault();
  });
  handle.addEventListener("pointermove", event => {
    if (drag?.pointer === event.pointerId) changeSize(drag.size, event[axis] - drag.position);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    handle.addEventListener(type, event => {
      if (drag?.pointer !== event.pointerId) return;
      drag = null;
      delete handle.dataset.dragging;
      document.body.classList.remove(cursorClass);
      revealCode();
      save();
    });
  }
}

function showTour() {
  const [title, detail, panel, target] = tourSteps[tourIndex];
  $("tour").hidden = false;
  $("tour-count").textContent = "新手指引 " + (tourIndex + 1) + " / " + tourSteps.length;
  $("tour-step").textContent = title;
  $("tour-detail").textContent = detail;
  $("tour-back").hidden = tourIndex === 0;
  $("tour-next").textContent = tourIndex === tourSteps.length - 1 ? "开始学习" : "下一步";
  layout.querySelector("[data-tour-focus]")?.removeAttribute("data-tour-focus");
  layout.querySelector(target).setAttribute("data-tour-focus", "");
  if (mobile.matches) setPanel(panel);
  fitTour();
}

function fitTour() {
  layout.style.setProperty("--tour-height", $("tour").offsetHeight + "px");
  restoreDock();
}

function closeTour() {
  $("tour").hidden = true;
  tourSeen = true;
  layout.querySelector("[data-tour-focus]")?.removeAttribute("data-tour-focus");
  if (mobile.matches) setPanel("stage");
  fitTour();
  $("tour-open").focus({preventScroll: true});
  save();
}

function setFullscreen(view, panel) {
  layout.dataset.fullscreen = view;
  for (const region of document.querySelectorAll(".top, .tour, .mobile-nav, #layout > *")) {
    region.inert = Boolean(panel && region !== panel);
  }
}

function fullscreenCode(open) {
  setFullscreen(open ? "code" : "none", open ? $("lab") : null);
  const button = $("fullscreen-code");
  button.textContent = open ? "退出全屏" : "全屏";
  button.setAttribute("aria-pressed", String(open));
  if (!open) restoreDock();
  revealCode();
  button.focus({preventScroll: true});
}

function makeDirectory() {
  for (const module of course.modules) {
    const group = node("details");
    const header = node("summary");
    const list = node("div", undefined, "weeks");
    const numbers = module.weeks;
    if (!numbers.length) continue;
    const prefix = number => String(number).padStart(2, "0");
    const range = prefix(numbers[0]) + (numbers.length > 1 ? "–" + prefix(numbers.at(-1)) : "");
    header.append(node("span", module.name), node("span", range, "module-range number"));
    for (const number of numbers) {
      const button = node("button", undefined, "week");
      button.type = "button";
      button.dataset.week = number;
      button.append(node("span", prefix(number), "number"), node("span", course.weeks[number].theme), node("span", "", "done"));
      button.addEventListener("click", () => go(number, true));
      list.append(button);
    }
    group.append(header, list);
    $("modules").append(group);
  }
}


function changeStep(index) {
  if (index < 0 || index >= frames().length) return;
  pause();
  step = index;
  traceTask = null;
  show(true);
}

function pause() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "▶ 播放";
  $("play").setAttribute("aria-pressed", "false");
  if (mode === "record") $("run").textContent = "▶ 回放";
}

function play() {
  if (timer) {
    pause();
    return;
  }
  const last = frames().length - 1;
  if (last < 1) return;
  if (step === last) step = 0;
  traceTask = null;
  $("play").textContent = "Ⅱ 暂停";
  $("play").setAttribute("aria-pressed", "true");
  if (mode === "record") $("run").textContent = "Ⅱ 暂停";
  show(true);
  const interval = week === 1 || week === 30 ? 1700 : 2400;
  timer = setInterval(() => {
    step += 1;
    show(true);
    if (step === last) pause();
  }, interval);
}

function resource(label, href) {
  const paragraph = node("p", undefined, "resource");
  if (href) {
    const link = node("a", label);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener";
    paragraph.append(link);
  } else {
    paragraph.textContent = label;
  }
  return paragraph;
}

function fullscreenReading(open) {
  const pane = $("lesson-reading");
  const top = pane.getBoundingClientRect().top;
  const anchor = pane.scrollTop && [...pane.querySelectorAll(".reading-intro, .reading-actions, .reading-body section > *")]
    .find(item => item.getBoundingClientRect().bottom > top);
  const offset = anchor ? anchor.getBoundingClientRect().top - top : 0;

  setFullscreen(open ? "reading" : "none", open ? pane.closest(".workspace") : null);
  const button = $("fullscreen-reading");
  button.textContent = open ? "退出全屏" : "全屏阅读";
  button.setAttribute("aria-pressed", String(open));
  button.focus({preventScroll: true});

  if (anchor) {
    const box = anchor.getBoundingClientRect();
    pane.scrollTop += box.top - pane.getBoundingClientRect().top - Math.max(offset, 1 - box.height);
  }
}

function focusPython() {
  if (layout.dataset.fullscreen === "reading") fullscreenReading(false);
  selectMode("python");
  if (mobile.matches) setPanel("lab");
  $("python-code").focus({preventScroll: true});
}

function showStage() {
  const reading = stageView === "reading";
  if (!reading && layout.dataset.fullscreen === "reading") fullscreenReading(false);
  $("fullscreen-reading").hidden = !reading;
  for (const button of document.querySelectorAll("[data-stage]")) {
    button.setAttribute("aria-pressed", String(button.dataset.stage === stageView));
  }
  $("animation-title").textContent = reading ? "本周课件" : lesson.demo.title;
  $("scene").hidden = reading;
  $("demo-controls").hidden = reading;
  $("condition-bar").hidden = reading || $("cases").childElementCount < 2 || (week === 2 && step !== 1);
  const pane = $("lesson-reading");
  pane.hidden = !reading;
  if (reading && pane.dataset.week !== String(week)) renderReading(pane);
}

function selectStage(view) {
  pause();
  stageView = view;
  if (mobile.matches) setPanel("stage");
  showStage();
}

function renderReading(pane) {
  const body = node("div", undefined, "reading-body");
  const actions = node("div", undefined, "reading-actions");
  const experiment = node("button", "做本周实验", "button primary");
  experiment.type = "button";
  experiment.addEventListener("click", () => {
    selectStage("experiment");
    document.querySelector('[data-stage="experiment"]').focus();
  });
  actions.append(experiment);
  if (lesson.online) {
    const code = node("button", "改代码", "button");
    code.type = "button";
    code.addEventListener("click", focusPython);
    actions.append(code);
  }
  body.append(node("p", lesson.intro, "reading-intro"), actions);
  for (const topic of lesson.sections) {
    const section = createLessonSection(topic, {
      heading: "h2",
      showFigure(data) {
        const figure = node("figure");
        const picture = node("img");
        picture.src = "lessons/" + data.path;
        picture.alt = data.alt;
        picture.width = data.width;
        picture.height = data.height;
        picture.loading = "lazy";
        figure.append(picture, node("figcaption", data.hotspots ? "在「实验」里可点图切换计算步骤。" : data.caption));
        return figure;
      },
    });
    const index = topic.id ? lesson.steps.findIndex(frame => frame.topic === topic.id) : -1;
    if (index >= 0) {
      const inspect = node("button", "在实验中看这一步", "button");
      inspect.type = "button";
      inspect.addEventListener("click", () => {
        selectMode("python");
        selectStage("experiment");
        changeStep(index);
        $("step-picker").children[index].focus({preventScroll: true});
      });
      const action = node("div", undefined, "reading-actions");
      action.append(inspect);
      section.append(action);
    }
    body.append(section);
  }
  pane.replaceChildren(body);
  pane.dataset.week = String(week);
  pane.scrollTop = 0;
}

function renderGuide() {
  const pane = $("guide-content");
  pane.replaceChildren();
  for (const button of document.querySelectorAll("[data-guide]")) {
    button.setAttribute("aria-pressed", String(button.dataset.guide === guide));
  }
  if (guide === "checks") {
    pane.append(node("h2", "核对本周练习"), node("p", "保留" + lesson.deliverable + "。对照下面的结果逐项检查。"));
    const list = node("div", undefined, "check-list");
    const savedChecks = readCourseProgress().checks?.[week];
    const marked = Array.isArray(savedChecks) ? savedChecks.filter(item => lesson.checks.includes(item)) : [];
    const count = node("p", "已核对 " + marked.length + " / " + lesson.checks.length + " 项");
    count.setAttribute("aria-live", "polite");
    for (const item of lesson.checks) {
      const label = node("label");
      const input = node("input");
      input.type = "checkbox";
      input.checked = marked.includes(item);
      input.addEventListener("change", () => {
        const progress = readCourseProgress();
        const values = [...list.querySelectorAll("input")].flatMap((line, i) => line.checked ? [lesson.checks[i]] : []);
        writeCourseProgress({...progress, checks: {...progress.checks, [week]: values}});
        count.textContent = "已核对 " + values.length + " / " + lesson.checks.length + " 项";
        refreshProgress();
      });
      label.append(input, node("span", item));
      list.append(label);
    }
    const completed = completedWeeks();
    const done = node("button", completed.has(week) ? "已学完 ✓" : "标记本周学完", "button");
    done.type = "button";
    done.setAttribute("aria-pressed", String(completed.has(week)));
    done.addEventListener("click", () => {
      const current = completedWeeks();
      if (current.has(week)) current.delete(week);
      else current.add(week);
      writeCourseProgress({...readCourseProgress(), done: [...current].sort((a, b) => a - b)});
      done.textContent = current.has(week) ? "已学完 ✓" : "标记本周学完";
      done.setAttribute("aria-pressed", String(current.has(week)));
      refreshProgress();
    });
    count.className = "save-status";
    done.style.marginTop = "8px";
    pane.append(list, count, done, node("p", "进度保存在当前浏览器。", "save-status"));
  } else if (guide === "resources") {
    pane.append(node("h2", "继续动手与阅读"));
    if (lesson.lab) {
      pane.append(node("h3", "复跑完整练习", "resource-group"));
      if (lesson.lab.download) pane.append(resource("下载 Notebook", lesson.lab.download));
      pane.append(node("p", "本课代码在「讲解」栏底部，展开即可读；仓库入口在左下角。"));
      const detail = node("details", undefined, "study-details");
      detail.append(node("summary", "本机复跑命令"), node("p", lesson.lab.setup), node("pre", lesson.lab.command));
      pane.append(detail);
    }
    const courseReading = node("button", "阅读完整课件", "button");
    courseReading.type = "button";
    courseReading.addEventListener("click", () => {
      selectStage("reading");
      $("lesson-reading").focus({preventScroll: true});
    });
    pane.append(courseReading);
    const reading = [...lesson.posts.filter(post => post.url).map(post => [post.t, post.url]), ...(lesson.sources || [])];
    if (lesson.animation) reading.push([lesson.animation.title, lesson.animation.path]);
    else if (lesson.unitAnimation) reading.push(["打开单元动画", lesson.unitAnimation]);
    if (week === 1) for (const post of INTRO.filter(post => post.article)) reading.push([post.name, post.article]);
    if (reading.length) {
      pane.append(node("h3", "原理阅读", "resource-group"));
      for (const [title, url] of reading) pane.append(resource(title, url));
    }
  } else {
    const frame = frames()[step];
    const part = (mode === "python" || week === 1) ? presets[week]?.explain?.[step] : null;
    const timedOut = week === 1 && scene === 2 && step > 0;
    pane.append(node("h2", timedOut ? "请求在等待响应时超时" : (part?.[0] || frame.title)));
    if (mode === "record" && week !== 1) {
      pane.append(node("p", frame.detail || "当前字段来自 " + recording().file + "。可在画布展开数据，在终端核对完整值。"));
    } else {
      pane.append(node("p", timedOut ? "客户端在发请求时抛出 TimeoutException，流程停在响应校验之前。" : (part?.[1] || frame.detail)));
    }
    const task = node("div", undefined, "prompt");
    const instruction = week === 2 && mode === "python" && step === 0
      ? "先保持「我」不变，把它移到位置 0。查表取出的数和位置向量，哪一组会变？选好后可在代码里核对。"
      : lesson.online?.task || lesson.practice;
    task.append(node("h3", "动手验证"), node("p", instruction));
    pane.append(task);
    const topic = mode === "python" && frame.topic ? lesson.sections.find(item => item.id === frame.topic) : null;
    if (topic) {
      const reading = node("details", undefined, "study-details");
      reading.append(node("summary", "看推导 · " + topic.title), ...topic.body.map(text => node("p", text)));
      pane.append(reading);
    }
    if (week === 18 && (step === 3 || frame.key === "retrieval_hit")) {
      const evidence = recordings()[0].data.retrieval_hit.citations[0];
      const reference = node("details", undefined, "study-details");
      reference.append(node("summary", "核对引用 " + evidence.id + " · " + evidence.title), node("p", evidence.evidence));
      pane.append(reference);
    }
    for (const question of [lesson.check, ...(lesson.extraChecks || [])]) {
      const item = node("details", undefined, "study-details");
      item.append(node("summary", question.question), node("p", question.answer));
      pane.append(item);
    }
    if (lesson.codeFiles?.length) {
      pane.append(node("h3", "本课代码", "resource-group"));
      for (const [kind, label] of [["impl", "实现"], ["test", "测试"], ["example", "示例"]]) {
        const files = lesson.codeFiles.filter((file) => (file.kind || "impl") === kind);
        if (!files.length) continue;
        pane.append(node("h4", label));
        for (const file of files) {
          const item = node("details", undefined, "study-details");
          item.append(node("summary", `${file.name} · ${file.note}（${file.lines} 行）`));
          const pre = node("pre");
          const code = node("code");
          code.textContent = "展开后加载…";
          pre.append(code);
          item.append(pre);
          let loaded = false;
          const load = () => {
            if (loaded) return;
            loaded = true;
            fetch("lessons/" + file.path)
              .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
              .then((text) => { code.textContent = text; })
              .catch(() => { code.textContent = "代码加载失败，请刷新后重试。"; });
          };
          item.addEventListener("toggle", () => { if (item.open) load(); });
          pane.append(item);
        }
      }
    }
  }
}


$("back-step").addEventListener("click", () => changeStep(step - 1));
$("next-step").addEventListener("click", () => changeStep(step + 1));
$("play").addEventListener("click", play);
for (const id of ["scene", "guide-content"]) {
  $(id).addEventListener("click", event => { if (event.target.closest("summary")) pause(); });
}
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
$("previous-week").addEventListener("click", () => moveWeek(-1));
$("next-week").addEventListener("click", () => moveWeek(1));
$("toggle-directory").addEventListener("click", () => {
  directoryClosed = !directoryClosed;
  showDirectory();
  save();
});
$("fullscreen-code").addEventListener("click", () => fullscreenCode(layout.dataset.fullscreen !== "code"));
$("fullscreen-reading").addEventListener("click", () => fullscreenReading(layout.dataset.fullscreen !== "reading"));
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (layout.dataset.fullscreen === "reading") {
    event.preventDefault();
    fullscreenReading(false);
  } else if (layout.dataset.fullscreen === "code") {
    event.preventDefault();
    fullscreenCode(false);
  }
});
bindDrag(splitter, "clientY", () => $("lab").clientHeight, (height, delta) => resizeDock(height - delta));
bindDrag(codeSplitter, "clientX", () => editorRatio, (ratio, delta) => {
  sizeEditor(ratio + delta / Math.max(1, $("lab-grid").clientWidth - codeSplitter.clientWidth));
});
splitter.addEventListener("keydown", event => {
  const height = $("lab").clientHeight;
  const {min, max} = dockBounds();
  const next = {ArrowUp: height + 28, ArrowDown: height - 28, Home: min, End: max}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  resizeDock(next);
  revealCode();
  save();
});
codeSplitter.addEventListener("keydown", event => {
  const next = {ArrowLeft: editorRatio - .04, ArrowRight: editorRatio + .04, Home: .35, End: .82}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  sizeEditor(next);
  save();
});
$("tour-open").addEventListener("click", () => {
  tourIndex = 0;
  showTour();
  $("tour-next").focus({preventScroll: true});
});
$("tour-skip").addEventListener("click", closeTour);
$("tour-back").addEventListener("click", () => { tourIndex -= 1; showTour(); });
$("tour-next").addEventListener("click", () => {
  if (tourIndex === tourSteps.length - 1) closeTour();
  else { tourIndex += 1; showTour(); }
});
addEventListener("resize", fitTour);
for (const button of document.querySelectorAll("[data-guide]")) {
  button.addEventListener("click", () => {
    guide = button.dataset.guide;
    renderGuide();
  });
}
for (const button of document.querySelectorAll("[data-stage]")) {
  button.addEventListener("click", () => selectStage(button.dataset.stage));
}
for (const button of document.querySelectorAll(".mobile-nav button")) {
  button.addEventListener("click", () => setPanel(button.dataset.panel));
}

function go(number, navigate = false, requestedMode) {
  if (!course.weeks[number]) return;
  pause();
  cancelLab();
  week = number;
  lesson = course.weeks[week];
  const visit = readCourseProgress().workbench?.visits?.[week] || {};
  scene = Number.isInteger(visit.scene) && presets[week]?.cases[visit.scene] ? visit.scene : 0;
  recordIndex = 0;
  mode = requestedMode || visit.mode || "python";
  if (mode === "record" && !recordings().length) mode = "python";
  if (!lesson.online) mode = "record";
  if (mode !== "record") mode = "python";
  const limit = frames().length - 1;
  step = Math.max(0, Math.min(Number.isInteger(visit.step) && visit.mode === mode ? visit.step : 0, limit));
  traceTask = null;
  guide = "explain";

  if (navigate) {
    location.hash = "w" + week;
    if (mobile.matches) setPanel("stage");
  }
  if (requestedMode) {
    stageView = "experiment";
    if (mobile.matches) setPanel("lab");
  }
  $("modules").querySelector('[data-week="' + week + '"]').closest("details").open = true;
  $("week-number").textContent = "第 " + week + " 周";
  $("lesson-title").textContent = $("lesson-title").title = lesson.title;
  document.title = "第 " + week + " 周 · " + lesson.title + " · Learn by Building";
  renderPresets();
  rebuildSteps();
  refreshProgress();
  prepareLab();
  show(false);
  restoreDock();

  if (navigate) {
    document.querySelector(".inspector").scrollTop = 0;
    $("lesson-title").focus({preventScroll: true});
  }
}

function recordings() {
  return window.COURSE_RECORDINGS[week] || [];
}

function recording() {
  return recordings()[recordIndex];
}

function frames() {
  if (mode !== "record" || week === 1) return lesson.steps;
  return recording().frames.flatMap(([title, key]) => {
    const value = recording().data[key];
    if (key !== "trace" || !Array.isArray(value) || !value.length) return [{title, key, value}];
    return value.map((event, index) => ({
      title: "事件 " + (index + 1),
      key,
      value: event,
      detail: typeof event === "object" && event !== null ? (event.event || event.stage || event.type) : null,
    }));
  });
}

function rebuildSteps() {
  $("step-picker").replaceChildren(...frames().map((frame, index) => {
    const title = (mode === "python" || week === 1) && presets[week]?.steps?.[index];
    const button = node("button", title || frame.shortTitle || frame.title);
    button.type = "button";
    button.addEventListener("click", () => changeStep(index));
    return button;
  }));
  $("play").hidden = frames().length < 2;
}

function selectMode(next) {
  if (mode === next || (next === "record" && !recordings().length) || (next === "python" && !lesson.online)) return;
  pause();
  cancelLab();
  mode = next;
  recordIndex = 0;
  traceTask = null;
  step = 0;
  renderPresets();
  rebuildSteps();
  prepareLab();
  show(false);
}

function renderPresets() {
  const options = (mode === "python" || week === 1) ? presets[week]?.cases || [] : [];
  $("cases").replaceChildren(...options.map((option, index) => {
    const button = node("button", option.name);
    button.type = "button";
    button.setAttribute("aria-pressed", String(scene === index));
    button.addEventListener("click", () => {
      if (scene === index) return;
      pause();
      cancelLab();
      scene = index;
      step = presets[week].at || 0;
      if (option.record && mode !== "record") {
        selectMode("record");
        return;
      }
      renderPresets();
      prepareLab();
      show(false);
    });
    return button;
  }));
}

function show(animate) {
  const steps = frames();
  for (const [index, button] of [...$("step-picker").children].entries()) {
    button.setAttribute("aria-pressed", String(index === step));
  }
  $("back-step").disabled = step === 0;
  $("next-step").disabled = step === steps.length - 1;
  renderScene(animate);
  showStage();
  if (guide === "explain") renderGuide();
  if (mode === "record") renderRecording();
  else renderGutter();
  save();
}

function moveWeek(direction) {
  const numbers = routeWeeks();
  const current = numbers.indexOf(week);
  if (current >= 0 && numbers[current + direction]) go(numbers[current + direction], true);
}

function routeWeeks() {
  const selected = TRACKS.find(item => item.id === track);
  return (selected?.weeks ?? Object.keys(course.weeks).map(Number)).filter(number => Boolean(course.weeks[number]));
}

function filterDirectory() {
  const numbers = routeWeeks();
  for (const group of $("modules").children) {
    let visible = false;
    for (const button of group.querySelectorAll(".week")) {
      button.hidden = !numbers.includes(Number(button.dataset.week));
      visible ||= !button.hidden;
    }
    group.hidden = !visible;
  }
  $("track-filter").value = track;
}

function readRoute() {
  const match = /^#(?:w|week-)(\d{1,2})(?:\/(online|record))?$/.exec(location.hash);
  return {number: Number(match?.[1]), mode: match?.[2] === "online" ? "python" : match?.[2]};
}

function start() {
  for (const [id, name] of [["all", "全部周"], ...TRACKS.map(item => [item.id, item.name])]) {
    const option = node("option", name);
    option.value = id;
    $("track-filter").append(option);
  }
  mountWorkbenchLab();
  makeDirectory();
  showDirectory();
  sizeEditor(editorRatio);
  $("overall").max = Object.keys(course.weeks).length;
  const {number, mode: requestedMode} = readRoute();
  const initial = course.weeks[number] ? number : (course.weeks[stored.last] ? stored.last : 1);
  if (!routeWeeks().includes(initial)) track = "all";
  filterDirectory();
  go(initial, false, requestedMode);
  if (location.hash === "#weeks") setPanel("directory");
  if (!tourSeen && !requestedMode) showTour();
}

$("track-filter").addEventListener("change", event => {
  track = event.currentTarget.value;
  filterDirectory();
  const weeks = routeWeeks();
  if (!weeks.includes(week)) {
    const done = completedWeeks();
    go(weeks.find(number => !done.has(number)) || weeks[0], true);
  } else {
    refreshProgress();
    save();
  }
});
$("reset-progress").addEventListener("click", () => {
  if (!confirm("清空这个浏览器里的验收勾选与完成进度？")) return;
  writeCourseProgress({...readCourseProgress(), done: [], checks: {}});
  refreshProgress();
  if (guide === "checks") renderGuide();
});
window.addEventListener("hashchange", () => {
  if (location.hash === "#weeks") {
    directoryClosed = false;
    showDirectory();
    setPanel("directory");
    return;
  }
  const route = readRoute();
  if (!course.weeks[route.number] || (route.number === week && !route.mode)) return;
  if (!routeWeeks().includes(route.number)) {
    track = "all";
    filterDirectory();
  }
  go(route.number, false, route.mode);
});
for (const event of ["pageshow", "storage"]) {
  window.addEventListener(event, () => {
    refreshProgress();
    if (guide === "checks") renderGuide();
  });
}
start();
