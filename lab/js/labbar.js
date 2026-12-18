(function () {
  var me = document.currentScript, model = me.getAttribute('data-model'), keys = (me.getAttribute('data-keys') || '').split(',');
  var NAMES = { original: '01 · Original AI Website Builder', wizard: '02 · Guided Wizard', assisted: '03 · AI-Assisted Wizard', conversational: '04 · Conversational Setup' };
  function mount() {
    var bar = document.createElement('div');
    bar.className = 'labbar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Prototype Lab');
    bar.innerHTML = '<a class="labbar__back" href="./">Prototype Lab</a><span class="labbar__name">' + NAMES[model] + '</span><button type="button" class="labbar__reset">Restart</button>';
    bar.querySelector('.labbar__reset').addEventListener('click', function () {
      if (!window.confirm('Restart ' + NAMES[model] + '? Its saved progress in this browser will be deleted.')) return;
      keys.forEach(function (k) { if (k) localStorage.removeItem(k); });
      location.reload();
    });
    document.body.appendChild(bar);
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
