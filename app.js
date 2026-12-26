const canvas = document.getElementById('canvas');
const canvasEmpty = document.getElementById('canvasEmpty');
const blockCount = document.getElementById('blockCount');
const projectName = document.getElementById('projectName');
const inspectorTitle = document.getElementById('inspectorTitle');
const inspectorHint = document.getElementById('inspectorHint');
const inspectorFields = document.getElementById('inspectorFields');
const elementName = document.getElementById('elementName');
const elementNotes = document.getElementById('elementNotes');
const deleteButton = document.getElementById('deleteButton');
const exportStatus = document.getElementById('exportStatus');
const codeModal = document.getElementById('codeModal');
const codeOutput = document.getElementById('codeOutput');

const blockMeta = {
  header: { label: 'HEADER', title: 'Navegación', note: 'Marca, menú y acción principal' },
  hero: { label: 'HERO', title: 'Propuesta principal', note: 'Título, bajada y llamada a la acción' },
  text: { label: 'TEXTO', title: 'Contenido editorial', note: 'Texto de apoyo o explicación' },
  image: { label: 'IMAGEN', title: 'Área visual', note: 'Imagen, video o mockup' },
  cards: { label: 'CARDS', title: 'Beneficios', note: 'Tres ideas o características' },
  form: { label: 'FORMULARIO', title: 'Captura de datos', note: 'Campos y botón de envío' },
  footer: { label: 'FOOTER', title: 'Cierre', note: 'Links, legal y redes sociales' }
};

let nodes = [];
let selectedId = null;
let dragState = null;
let nextId = 1;

function addBlock(type, position) {
  const meta = blockMeta[type];
  const canvasWidth = canvas.clientWidth;
  const defaults = {
    header: [24, 24, canvasWidth - 48],
    hero: [24, 126, canvasWidth - 48],
    text: [24, 332, Math.round(canvasWidth * .55)],
    image: [Math.round(canvasWidth * .61), 332, Math.round(canvasWidth * .34)],
    cards: [24, 540, canvasWidth - 48],
    form: [24, 710, Math.round(canvasWidth * .55)],
    footer: [24, 790, canvasWidth - 48]
  }[type];
  const [left, top, width] = position || defaults;
  const node = { id: nextId++, type, name: meta.title, note: meta.note, left, top, width };
  nodes.push(node);
  render();
  selectNode(node.id);
}

function render() {
  canvas.querySelectorAll('.node').forEach((node) => node.remove());
  nodes.forEach((item) => {
    const meta = blockMeta[item.type];
    const node = document.createElement('article');
    node.className = `node${item.id === selectedId ? ' selected' : ''}`;
    node.dataset.id = item.id;
    node.dataset.type = item.type;
    node.style.left = `${item.left}px`;
    node.style.top = `${item.top}px`;
    node.style.width = `${item.width}px`;
    node.innerHTML = `<span class="node-label">${meta.label}</span><span class="node-title"></span><span class="node-note"></span>`;
    node.querySelector('.node-title').textContent = item.name;
    node.querySelector('.node-note').textContent = item.note;
    node.addEventListener('pointerdown', startDrag);
    node.addEventListener('click', (event) => { event.stopPropagation(); selectNode(item.id); });
    canvas.appendChild(node);
  });
  canvasEmpty.style.display = nodes.length ? 'none' : 'flex';
  blockCount.textContent = `${nodes.length} ${nodes.length === 1 ? 'bloque' : 'bloques'}`;
}

function selectNode(id) {
  selectedId = id;
  const item = nodes.find((node) => node.id === id);
  if (!item) {
    inspectorTitle.textContent = 'Sin selección';
    inspectorHint.textContent = 'Seleccioná un bloque para editar su nombre y sus notas.';
    inspectorFields.hidden = true;
    render();
    return;
  }
  inspectorTitle.textContent = blockMeta[item.type].label;
  inspectorHint.textContent = 'Editá la referencia del bloque para ordenar tu idea.';
  elementName.value = item.name;
  elementNotes.value = item.note;
  inspectorFields.hidden = false;
  render();
}

function updateSelected(field, value) {
  const item = nodes.find((node) => node.id === selectedId);
  if (!item) return;
  item[field] = value;
  render();
}

function startDrag(event) {
  if (event.button !== 0) return;
  const node = event.currentTarget;
  const item = nodes.find((entry) => entry.id === Number(node.dataset.id));
  if (!item) return;
  selectNode(item.id);
  const rect = canvas.getBoundingClientRect();
  dragState = { item, offsetX: event.clientX - rect.left - item.left, offsetY: event.clientY - rect.top - item.top };
  node.classList.add('dragging');
  node.setPointerCapture(event.pointerId);
  node.addEventListener('pointermove', dragMove);
  node.addEventListener('pointerup', endDrag, { once: true });
}

function dragMove(event) {
  if (!dragState) return;
  const rect = canvas.getBoundingClientRect();
  const item = dragState.item;
  item.left = Math.max(12, Math.min(canvas.clientWidth - item.width - 12, event.clientX - rect.left - dragState.offsetX));
  item.top = Math.max(12, Math.min(canvas.clientHeight - 70, event.clientY - rect.top - dragState.offsetY));
  const node = event.currentTarget;
  node.style.left = `${item.left}px`;
  node.style.top = `${item.top}px`;
}

function endDrag(event) {
  event.currentTarget.classList.remove('dragging');
  event.currentTarget.releasePointerCapture?.(event.pointerId);
  event.currentTarget.removeEventListener('pointermove', dragMove);
  dragState = null;
}

function resetBuilder() {
  if (nodes.length && !window.confirm('¿Querés borrar el lienzo y empezar una base nueva?')) return;
  nodes = [];
  selectedId = null;
  nextId = 1;
  projectName.value = 'Mi landing';
  selectNode(null);
  showStatus('Base nueva lista');
}

function getExportHtml() {
  const sorted = [...nodes].sort((a, b) => a.top - b.top);
  const sections = sorted.map((item) => {
    const meta = blockMeta[item.type];
    return `    <section data-skeleton="${item.type}">\n      <!-- ${meta.label}: ${item.name} -->\n      <div class="placeholder">${item.name}</div>\n      <p>${item.note}</p>\n    </section>`;
  }).join('\n');
  return `<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${escapeHtml(projectName.value || 'Mi landing')}</title>\n  <style>body{margin:0;padding:32px;background:#f4f5f2;color:#161916;font-family:system-ui,sans-serif}main{max-width:960px;margin:auto;display:grid;gap:16px}section{min-height:100px;padding:28px;border:2px dashed #a8b29f;border-radius:12px;background:#fff}.placeholder{font-size:24px;font-weight:800}p{color:#657064}</style>\n</head>\n<body>\n  <main>\n${sections || '    <!-- Agregá bloques desde el armador -->'}\n  </main>\n</body>\n</html>`;
}

function getPrompt() {
  const sorted = [...nodes].sort((a, b) => a.top - b.top);
  const structure = sorted.length ? sorted.map((item, index) => `${index + 1}. ${blockMeta[item.type].label} — ${item.name}. ${item.note}`).join('\n') : 'Todavía no hay bloques agregados.';
  return `Diseñá una landing llamada "${projectName.value || 'Mi landing'}" a partir de este skeleton visual.\n\n${structure}\n\nUsá una jerarquía clara, diseño responsive y convertí cada bloque en HTML y CSS semántico. Conservá la estructura y reemplazá los placeholders por contenido real.`;
}

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));
}

function showStatus(message) {
  exportStatus.textContent = message;
  window.clearTimeout(showStatus.timeout);
  showStatus.timeout = window.setTimeout(() => { exportStatus.textContent = ''; }, 2600);
}

function openExport() {
  codeOutput.value = getExportHtml();
  codeModal.hidden = false;
  codeOutput.focus();
}

async function copyText(value, message) {
  try {
    await navigator.clipboard.writeText(value);
    showStatus(message);
  } catch {
    showStatus('No se pudo copiar automáticamente');
  }
}

document.querySelectorAll('.block-option').forEach((button) => button.addEventListener('click', () => addBlock(button.dataset.block)));
canvas.addEventListener('click', () => selectNode(null));
elementName.addEventListener('input', (event) => updateSelected('name', event.target.value));
elementNotes.addEventListener('input', (event) => updateSelected('note', event.target.value));
deleteButton.addEventListener('click', () => { nodes = nodes.filter((item) => item.id !== selectedId); selectNode(null); showStatus('Bloque eliminado'); });
projectName.addEventListener('input', () => {});
document.getElementById('resetButton').addEventListener('click', resetBuilder);
document.getElementById('exportButton').addEventListener('click', openExport);
document.getElementById('closeModal').addEventListener('click', () => { codeModal.hidden = true; });
document.getElementById('copyCodeButton').addEventListener('click', () => copyText(codeOutput.value, 'Código copiado'));
document.getElementById('downloadCodeButton').addEventListener('click', () => { const blob = new Blob([codeOutput.value], { type: 'text/html' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `${(projectName.value || 'skeleton').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`; link.click(); URL.revokeObjectURL(link.href); });
document.getElementById('promptButton').addEventListener('click', () => copyText(getPrompt(), 'Prompt copiado'));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') codeModal.hidden = true; if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { nodes = nodes.filter((item) => item.id !== selectedId); selectNode(null); } });

['header', 'hero', 'cards', 'footer'].forEach((type) => addBlock(type));
selectNode(null);
