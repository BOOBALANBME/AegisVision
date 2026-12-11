import { CTWindowPreset, SliceData, CaliperMeasurement } from '../types';

export interface RenderOptions {
  windowPreset: CTWindowPreset;
  windowLevel: number;
  windowWidth: number;
  showAiMask: boolean;
  maskOpacity: number;
  showUncertainty: boolean;
  uncertaintyOpacity: number;
  zoom: number;
  panOffset: { x: number; y: number };
  invert: boolean;
  activeTool: 'pan' | 'hu_probe' | 'caliper' | 'aspects_region';
  calipers: CaliperMeasurement[];
  currentCaliperDrawing?: { start: { x: number; y: number }; current: { x: number; y: number } } | null;
  probePosition?: { x: number; y: number } | null;
  isArtifactCase?: boolean;
}

export const WINDOW_PRESETS: Record<CTWindowPreset, { level: number; width: number; label: string; desc: string }> = {
  brain: { level: 40, width: 80, label: 'Brain', desc: 'Standard parenchyma (WL 40 / WW 80)' },
  stroke: { level: 32, width: 8, label: 'Stroke Window', desc: 'High-contrast early infarct edema (WL 32 / WW 8)' },
  subdural: { level: 75, width: 150, label: 'Subdural', desc: 'Acute vs subacute hematoma (WL 75 / WW 150)' },
  bone: { level: 500, width: 2000, label: 'Bone', desc: 'Calvarial fracture & sutures (WL 500 / WW 2000)' },
};

/**
 * Maps raw Hounsfield Unit (HU) to 8-bit grayscale intensity based on window width & level.
 */
export function huToGrayscale(hu: number, level: number, width: number, invert = false): number {
  const min = level - width / 2;
  const max = level + width / 2;
  let val = ((hu - min) / (max - min)) * 255;
  if (val < 0) val = 0;
  if (val > 255) val = 255;
  return invert ? 255 - val : val;
}

/**
 * Evaluates the synthetic simulated Hounsfield Unit at normalized coordinate (u, v) in [0, 1]
 */
export function getSimulatedHUAtCoord(
  u: number,
  v: number,
  slice: SliceData,
  isArtifactCase = false
): { hu: number; structure: string } {
  // Center is (0.5, 0.5)
  const dx = (u - 0.5) * 2;
  const dy = (v - 0.5) * 2;
  const r = Math.sqrt(dx * dx + (dy * 0.88) * (dy * 0.88)); // slight cranial oval

  // Air outside head
  if (r > 0.98) {
    return { hu: -1000, structure: 'Ambient Air' };
  }

  // Scalp soft tissue
  if (r > 0.93 && r <= 0.98) {
    return { hu: 35, structure: 'Scalp Soft Tissue' };
  }

  // Cranial Bone (Calvarium)
  if (r > 0.84 && r <= 0.93) {
    return { hu: 1100, structure: 'Cortical Bone (Calvarium)' };
  }

  // If severe motion artifact
  if (isArtifactCase) {
    const wave = Math.sin(u * 50 + v * 20) * 45;
    return { hu: Math.round(35 + wave), structure: 'Motion-Corrupted Parenchyma' };
  }

  // Lesion check
  if (slice.lesionCoordinates) {
    const { cx, cy, rx, ry, rotation = 0, huValue } = slice.lesionCoordinates;
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const lx = (u - cx) * cos + (v - cy) * sin;
    const ly = -(u - cx) * sin + (v - cy) * cos;
    const normDist = (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry);

    if (normDist <= 1.0) {
      if (huValue > 60) {
        return { hu: Math.round(huValue + (Math.random() * 4 - 2)), structure: 'Acute Hemorrhage / Hematoma' };
      } else {
        return { hu: Math.round(huValue + (Math.random() * 3 - 1.5)), structure: 'Cytotoxic Ischemic Edema' };
      }
    }
  }

  // Ventricles (CSF ~0-12 HU)
  if (slice.hasVentricularCavity) {
    // Frontal horns / lateral ventricles
    const vdx1 = Math.abs(u - 0.46);
    const vdx2 = Math.abs(u - 0.54);
    const vdy = Math.abs(v - 0.47);
    if ((vdx1 < 0.04 && vdy < 0.12) || (vdx2 < 0.04 && vdy < 0.12)) {
      return { hu: 8, structure: 'Cerebrospinal Fluid (Lateral Ventricle)' };
    }
  }

  // Gray vs White Matter
  // Deep white matter vs peripheral cortical ribbon
  if (r < 0.55) {
    return { hu: 29, structure: 'Cerebral White Matter' };
  } else {
    return { hu: 39, structure: 'Cortical Gray Matter' };
  }
}

/**
 * Main draw loop rendering the CT slice, segmentation mask, uncertainty heatmap,
 * calipers, HU probe HUD, and orientation tags.
 */
export function renderSliceToCanvas(
  canvas: HTMLCanvasElement,
  slice: SliceData,
  options: RenderOptions
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // Clear background (dark PACS viewer)
  ctx.fillStyle = '#06090e';
  ctx.fillRect(0, 0, width, height);

  ctx.save();

  // Apply Pan and Zoom
  ctx.translate(width / 2 + options.panOffset.x, height / 2 + options.panOffset.y);
  ctx.scale(options.zoom, options.zoom);
  ctx.translate(-width / 2, -height / 2);

  // 1. Generate / Render the Base CT ImageData
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const { level, width: winWidth } = {
    level: options.windowLevel,
    width: options.windowWidth,
  };

  // Pre-calculate lesion geometry if present
  const lesion = slice.lesionCoordinates;
  const hasLesion = !!lesion;
  const lCos = hasLesion ? Math.cos(((lesion.rotation || 0) * Math.PI) / 180) : 1;
  const lSin = hasLesion ? Math.sin(((lesion.rotation || 0) * Math.PI) / 180) : 0;

  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    const dy = (v - 0.5) * 2;
    const dyScaled = dy * 0.88;

    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const dx = (u - 0.5) * 2;
      const r = Math.sqrt(dx * dx + dyScaled * dyScaled);

      let hu = -1000; // air

      if (r <= 0.98) {
        if (r > 0.93) {
          hu = 35; // scalp
        } else if (r > 0.84) {
          hu = 1100; // calvarial bone
        } else {
          // Brain parenchyma
          let isLesionVoxel = false;

          if (hasLesion) {
            const lx = (u - lesion.cx) * lCos + (v - lesion.cy) * lSin;
            const ly = -(u - lesion.cx) * lSin + (v - lesion.cy) * lCos;
            const normDist = (lx * lx) / (lesion.rx * lesion.rx) + (ly * ly) / (lesion.ry * lesion.ry);
            if (normDist <= 1.0) {
              hu = lesion.huValue;
              isLesionVoxel = true;
            }
          }

          if (!isLesionVoxel) {
            // Ventricles check
            if (slice.hasVentricularCavity) {
              const vdx1 = Math.abs(u - 0.46);
              const vdx2 = Math.abs(u - 0.54);
              const vdy = Math.abs(v - 0.47);
              if ((vdx1 < 0.038 && vdy < 0.11) || (vdx2 < 0.038 && vdy < 0.11)) {
                hu = 8; // CSF
              } else if (r < 0.55) {
                hu = 30; // White matter
              } else {
                hu = 39; // Gray matter
              }
            } else {
              hu = r < 0.55 ? 30 : 39;
            }

            // Realistic texture noise / sulcal variance
            const noise = (Math.sin(u * 140 + v * 90) * Math.cos(u * 80 - v * 120)) * 2.2;
            hu += noise;

            // If Motion Artifact Case: severe streak artifacts
            if (options.isArtifactCase) {
              const streak = Math.sin(u * 80 + v * 30) * 35 + Math.cos(r * 40) * 25;
              hu += streak;
            }
          }
        }
      }

      const gray = huToGrayscale(hu, level, winWidth, options.invert);
      const idx = (y * width + x) * 4;
      data[idx] = gray;
      data[idx + 1] = gray;
      data[idx + 2] = gray;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 2. Render AI Segmentation Overlay (SwinUNETR Lesion Mask)
  if (options.showAiMask && hasLesion) {
    ctx.save();
    ctx.globalAlpha = options.maskOpacity;

    const isHemorrhage = lesion.huValue > 55;
    const maskFill = isHemorrhage ? 'rgba(239, 68, 68, 0.45)' : 'rgba(6, 182, 212, 0.45)';
    const maskStroke = isHemorrhage ? '#ef4444' : '#06b6d4';

    ctx.translate(lesion.cx * width, lesion.cy * height);
    ctx.rotate(((lesion.rotation || 0) * Math.PI) / 180);

    ctx.beginPath();
    ctx.ellipse(0, 0, lesion.rx * width, lesion.ry * height, 0, 0, 2 * Math.PI);
    ctx.fillStyle = maskFill;
    ctx.fill();
    ctx.lineWidth = 2 / options.zoom;
    ctx.strokeStyle = maskStroke;
    ctx.setLineDash([4, 2]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  // 3. Render Monte Carlo Dropout Uncertainty Heatmap Overlay
  if (options.showUncertainty && slice.uncertaintyZones && slice.uncertaintyZones.length > 0) {
    ctx.save();
    ctx.globalAlpha = options.uncertaintyOpacity;

    for (const zone of slice.uncertaintyZones) {
      const grad = ctx.createRadialGradient(
        zone.cx * width,
        zone.cy * height,
        0,
        zone.cx * width,
        zone.cy * height,
        Math.max(zone.rx * width, zone.ry * height)
      );
      grad.addColorStop(0, 'rgba(245, 158, 11, 0.7)'); // amber high entropy
      grad.addColorStop(0.6, 'rgba(234, 179, 8, 0.35)');
      grad.addColorStop(1, 'rgba(234, 179, 8, 0)');

      ctx.beginPath();
      ctx.ellipse(zone.cx * width, zone.cy * height, zone.rx * width, zone.ry * height, 0, 0, 2 * Math.PI);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Render Saved Calipers
  if (options.calipers && options.calipers.length > 0) {
    for (const cal of options.calipers) {
      drawCaliperLine(ctx, cal.startPoint, cal.endPoint, `${cal.label} (${cal.distanceMm.toFixed(1)} mm)`, options.zoom);
    }
  }

  // 5. Render Active Caliper Drawing (In Progress)
  if (options.currentCaliperDrawing) {
    const { start, current } = options.currentCaliperDrawing;
    const dx = current.x - start.x;
    const dy = current.y - start.y;
    const pxDist = Math.sqrt(dx * dx + dy * dy);
    const mmDist = pxDist * 0.45; // ~0.45 mm per pixel scale
    drawCaliperLine(ctx, start, current, `${mmDist.toFixed(1)} mm`, options.zoom, '#38bdf8');
  }

  ctx.restore();

  // 6. Medical HUD Overlay (Standard PACS Orientation & Info)
  drawPacsHud(ctx, width, height, slice, options);
}

function drawCaliperLine(
  ctx: CanvasRenderingContext2D,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  label: string,
  zoom: number,
  color = '#22d3ee'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.5 / zoom;

  // Main line
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // End caps
  const crossSize = 5 / zoom;
  ctx.beginPath();
  ctx.arc(p1.x, p1.y, crossSize, 0, Math.PI * 2);
  ctx.arc(p2.x, p2.y, crossSize, 0, Math.PI * 2);
  ctx.fill();

  // Text label with dark pill background for contrast
  const midX = (p1.x + p2.x) / 2;
  const midY = (p1.y + p2.y) / 2;
  ctx.font = `600 ${Math.max(11, 12 / zoom)}px "JetBrains Mono", monospace`;
  const textWidth = ctx.measureText(label).width;

  ctx.fillStyle = 'rgba(6, 11, 25, 0.85)';
  ctx.fillRect(midX - textWidth / 2 - 4, midY - 14, textWidth + 8, 18);
  ctx.strokeStyle = color;
  ctx.strokeRect(midX - textWidth / 2 - 4, midY - 14, textWidth + 8, 18);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, midX, midY - 5);

  ctx.restore();
}

function drawPacsHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  slice: SliceData,
  options: RenderOptions
) {
  ctx.save();
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.textBaseline = 'top';

  // Top Left: Anatomical Orientation & Window Level
  ctx.textAlign = 'left';
  ctx.fillText(`AXIAL SLICE: ${slice.sliceIndex}`, 14, 14);
  ctx.fillText(`LOC: ${slice.positionZ.toFixed(1)} mm`, 14, 28);
  ctx.fillText(`THK: ${slice.sliceThickness} mm`, 14, 42);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`W: ${options.windowWidth} L: ${options.windowLevel}`, 14, 58);

  // Top Right: Orientation Markers
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`LEVEL: ${slice.anatomicalLevel}`, width - 14, 14);
  ctx.fillText(`ZOOM: ${(options.zoom * 100).toFixed(0)}%`, width - 14, 28);

  // Cardinal Directions
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A (Anterior)', width / 2, 12);
  ctx.fillText('P (Posterior)', width / 2, height - 24);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('R', 12, height / 2);
  ctx.textAlign = 'right';
  ctx.fillText('L', width - 12, height / 2);

  // Bottom Left: HU probe readout if hovering
  if (options.activeTool === 'hu_probe' && options.probePosition) {
    const probe = getSimulatedHUAtCoord(
      options.probePosition.x / width,
      options.probePosition.y / height,
      slice,
      options.isArtifactCase
    );
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(14, height - 48, 220, 34);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(14, height - 48, 220, 34);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.fillText(`HU: ${probe.hu} [${probe.structure}]`, 20, height - 26);
  }

  ctx.restore();
}
