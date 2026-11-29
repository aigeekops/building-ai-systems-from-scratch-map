"use strict";

const COURSE_PROGRESS_KEY = "lbb-map-progress-v1";

function readCourseProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(COURSE_PROGRESS_KEY) || "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}

function writeCourseProgress(progress) {
  try {
    localStorage.setItem(COURSE_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // 隐私模式或本地预览禁用存储时，仍可正常阅读。
  }
}
