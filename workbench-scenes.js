"use strict";

function dataPanel(values) {
  const panel = node("dl", undefined, "signal-data");
  for (const [label, value, tone] of values) {
    const datum = node("div", undefined, "datum");
    if (tone) datum.dataset.tone = tone;
    datum.append(node("dt", label), Array.isArray(value) ? ranking(value) : tensorValue(value, label));
    panel.append(datum);
  }
  return panel;
}

function ranking(scores) {
  const list = node("dd", undefined, "ranking");
  for (const [id, score] of scores) {
    const row = node("span", undefined, "rank-row");
    const bar = node("meter");
    bar.max = scores[0][1];
    bar.value = score;
    bar.setAttribute("aria-hidden", "true");
    row.append(node("span", id[0]), bar, node("span", score.toFixed(2)));
    row.title = id;
    list.append(row);
  }
  return list;
}

function renderScene(animate) {
  const area = $("scene");
  area.replaceChildren();
  if (week === 1) area.append(httpInspector(animate));
  else if (week === 30) area.append(deliveryInspector());
  else if (mode === "record") area.append(recordScene());
  else if (week === 2) area.append(step === 0 ? embeddingInspector() : transformerInspector());
  else if (week === 3) area.append(regressionInspector());
  else if (week === 18) area.append(vectorInspector());
  else area.append(dataPanel(sceneValues()));
}

function sceneValues() {
  if (week === 2 && scene === 1 && step === 1) {
    return [["第二个键", "[0, 0]"], ["「我」行注意力份额", "[0.67, 0.33]", "accent"]];
  }
  return lesson.steps[step].cells;
}

function jsonField(key, value, path, selected) {
  const title = node("span", /^\d+$/.test(key) ? "[" + key + "]" : '"' + key + '"', "key");
  const current = path === selected;
  if (value && typeof value === "object" && Object.keys(value).length) {
    const group = node("details");
    group.open = true;
    const label = Array.isArray(value) ? "  Array(" + value.length + ")" : "  {…}";
    const header = node("summary");
    header.append(title, document.createTextNode(label));
    const children = node("div");
    for (const [name, child] of Object.entries(value)) {
      children.append(jsonField(name, child, path + "." + name, selected));
    }
    group.append(header, children);
    return group;
  }
  const field = node("div", undefined, current ? "selected-field" : undefined);
  field.append(title, document.createTextNode(": "), node("span", JSON.stringify(value), "value"));
  return field;
}

function wirePane(label, status, data, selected, active, bad) {
  const pane = node("section", undefined, "wire-pane");
  pane.dataset.current = String(active);
  const head = node("div", undefined, "wire-head");
  const code = node("code", status);
  if (bad) code.dataset.tone = "bad";
  head.append(node("span", label), code);
  const body = node("div", undefined, "json-root");
  if (data) {
    body.append(node("div", "{"));
    for (const [key, value] of Object.entries(data)) body.append(jsonField(key, value, key, selected));
    body.append(node("div", "}"));
  } else {
    body.append(node("p", bad ? "请求超时" : (step === 0 ? "等待响应" : "等待样例回放")));
  }
  pane.append(head, body);
  return pane;
}

function httpCase() {
  return recordings()[0].data[["normal", "empty", "timeout"][scene]];
}

function httpInspector(animate) {
  const stage = node("div", undefined, "http-view");
  const fixture = httpCase();
  const sent = step > 0;
  const response = sent && fixture.response;
  const timedOut = sent && fixture.error?.type === "TimeoutException";
  const valid = response && step === 2 && !fixture.error;
  const invalid = response && step === 2 && fixture.error;
  const lane = node("div", undefined, "http-lane");
  lane.dataset.event = step === 0 ? "request" : (step === 1 && response ? "response" : "validation");
  lane.append(node("span", "Python 客户端"), node("div", undefined, animate ? "http-wire travel" : "http-wire"), node("span", "MockTransport"));
  const panes = node("div", undefined, "http-panels");
  panes.append(
    wirePane("请求", fixture.request.method + " " + fixture.request.path, fixture.request.body, step === 0 ? "messages.0.content" : null, step === 0, false),
    wirePane("响应", response ? response.status + " OK" : (timedOut ? fixture.error.type : "等待响应"),
      response?.body, valid ? "choices.0.message.content" : (invalid ? "choices" : null), sent, timedOut)
  );
  const output = node("div", undefined, "validation");
  output.dataset.tone = valid ? "ok" : (invalid || timedOut ? "bad" : "");
  const failure = fixture.error?.fields?.[0];
  const detail = valid ? "✓ choices[0].message.content" :
    timedOut ? "请求超时 · 校验未执行" :
    invalid ? "× " + fixture.error.type + " · " + failure.loc.join(".") + " 最少 " +
      failure.context.min_length + " 项，实际 " + failure.context.actual_length + " 项" : "等待 ChatResponse 校验";
  output.append(node("span", "客户端"), node("span", detail));
  stage.append(lane, panes, output);
  return stage;
}

function vectorInspector() {
  const view = node("div", undefined, "vector-view");
  const chart = node("canvas");
  chart.width = 440;
  chart.height = 256;
  const normalized = step === 2 || (step === 3 && scene === 1);
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", normalized ? "单位向量 A=(0.8,0.6)，B 与 q 均为 (1,0)" : "查询 q=(1,0)、候选 A=(4,3)、候选 B=(2,0)");
  plotVectors(chart, normalized);
  const scores = rankedVectors();
  const values = step < 3 ? lesson.steps[step].cells :
    [["排序", scores], ["首选候选", scores[0][0], "accent"]];
  view.append(chart, dataPanel(values));
  return view;
}

function rankedVectors() {
  const metric = scene === 1 ? "cosine" : "dot";
  const values = recordings()[0].data.vectors;
  return [["A / D2", values.A[metric]], ["B / D1", values.B[metric]]].sort((a, b) => b[1] - a[1]);
}

function plotVectors(chart, normalized) {
  const ctx = chart.getContext("2d");
  const x = 48, y = 201, scale = normalized ? 127 : 42, top = 26, right = 416;
  function line(x1, y1, x2, y2, stroke = "#293950", width = 1, dash = []) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function text(value, left, baseline, color = "#aebbd0") {
    ctx.fillStyle = color;
    ctx.font = "15px ui-monospace, monospace";
    ctx.fillText(value, left, baseline);
  }
  for (const value of (normalized ? [.5, 1] : [1, 2, 3, 4])) {
    line(x + value * scale, top, x + value * scale, y);
    line(x, y - value * scale, right, y - value * scale);
    text(String(value), x + value * scale - 4, y + 22);
    text(String(value), 16, y - value * scale + 5);
  }
  line(x, y, right, y, "#617697");
  line(x, top, x, y, "#617697");
  text("0", 27, y + 20);
  if (normalized) {
    ctx.strokeStyle = "#62739a";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, scale, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function arrow(dx, dy, color, label, labelTop) {
    const tipX = x + dx * scale, tipY = y - dy * scale;
    const angle = Math.atan2(tipY - y, tipX - x);
    line(x, y, tipX, tipY, color, 3);
    for (const offset of [-.5, .5]) line(tipX, tipY, tipX - 10 * Math.cos(angle + offset), tipY - 10 * Math.sin(angle + offset), color, 2);
    text(label, tipX + 9, tipY + labelTop, color);
  }
  const [ax, ay] = normalized ? [.8, .6] : [4, 3];
  if (step > 0) line(x + ax * scale, y - ay * scale, x + ax * scale, y, "#849cff", 1, [4, 4]);
  arrow(ax, ay, "#a6b9ff", normalized ? "A (.8,.6)" : "A (4,3)", -6);
  arrow(normalized ? 1 : 2, 0, "#8cdbb8", normalized ? "B, q (1,0)" : "B (2,0)", -10);
  if (!normalized) {
    line(x + scale, y - 5, x + scale, y + 5, "#f2bd91", 3);
    text("q (1,0)", x + scale - 21, y - 12, "#f2bd91");
  }
}

function deliveryInspector() {
  const trace = recordings()[0].data;
  const baseline = trace.first_attempt;
  const resume = mode === "record" ? step >= 2 : scene === 1 && step === 2;
  const history = [...baseline.waves.map((wave, index) => ["首次 " + (index + 1), wave, baseline])];
  if (resume) trace.resumed.waves.forEach((wave, index) => history.push(["恢复 " + (index + 1), wave, trace.resumed]));
  const stage = node("div", undefined, "trace-view");
  const scroll = node("div", undefined, "trace-scroll");
  const table = node("table", undefined, "trace-table");
  const headings = node("tr");
  const activeRecord = resume ? trace.resumed : baseline;
  const task = traceTask || (step === 0 ? "route" : (step === 1 ? "draft" : (resume ? "deliver" : "gate")));
  headings.append(node("th", "任务 / 批次"));
  for (const [name] of history) headings.append(node("th", name));
  const head = node("thead");
  head.append(headings);
  const rows = node("tbody");
  for (const job of ["evidence", "route", "draft", "gate", "deliver"]) {
    const row = node("tr");
    const header = node("th");
    header.scope = "row";
    const button = node("button", job);
    button.type = "button";
    button.setAttribute("aria-pressed", String(task === job));
    button.addEventListener("click", () => {
      traceTask = job;
      renderScene(false);
      [...$("scene").querySelectorAll("button")].find(item => item.textContent === job)?.focus({preventScroll: true});
    });
    header.append(button);
    row.append(header);
    for (const [index, [, wave, record]] of history.entries()) {
      const included = wave.includes(job);
      const reveal = mode === "record" || resume || index <= step;
      const failure = record.failed[job];
      row.append(node("td", !included ? "·" : !reveal ? "待回放" : failure ? "失败" : "通过",
        !included || !reveal ? "future" : failure ? "fail" : "pass"));
    }
    rows.append(row);
  }
  table.append(head, rows);
  scroll.append(table);
  const taskEvents = activeRecord.waves.findIndex(wave => wave.includes(task));
  const reached = resume || (taskEvents >= 0 && (mode === "record" || taskEvents <= step));
  const info = activeRecord.failed[task] ? {error: activeRecord.failed[task]} : activeRecord.completed[task];
  const details = reached && info ? JSON.stringify(info) : mode === "record" || step === 2 ? "未执行" : "等待该批次";
  const fields = node("pre", task + "  " + details, "trace-fields");
  stage.append(scroll, fields);
  return stage;
}

function embeddingInspector() {
  const {tokens, vectors, positions} = lesson.demo.embedding;
  const view = node("div", undefined, "embedding-experiment");
  const inputs = node("div", undefined, "embedding-inputs");
  const table = node("table", undefined, "embedding-table");
  const result = node("output");
  const format = values => "[" + values.join(", ") + "]";

  function control(label, key, labels) {
    const field = node("label", label);
    const select = node("select");
    for (const [index, text] of labels.entries()) {
      const option = node("option", text);
      option.value = index;
      select.append(option);
    }
    select.value = embeddingInputs[key];
    select.addEventListener("change", () => {
      pause();
      cancelLab();
      embeddingInputs[key] = Number(select.value);
      updateValues();
      prepareLab();
    });
    field.append(select);
    inputs.append(field);
  }

  control("选字", "token", tokens);
  control("位置（从 0 开始）", "position", positions.map((vector, index) => index + " · " + format(vector)));
  const titles = table.createTHead().insertRow();
  for (const title of ["编号", "文字", "取出的向量"]) {
    const cell = node("th", title);
    cell.scope = "col";
    titles.append(cell);
  }
  const rows = table.createTBody();
  for (const [index, token] of tokens.entries()) {
    const row = rows.insertRow();
    row.append(node("td", index), node("td", token), node("td", format(vectors[index])));
  }
  table.createCaption().textContent = "按编号查嵌入表";

  function updateValues() {
    const {token, position} = embeddingInputs;
    for (const [index, row] of Array.from(rows.rows).entries()) {
      row.setAttribute("aria-current", String(index === token));
    }
    const wordVector = vectors[token];
    const positionVector = positions[position];
    const sum = wordVector.map((value, index) => value + positionVector[index]);
    result.textContent = format(wordVector) + " + " + format(positionVector) + " = " + format(sum);
  }

  const openCode = node("button", "在代码里核对", "button");
  openCode.type = "button";
  openCode.addEventListener("click", focusPython);
  const tryIt = node("p", "把「我」移到位置 0，看看哪一组数字会变。", "embedding-mobile-tip");
  view.append(node("h2", "选一个字，查出它的一行数字"), inputs, table, result, tryIt, openCode);
  result.setAttribute("aria-label", "嵌入向量加上该位置的向量");
  updateValues();
  return view;
}

function transformerInspector() {
  const figure = lesson.sections.find(topic => topic.figure?.hotspots)?.figure;
  if (!figure) return dataPanel(sceneValues());
  const view = node("div", undefined, "vector-view");
  const drawing = node("div", undefined, "transformer-drawing");
  const picture = node("img");
  picture.src = "lessons/" + figure.path;
  picture.width = figure.width;
  picture.height = figure.height;
  picture.alt = figure.alt;
  drawing.append(picture);
  for (const hotspot of figure.hotspots) {
    const [left, top, width, height] = hotspot.box;
    const button = node("button");
    button.type = "button";
    button.setAttribute("aria-label", lesson.steps[hotspot.step].title);
    button.setAttribute("aria-pressed", String(step === hotspot.step));
    Object.assign(button.style, {left: left / figure.width * 100 + "%", top: top / figure.height * 100 + "%",
      width: width / figure.width * 100 + "%", height: height / figure.height * 100 + "%"});
    button.addEventListener("click", () => {
      changeStep(hotspot.step);
      $("scene").querySelector('[aria-pressed="true"]')?.focus({preventScroll: true});
    });
    drawing.append(button);
  }
  view.append(drawing, dataPanel(sceneValues()));
  return view;
}

function recordScene() {
  const report = recording();
  const frame = frames()[step];
  const area = node("div", undefined, "record-scene");
  const heading = node("div", undefined, "record-head");
  const source = node("span", report.title + " · " + report.file);
  source.title = report.source;
  heading.append(node("strong", frame.title), source);
  const payload = node("div", undefined, "json-root");
  payload.append(jsonField(frame.key, frame.value, frame.key));
  area.append(heading, payload);
  return area;
}

function regressionInspector() {
  const chart = node("canvas");
  chart.width = 440;
  chart.height = 256;
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", "两个训练点 (-1,-1)、(1,5)，以及更新前后的预测直线");
  const ctx = chart.getContext("2d");
  const rate = scene === 1 ? 1.5 : .1;
  const x = value => 215 + value * 92;
  const y = value => 202 - value * (rate > 1 && step > 0 ? 11 : 28);
  function line(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x(x1), y(y1));
    ctx.lineTo(x(x2), y(y2));
    ctx.stroke();
  }
  line(-2, 0, 2, 0, "#637595", 1);
  line(0, -2, 0, rate > 1 && step > 0 ? 16 : 6, "#637595", 1);
  line(-1, 0, 1, 0, "#aebbd0", 2);
  if (step > 0) line(-1, -2 * rate, 1, 10 * rate, "#a6b9ff", 3);
  for (const [px, py] of [[-1, -1], [1, 5]]) {
    ctx.beginPath();
    ctx.fillStyle = "#8cdbb8";
    ctx.arc(x(px), y(py), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "13px monospace";
    ctx.fillText("(" + px + "," + py + ")", x(px) + 8, y(py) - 8);
  }
  const panel = node("div", undefined, "vector-view regression-data");
  const after = (((1 - 2 * rate) ** 2 + (10 * rate - 5) ** 2) / 2).toFixed(2);
  const values = step === 2 ? [["更新前误差", "13.00"], ["更新后误差", after, rate > 1 ? "blocked" : "accent"]] : lesson.steps[step].cells;
  panel.append(chart, dataPanel(values));
  return panel;
}

function tensorValue(text, label) {
  let rows;
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed) && parsed.length <= 8 && parsed.every(row => Array.isArray(row) &&
      row.length > 0 && row.length <= 10 && row.every(Number.isFinite))) rows = parsed;
  } catch {}
  if (!rows) return node("dd", text);
  const body = node("dd");
  const table = node("table", undefined, "matrix");
  table.setAttribute("aria-label", label);
  const tbody = node("tbody");
  for (const row of rows) {
    const tr = node("tr");
    for (const value of row) {
      const cell = node("td", value);
      if (value === 0) cell.dataset.zero = "true";
      else if (value > 0 && value <= 1) cell.dataset.weight = "true";
      tr.append(cell);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  body.append(table);
  return body;
}
