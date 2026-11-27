/* Anti-clickjacking: if another website tries to show this site inside a frame, break out (or hide the page). */
(function () {
  if (window.top === window.self) return;
  try { window.top.location.href = window.self.location.href; } catch (e) { /* blocked by the browser */ }
  document.documentElement.style.display = 'none';
})();
