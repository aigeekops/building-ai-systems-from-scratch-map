"use strict";

const comparisons = {
  2: ["K₂ = [0, 2]", "K₂ = [0, 0]", "[-1, 2]", "[-1, 0]", 1],
  3: ["步长 0.1", "步长 1.5", "rate = 0.1", "rate = 1.5", 2],
  4: ["s = 3", "s = 4", "s = 3", "s = 4", 2],
  5: ["权重 2", "权重 1", "second_weight = 2", "second_weight = 1", 2],
  6: ["因果掩码", "关闭掩码", "mask_future = True", "mask_future = False", 1],
  7: ["投影 4 维", "投影 8 维", "projection_width = 4", "projection_width = 8", 2],
  8: ["原语料", "增加 4 个词", "extra_examples = 0", "extra_examples = 4", 0],
  9: ["1 条学习样本", "3 条学习样本", "study_examples = 1", "study_examples = 3", 2],
  10: ["原向量", "向量翻倍", "scale = 1", "scale = 2", 2],
  11: ["去重", "保留重复", "deduplicate = True", "deduplicate = False", 2],
  12: ["秩 1", "秩 2", "rank = 1", "rank = 2", 2],
  13: ["间隔 0.3", "间隔 1.3", "policy_gap = 0.3", "policy_gap = 1.3", 1],
  14: ["权重 2", "权重 4", "weights = [2, 0]", "weights = [4, 0]", 2],
  15: ["生成两字", "生成三字", 'continuation = "吃饭"', 'continuation = "吃饭了"', 2],
  16: ["首包前超时", "已输出后断流", 'timeout_at = "before_text"', 'timeout_at = "after_text"', 2],
  17: ["字符串 false", "布尔 false", '"needs_human": "false"', '"needs_human": false', 1],
  18: ["原始点积", "余弦相似度", 'metric = "dot"', 'metric = "cosine"', 3],
  19: ["只数词项", "启用重排", "rerank = False", "rerank = True", 2],
  20: ["提议读取", "提议修改", 'proposed_tool = "lookup"', 'proposed_tool = "modify"', 3],
  21: ["读者", "访客", 'role = "reader"', 'role = "guest"', 2],
  22: ["字符串 ID", "数字 ID", 'doc_id = "D1"', "doc_id = 42", 3],
  23: ["原计数函数", "修正零条结果", "max(1, count)", "max(0, count)", 2],
  24: ["报告在工作区内", "报告在工作区外", 'target = "/workspace/report.txt"', 'target = "/shared/report.txt"', 1],
  25: ["直接结束", "反馈后继续", "retry_on_invalid = False", "retry_on_invalid = True", 2],
  26: ["存在写入冲突", "输出文件分开", 'index_file = "index.json"', 'index_file = "lookup.json"', 1],
  27: ["5 条用例", "100 条用例", "total = 5", "total = 100", 2],
  28: ["引用 D1", "引用 D0", 'source = "D1"', 'source = "D0"', 2],
  29: ["主模型超时", "主模型正常", "first_timeout = True", "first_timeout = False", 2],
  30: ["待复核", "复核通过", "reviewed = False", "reviewed = True", 2],
};
const presets = {
  1: {
    cases: [
      {name: "正常回复"},
      {name: "空回复", change: [
        'response = {"choices": [{"message": {"content": "GIL 是全局解释器锁。"}}]}',
        'response = {"choices": []}',
      ]},
      {name: "超时", record: true},
    ],
    steps: ["发出请求", "查看响应", "校验回复"],
    explain: [
      ["把消息放进 POST 请求", "展开 messages，能看到用户消息的角色和内容。客户端把 ChatRequest 转成 JSON，再交给 httpx。"],
      ["先看响应状态和 JSON", "MockTransport 返回课程用例准备的响应。展开 choices，查看列表中实际有几项。"],
      ["HTTP 200 之后，还要校验 JSON", "客户端在读取正文前调用 ChatResponse.model_validate。列表为空时，响应校验会先报错。"],
    ],
  },
};
for (const [number, [normal, alternate, from, to, at]] of Object.entries(comparisons)) {
  const code = window.COURSE_LESSONS[number]?.online?.code;
  if (code?.includes(from)) {
    presets[number] = {at, cases: [{name: normal}, {name: alternate, change: [from, to]}]};
  }
}

const labDrafts = new Map();
const embeddingInputs = {token: 1, position: 1};
const idleOutput = "点「运行」执行编辑器里的 Python。";
let runner;

function pythonSeed() {
  let code = lesson.online.code;
  const replacement = presets[week]?.cases[scene]?.change;
  if (replacement) code = code.replace(...replacement);
  if (week === 2) {
    const {token, position} = embeddingInputs;
    code = code.replace('word = "我"', "word = " + JSON.stringify(lesson.demo.embedding.tokens[token]));
    code = code.replace("position = 1", "position = " + position);
  }
  return code;
}

function pythonDraft() {
  const key = week === 2
    ? [week, scene, embeddingInputs.token, embeddingInputs.position].join("/")
    : week + "/" + scene;
  if (!labDrafts.has(key)) labDrafts.set(key, {code: pythonSeed(), state: "ready", status: "浏览器 Python", output: idleOutput});
  return labDrafts.get(key);
}

function updatePython(update) {
  const draft = pythonDraft();
  Object.assign(draft, update);
  if (update.state === "loading" || update.state === "empty" || update.state === "stopped") draft.output = "";
  renderPythonStatus();
  if (update.state === "empty") $("python-code").focus();
}

function renderPythonStatus() {
  const draft = pythonDraft();
  const busy = draft.state === "loading" || draft.state === "running";
  $("output").dataset.state = draft.state;
  $("output-status").textContent = draft.status;
  $("console").textContent = draft.output || "";
  $("run").disabled = $("reset-code").disabled = $("python-code").readOnly = busy;
  $("stop-code").hidden = !busy;
}

function cancelLab() {
  runner?.stop();
}

function prepareLab() {
  const isPython = mode === "python";
  $("lab-title").textContent = isPython ? "在线代码" : "课程运行记录";
  $("python-mode").hidden = !lesson.online;
  $("record-mode").hidden = !recordings().length;
  $("python-mode").setAttribute("aria-pressed", String(isPython));
  $("record-mode").setAttribute("aria-pressed", String(!isPython));
  const selector = $("record-select");
  selector.hidden = isPython || recordings().length < 2;
  if (!selector.hidden) {
    selector.replaceChildren(...recordings().map((report, index) => {
      const option = node("option", report.title);
      option.value = index;
      return option;
    }));
    selector.value = recordIndex;
  }
  $("editor").hidden = !isPython;
  $("code").hidden = isPython;
  $("run").disabled = false;
  $("reset-code").hidden = !isPython;
  $("stop-code").hidden = true;
  $("recover").hidden = true;
  $("run").textContent = isPython ? "▶ 运行" : "▶ 回放";
  $("run").title = isPython ? "运行编辑器里的 Python（Ctrl 或 ⌘ + Enter）" : "按记录里的顺序回放";
  if (isPython) {
    $("file").textContent = "week-" + String(week).padStart(2, "0") + ".py";
    $("file").title = lesson.online.title;
    $("python-code").value = pythonDraft().code;
    $("python-code").scrollTop = 0;
    renderPythonStatus();
    renderGutter();
  } else {
    const report = recording();
    $("file").textContent = report.excerpt?.file || report.file;
    $("file").title = report.source;
    renderRecording();
  }
}

function renderGutter() {
  if (mode !== "python") return;
  const editor = $("python-code");
  const gutter = $("line-gutter");
  const visible = editor.value === pythonSeed();
  const anchor = week === 1 ? [1, 3, 5][step] : week === 2 ? [12, 22][step] : week === 3 && step > 0 ? 9 : 0;
  const rows = Math.min(600, editor.value.split("\n").length);
  const lines = [];
  for (let line = 1; line <= rows; line++) {
    lines.push(node("span", line, visible && line === anchor ? "active" : undefined));
  }
  gutter.replaceChildren(...lines);
  gutter.scrollTop = editor.scrollTop;
}

function renderRecording() {
  const report = recording();
  const frame = frames()[step];
  const source = $("code");
  const excerpt = report.excerpt;
  const lines = excerpt?.lines || JSON.stringify(report.data, null, 2).split("\n");
  const firstLine = excerpt?.start || 1;
  const target = week === 1 ? ["client.post", "raise_for_status", "model_validate"][step] :
    "  " + JSON.stringify(frame.key) + ":";
  source.replaceChildren(...lines.map((line, index) => {
    const matches = week === 1 ? line.includes(target) : line.startsWith(target);
    const row = node("span", undefined, "line" + (matches ? " active" : ""));
    const number = node("span", index + firstLine, "ln");
    number.setAttribute("aria-hidden", "true");
    row.append(number, document.createTextNode(line));
    return row;
  }));
  $("output").dataset.state = "record";
  $("output-status").textContent = report.title;
  const fixture = week === 1 && httpCase();
  const output = week !== 1 ? frame.value : step === 0 ? fixture.request :
    step === 1 ? fixture.response || fixture.error : fixture.error || fixture.content;
  $("console").textContent = typeof output === "string" ? output : JSON.stringify(output, null, 2);
  $("recover").hidden = week !== 30 || step >= 2;
  revealCode();
}

function revealCode() {
  if (mode !== "record") return;
  const source = $("code");
  const active = source.querySelector(".active");
  if (!active || !source.clientHeight) return;
  const range = source.getBoundingClientRect();
  const line = active.getBoundingClientRect();
  if (line.bottom > range.bottom || line.top < range.top) {
    source.scrollTop += line.top - range.top - Math.min(36, source.clientHeight / 4);
  }
}

function mountWorkbenchLab() {
  const editor = $("python-code");
  runner = createPythonRunner($("lab"), updatePython);
  $("python-mode").addEventListener("click", () => {
    if (week === 1 && scene === 2) scene = 0;
    selectMode("python");
  });
  $("record-mode").addEventListener("click", () => selectMode("record"));
  $("record-select").addEventListener("change", event => {
    pause();
    recordIndex = Number(event.currentTarget.value);
    step = 0;
    rebuildSteps();
    prepareLab();
    show(false);
  });
  $("run").addEventListener("click", () => {
    if (mode === "python") {
      pause();
      runner.run(editor.value, lesson.online.packages);
    } else if (timer) {
      pause();
    } else {
      step = 0;
      play();
    }
  });
  $("stop-code").addEventListener("click", runner.stop);
  $("reset-code").addEventListener("click", () => {
    editor.value = pythonSeed();
    editor.dispatchEvent(new Event("input"));
    editor.focus();
  });
  editor.addEventListener("input", () => {
    const draft = pythonDraft();
    Object.assign(draft, {code: editor.value, state: "ready", status: "等待运行", output: idleOutput});
    renderGutter();
    renderPythonStatus();
  });
  editor.addEventListener("scroll", () => {
    $("line-gutter").scrollTop = editor.scrollTop;
  });
  editor.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      $("run").click();
    }
  });
  $("recover").addEventListener("click", () => changeStep(2));
}
