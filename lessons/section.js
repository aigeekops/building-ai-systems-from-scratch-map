"use strict";

function createLessonSection(topic, {heading, showFigure, startLink, notebookLink}) {
  function element(tag, text) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    return item;
  }

  const section = document.createElement("section");
  if (topic.id) section.id = topic.id;
  section.append(element(heading, topic.title));
  if (topic.startAt && startLink) {
    const start = element("p", "第一次读这课，可以先 ");
    start.append(startLink(topic.startAt), "。");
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
      details.append(code);
      if (notebookLink) details.append(notebookLink(topic.notebook));
    }
    section.append(details);
  }
  return section;
}
