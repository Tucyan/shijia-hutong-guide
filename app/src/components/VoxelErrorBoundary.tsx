import React from 'react';

interface VoxelErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  onError?: (error: Error) => void;
}

interface VoxelErrorBoundaryState {
  hasError: boolean;
}

/**
 * 离线体素 3D 视图错误边界：捕获原生 WebView / 3D 异常并平滑降级到 2.5D 示意视图
 */
export class VoxelErrorBoundary extends React.Component<
  VoxelErrorBoundaryProps,
  VoxelErrorBoundaryState
> {
  constructor(props: VoxelErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): VoxelErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
