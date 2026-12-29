export const WIDE_BREAKPOINT = 851;
export const MAX_CONTAINER_WIDTH = 1410;

export interface WorkspaceLayout {
  isWide: boolean;
  workspaceHeight: number;
}

export function getWorkspaceLayout(
  width: number,
  height: number,
): WorkspaceLayout {
  const isWide = width >= WIDE_BREAKPOINT;
  const workspaceHeight = isWide
    ? Math.max(460, Math.min(660, Math.round(height * 0.68)))
    : Math.max(460, Math.min(720, Math.round(height - 235)));

  return { isWide, workspaceHeight };
}
