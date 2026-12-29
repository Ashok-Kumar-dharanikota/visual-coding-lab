export function buildBlocklyStyles(
  compact: boolean,
  hasSelectedBlock: boolean,
): string {
  const selectedTrashRule =
    compact && hasSelectedBlock
      ? `.blocklyTrash {
          filter: drop-shadow(0 0 6px rgba(185, 28, 28, 0.7));
          opacity: 1 !important;
        }`
      : "";

  return `
    .blocklyToolboxDiv {
      background-color: #edf2f5 !important;
      border-bottom: 1px solid #d9e2e6;
    }
    .blocklyTreeRow {
      padding: 6px 10px !important;
      min-height: 36px;
      display: flex;
      align-items: center;
      border-radius: 8px;
      margin: 2px 4px;
    }
    .blocklyTreeLabel {
      font-family: system-ui, -apple-system, sans-serif !important;
      font-size: ${compact ? "13px" : "14px"} !important;
      font-weight: 600 !important;
    }
    .blocklyFlyoutBackground {
      fill: #f1f5f9 !important;
      fill-opacity: 0.96 !important;
    }
    ${selectedTrashRule}
  `;
}
