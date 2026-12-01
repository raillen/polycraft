import type { Group } from 'three';
import { diagnoseModel } from '../core/export-diagnostics';
import type { ModelDiagnosticReport } from '../core/export-diagnostics';
import type { ExportFormat } from '../export/studio-export';
import type { StudioState } from '../model/studio';
import type { createViewport } from '../rendering/viewport';
import { elementById, requireElement } from './elements';

interface DiagnosticsModalActions {
  getState: () => StudioState;
  getBuilding: () => Group;
  createAsset: ReturnType<typeof createViewport>['createExportAsset'];
  exportFile: (format: ExportFormat) => void | Promise<void>;
}

const ARTICULATION_LABELS: Record<string, string> = {
  door: 'Porta',
  window: 'Janela',
  shutter: 'Veneziana',
  blinds: 'Persiana',
  balconyDoor: 'Porta de sacada',
  garageDoor: 'Portão garagem',
};

const STATE_LABELS: Record<string, string> = {
  closed: 'Fechado',
  ajar: 'Entreaberto',
  open: 'Aberto',
};

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function bindDiagnosticsModal(actions: DiagnosticsModalActions) {
  const modal = requireElement('#diagnostics-modal', HTMLDialogElement);
  const statusEl = elementById('diagnostics-status');
  const metricsEl = elementById('diagnostics-metrics');
  const findingsEl = elementById('diagnostics-findings');
  const articulationsEl = elementById('diagnostics-articulations');
  const articulationsSection = elementById('diagnostics-articulations-section');
  const recheckBtn = requireElement('#btn-diagnostics-recheck', HTMLButtonElement);
  const closeBtn = requireElement('#btn-diagnostics-close', HTMLButtonElement);
  const exportGlbBtn = requireElement('#btn-diagnostics-export-glb', HTMLButtonElement);
  const exportObjBtn = requireElement('#btn-diagnostics-export-obj', HTMLButtonElement);

  let runToken = 0;

  function renderReport(report: ModelDiagnosticReport) {
    const statusMap = {
      ok: {
        label: 'Modelo íntegro para exportação GLB e OBJ',
        icon: 'ph-check-circle',
      },
      warning: {
        label: 'Atenção: avisos geométricos encontrados',
        icon: 'ph-warning',
      },
      error: {
        label: 'Erros críticos impedem exportação limpa',
        icon: 'ph-x-circle',
      },
    } as const;
    const statusInfo = statusMap[report.status];
    statusEl.dataset.status = report.status;
    statusEl.innerHTML = `<i class="ph-bold ${statusInfo.icon}" aria-hidden="true"></i><span>${statusInfo.label}</span>`;

    const { metrics } = report;
    const metricItems = [
      { label: 'Triângulos', value: metrics.triangles.toLocaleString('pt-BR') },
      { label: 'Malhas / Draw calls', value: `${metrics.meshes}` },
      { label: 'Vértices', value: metrics.vertices.toLocaleString('pt-BR') },
      { label: 'Dimensões (m)', value: `${metrics.bounds.width} × ${metrics.bounds.depth} × ${metrics.bounds.height}` },
      { label: 'Tamanho OBJ', value: formatBytes(metrics.objBytes) },
      {
        label: metrics.glbEstimated ? 'Tamanho GLB (est.)' : 'Tamanho GLB (real)',
        value: formatBytes(metrics.glbBytes),
      },
    ];

    metricsEl.replaceChildren(
      ...metricItems.map((item) => {
        const card = document.createElement('div');
        card.className = 'diag-metric-card';
        const label = document.createElement('span');
        label.className = 'diag-metric-label';
        label.textContent = item.label;
        const val = document.createElement('strong');
        val.className = 'diag-metric-value';
        val.textContent = item.value;
        card.append(label, val);
        return card;
      }),
    );

    if (report.findings.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'diag-finding';
      empty.dataset.severity = 'ok';
      empty.innerHTML =
        '<i class="ph-bold ph-seal-check" aria-hidden="true"></i><div><strong>Nenhum defeito estrutural detectado</strong><p>Sem vértices inválidos, triângulos degenerados, normais zeradas ou peças flutuando.</p></div>';
      findingsEl.replaceChildren(empty);
    } else {
      findingsEl.replaceChildren(
        ...report.findings.map((finding) => {
          const item = document.createElement('div');
          item.className = 'diag-finding';
          item.dataset.severity = finding.severity;
          const iconName =
            finding.severity === 'error'
              ? 'ph-x-circle'
              : finding.severity === 'warning'
                ? 'ph-warning'
                : 'ph-info';
          const icon = document.createElement('i');
          icon.className = `ph-bold ${iconName}`;
          icon.setAttribute('aria-hidden', 'true');

          const body = document.createElement('div');
          const title = document.createElement('strong');
          title.textContent = finding.title;
          const detail = document.createElement('p');
          detail.textContent = finding.detail;
          body.append(title, detail);

          if (finding.parts && finding.parts.length > 0) {
            const partsList = document.createElement('div');
            partsList.className = 'diag-part-tags';
            for (const part of finding.parts.slice(0, 8)) {
              const tag = document.createElement('code');
              tag.textContent = part;
              partsList.append(tag);
            }
            body.append(partsList);
          }
          item.append(icon, body);
          return item;
        }),
      );
    }

    if (report.articulations.length === 0) {
      articulationsSection.hidden = true;
    } else {
      articulationsSection.hidden = false;
      articulationsEl.replaceChildren(
        ...report.articulations.slice(0, 24).map((entry) => {
          const chip = document.createElement('div');
          chip.className = 'diag-articulation-chip';
          const typeLabel = ARTICULATION_LABELS[entry.element] ?? entry.element;
          const stateLabel = STATE_LABELS[entry.state] ?? entry.state;
          const percent = Math.round(entry.openness * 100);
          const nameSpan = document.createElement('strong');
          nameSpan.textContent = `${typeLabel} · ${entry.objectName}`;
          const metaSpan = document.createElement('span');
          metaSpan.textContent = `${stateLabel} (${percent}%) · ${entry.kind}/${entry.axis.toUpperCase()}`;
          chip.append(nameSpan, metaSpan);
          return chip;
        }),
      );
    }
  }

  async function runDiagnostics() {
    const token = ++runToken;
    const state = actions.getState();
    const building = actions.getBuilding();
    const initialReport = diagnoseModel(building, {
      presetName: state.activePreset,
      includeObjMetrics: true,
    });
    renderReport(initialReport);

    // Measure exact serialized GLB size asynchronously without blocking modal presentation.
    try {
      const { serializeGlb } = await import('../export/glb');
      if (token !== runToken || !modal.open) return;
      const asset = actions.createAsset(state.parameters, state.shader, state.viewport);
      let glbSize = 0;
      try {
        const buffer = await serializeGlb(asset.buildingGroup);
        glbSize = buffer.byteLength;
      } finally {
        asset.dispose();
      }
      if (token !== runToken || !modal.open) return;
      const refinedReport = diagnoseModel(building, {
        presetName: state.activePreset,
        includeObjMetrics: true,
        glbByteLength: glbSize,
      });
      renderReport(refinedReport);
    } catch (error) {
      console.error('Erro ao medir GLB no diagnóstico:', error);
    }
  }

  function open() {
    if (!modal.open) {
      modal.showModal();
    }
    void runDiagnostics();
  }

  closeBtn.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
  recheckBtn.addEventListener('click', () => {
    void runDiagnostics();
  });
  exportGlbBtn.addEventListener('click', () => {
    modal.close();
    void actions.exportFile('glb');
  });
  exportObjBtn.addEventListener('click', () => {
    modal.close();
    void actions.exportFile('obj');
  });

  return { open };
}
