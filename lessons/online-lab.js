"use strict";

const pythonFrameUrl = new URL("python-frame.html?v=1", document.currentScript.src);

function createPythonRunner(container, update) {
  let frame = null;
  let busy = false;
  let timeout;

  function finish(state, status, output = "") {
    clearTimeout(timeout);
    busy = false;
    update({state, status, output});
  }

  function discard() {
    clearTimeout(timeout);
    busy = false;
    frame?.remove();
    frame = null;
  }

  function fail(status, output = status) {
    discard();
    finish("error", status, output);
  }

  window.addEventListener("message", ({source, origin, data}) => {
    if (!busy || !frame || source !== frame.contentWindow || origin !== "null") return;
    if (data?.type === "running") {
      clearTimeout(timeout);
      update({state: "running", status: "正在运行 Python。"});
      timeout = setTimeout(() => fail("运行超过 10 秒，已停止。"), 10000);
    } else if (data?.type === "complete") {
      finish(data.failed ? "error" : "complete",
        data.failed ? "代码出错" : "运行完成",
        String(data.output || "").slice(0, 12500) || "这段代码没有打印内容。可以用 print() 查看结果。");
    } else if (data?.type === "load-error") {
      fail("Python 环境加载失败，可以重新运行。",
        String(data.output || "请检查网络连接。").slice(0, 1000));
    }
  });

  function run(code, packages = []) {
    if (busy) return;
    if (!code.trim()) {
      update({state: "empty", status: "先输入一段 Python 代码。"});
      return;
    }
    busy = true;
    update({state: "loading", status: "正在加载 Python，首次运行需要联网。"});
    timeout = setTimeout(() => fail("加载超时，请检查网络后重新运行。"), 60000);
    const request = {type: "run", code, packages};
    if (frame) {
      frame.contentWindow.postMessage(request, "*");
      return;
    }
    const runner = document.createElement("iframe");
    runner.hidden = true;
    runner.title = "Python 运行容器";
    runner.setAttribute("sandbox", "allow-scripts");
    runner.src = pythonFrameUrl.href;
    runner.addEventListener("load", () => {
      if (frame === runner) runner.contentWindow.postMessage(request, "*");
    }, {once: true});
    frame = runner;
    container.append(runner);
  }

  return {
    run,
    discard,
    stop() {
      if (!busy) return;
      discard();
      finish("stopped", "已停止运行。");
    },
  };
}

function mountOnlineLab(example) {
  const lab = document.getElementById("online");
  const code = document.getElementById("online-code");
  const output = document.getElementById("online-output");
  const status = document.getElementById("online-status");
  const run = document.getElementById("online-run");
  const stop = document.getElementById("online-stop");
  const reset = document.getElementById("online-reset");

  const runner = createPythonRunner(lab, ({state, status: message, output: result}) => {
    const busy = state === "loading" || state === "running";
    status.textContent = message;
    if (state !== "running") output.textContent = result || "";
    run.disabled = reset.disabled = code.readOnly = busy;
    stop.disabled = !busy;
    if (state === "empty") code.focus();
  });

  lab.hidden = false;
  document.getElementById("online-jump").hidden = false;
  document.getElementById("online-title").textContent = example.title;
  document.getElementById("online-task").textContent = example.task;
  code.value = example.code;

  const start = () => runner.run(code.value, example.packages);
  run.addEventListener("click", start);
  stop.addEventListener("click", runner.stop);
  reset.addEventListener("click", () => {
    code.value = example.code;
    output.textContent = "运行代码后，结果会显示在这里。";
    status.textContent = "已恢复示例。";
    code.focus();
  });
  code.addEventListener("keydown", event => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      start();
    }
  });

  if (location.hash === "#online") lab.scrollIntoView();
}
