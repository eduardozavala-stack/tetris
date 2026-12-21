export function localMinute(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60 + date.getMilliseconds() / 60000;
}

export function followLocalClock(update, page = document, view = window) {
  function refresh() {
    if (!page.hidden) update(localMinute());
  }

  view.setInterval(refresh, 1000);
  view.addEventListener('focus', refresh);
  page.addEventListener('visibilitychange', refresh);
  refresh();
}
