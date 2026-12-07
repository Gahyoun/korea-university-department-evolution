(() => {
  const byId = id => document.getElementById(id);
  const field = byId('field'), scenario = byId('scenario'), sample = byId('sample');
  const level = byId('level'), metric = byId('metric');
  const panels = ['correlation', 'models', 'coefficients'];
  const cache = new Map();
  let revision = 0;
  async function render() {
    const ticket = ++revision;
    const key = scenario.value + '-' + field.selectedIndex;
    try {
      if (!cache.has(key)) {
        const response = await fetch('views/' + key + '.json');
        if (!response.ok) throw new Error(String(response.status));
        cache.set(key, await response.json());
      }
      if (ticket !== revision) return;
      const data = cache.get(key)[sample.value];
      const comparison = data.matrix[level.value];
      byId('summary').textContent = comparison.summary;
      byId('correlation').innerHTML = comparison[metric.value];
      byId('models').innerHTML = data.models;
      byId('coefficients').innerHTML = data.coefficients;
      byId('matrix-note').textContent = comparison.note;
    } catch {
      if (ticket !== revision) return;
      for (const id of panels) byId(id).replaceChildren();
      byId('summary').textContent = '선택한 표를 불러오지 못했습니다. 다시 시도하거나 아래 CSV를 이용해 주세요.';
      byId('matrix-note').textContent = '';
      const retry = document.createElement('button');
      retry.type = 'button'; retry.textContent = '다시 불러오기'; retry.onclick = render;
      byId('summary').append(' ', retry);
    }
  }
  for (const group of document.querySelectorAll('.controls')) group.hidden = false;
  for (const control of [field, scenario, sample, level, metric]) control.addEventListener('change', render);
})();
