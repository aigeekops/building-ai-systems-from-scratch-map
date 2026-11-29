"use strict";

function mountOnlineLab(example) {
  const lab = document.getElementById("online");
  const code = document.getElementById("online-code");
  const output = document.getElementById("online-output");
  const status = document.getElementById("online-status");
  const run = document.getElementById("online-run");
  const stop = document.getElementById("online-stop");
  const reset = document.getElementById("online-reset");
  const frameUrl = new URL("python-frame.html?v=1", location.href);
  let frame = null;
  let timer;

  lab.hidden = false;
  document.getElementById("online-jump").hidden = false;
  document.getElementById("online-title").textContent = example.title;
  document.getElementById("online-task").textContent = example.task;
  code.value = example.code;

  function setBusy(busy) {
    run.disabled = busy;
    reset.disabled = busy;
    stop.disabled = !busy;
    code.readOnly = busy;
  }

  function finish(message, result) {
    clearTimeout(timer);
    status.textContent = message;
    output.textContent = result || "这段代码没有打印内容。可以用 print() 查看结果。";
    setBusy(false);
  }

  function closeRunner(message, result = message) {
    frame?.remove();
    frame = null;
    finish(message, result);
  }

  function start() {
    if (run.disabled) return;
    if (!code.value.trim()) {
      status.textContent = "先输入一段 Python 代码。";
      code.focus();
      return;
    }

    setBusy(true);
    status.textContent = "准备 Python 运行环境，首次运行需要下载。";
    output.textContent = "";
    timer = setTimeout(() => closeRunner("加载超时，请检查网络后重新运行。"), 60000);
    const request = { type: "run", code: code.value, packages: example.packages || [] };
    if (frame) {
      frame.contentWindow.postMessage(request, "*");
      return;
    }

    const runner = document.createElement("iframe");
    runner.hidden = true;
    runner.title = "Python 运行容器";
    runner.setAttribute("sandbox", "allow-scripts");
    runner.src = frameUrl.href;
    runner.addEventListener("load", () => {
      if (frame === runner) runner.contentWindow.postMessage(request, "*");
    }, { once: true });
    frame = runner;
    lab.append(runner);
  }

  window.addEventListener("message", ({ source, origin, data }) => {
    if (!frame || source !== frame.contentWindow || origin !== "null" || !run.disabled) return;
    if (data?.type === "running") {
      clearTimeout(timer);
      status.textContent = "正在运行代码。";
      timer = setTimeout(() => closeRunner("代码运行超过 10 秒，已停止。"), 10000);
    } else if (data?.type === "complete") {
      finish(data.failed ? "代码出错了，可在下面查看提示。" : "运行完成。", String(data.output || "").slice(0, 12500));
    } else if (data?.type === "load-error") {
      closeRunner("Python 环境加载失败，可以重新运行。", String(data.output || "").slice(0, 1000) || "请检查网络连接。");
    }
  });

  run.addEventListener("click", start);
  stop.addEventListener("click", () => closeRunner("已停止运行。"));
  reset.addEventListener("click", () => {
    code.value = example.code;
    output.textContent = "运行代码后，结果会显示在这里。";
    status.textContent = "已恢复示例。";
    code.focus();
  });
  code.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      start();
    }
  });

  if (location.hash === "#online") lab.scrollIntoView();
}
